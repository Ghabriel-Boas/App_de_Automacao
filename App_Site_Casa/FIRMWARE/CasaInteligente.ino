/*
  CASA INTELIGENTE - ESP32 WROOM-32

  Inclui configuracao Wi-Fi/pinos, controle dos 16 reles,
  controle do servo e servidor HTTP para o site e o aplicativo.
  Bibliotecas externas necessarias:
    - ESP32 (WiFi e WebServer, inclusas no pacote de placas)
    - ESP32Servo (instalar pelo Gerenciador de Bibliotecas)

  IMPORTANTE: preencha WIFI_NOME e WIFI_SENHA abaixo.
*/

/* ================================================================
   CONFIGURACAO GERAL DA CASA INTELIGENTE
   Edite este arquivo para mudar Wi-Fi, pinos e posicoes do servo.
   ================================================================ */

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>
#include <DHT.h>

// ---------- WI-FI ----------
// Coloque aqui os dados da rede Wi-Fi que o celular tambem utiliza.
const char* WIFI_NOME = "Visitante";
const char* WIFI_SENHA = "Bemvindo";

// Porta HTTP usada pelo aplicativo.
const uint16_t PORTA_SERVIDOR = 80;

// ========== EDITE AQUI CADA RELE INDIVIDUALMENTE ==========
// Formato: { GPIO, ATIVO_EM_LOW }
// true: LOW liga / HIGH desliga; false: HIGH liga / LOW desliga.
// Altere apenas o GPIO e a polaridade do canal desejado.
// ATENCAO: GPIO 4 e 5 sao pinos de boot; verifique o hardware.
const uint8_t QUANTIDADE_RELES = 16;
struct ConfigRele { uint8_t pino; bool ativoEmLow; };
const ConfigRele CONFIG_RELES[QUANTIDADE_RELES] = {
  { 4, true },  // Rele 01
  {16, true },  // Rele 02
  {13, true },  // Rele 03
  {14, true },  // Rele 04
  {18, true },  // Rele 05
  {19, true },  // Rele 06
  {21, true },  // Rele 07
  {22, true },  // Rele 08
  {23, true },  // Rele 09
  {26, true },  // Rele 10
  {27, true },  // Rele 11
  {32, true },  // Rele 12
  {33, true }  // Rele 13
};

inline uint8_t nivelRele(uint8_t indice, bool ligar) {
  bool alto = CONFIG_RELES[indice].ativoEmLow ? !ligar : ligar;
  return alto ? HIGH : LOW;
}

// ---------- SENSOR AMBIENTAL DHT11 ----------
// GPIO 25 esta ocupado pelo rele 02 na tabela acima.
// GPIO 34 e somente ENTRADA e pode receber o sinal do DHT11.
// IMPORTANTE: GPIO 34 NAO tem pull-up interno. Use resistor externo
// de 4,7k a 10k entre DATA e 3V3 (ou modulo DHT11 com pull-up a 3V3).
const uint8_t PINO_DHT = 25;
#define TIPO_DHT DHT11
const unsigned long INTERVALO_DHT_MS = 1500;
DHT sensorDht(PINO_DHT, TIPO_DHT);
float temperaturaDht = NAN;
float umidadeDht = NAN;
float sensacaoDht = NAN;
bool dhtValido = false;
unsigned long ultimaLeituraDht = 0;

void atualizarDht() {
  if (millis() - ultimaLeituraDht < INTERVALO_DHT_MS) return;
  ultimaLeituraDht = millis();
  float umidade = sensorDht.readHumidity();
  float temperatura = sensorDht.readTemperature();
  if (isnan(umidade) || isnan(temperatura)) {
    dhtValido = false;
    Serial.println("DHT11: falha na leitura. Verifique GPIO34 e resistor pull-up.");
    return;
  }
  umidadeDht = umidade;
  temperaturaDht = temperatura;
  sensacaoDht = sensorDht.computeHeatIndex(temperatura, umidade, false);
  dhtValido = true;
  Serial.printf("DHT11: %.1f C | %.1f %% | sensacao %.1f C\n",
                temperaturaDht, umidadeDht, sensacaoDht);
}

// ---------- SERVO MOTOR ----------
// GPIO 2 foi reservado para o sinal do servo.
// GPIO 2 tambem participa da configuracao de inicializacao do ESP32.
const uint8_t PINO_SERVO = 17;

// Ajuste estes dois angulos conforme a mecanica da porta/trava.
const uint8_t SERVO_ANGULO_FECHADO = 0;
const uint8_t SERVO_ANGULO_ABERTO = 90;

// Pulsos comuns de servos. Alguns modelos precisam de ajuste.
const int SERVO_PULSO_MINIMO_US = 500;
const int SERVO_PULSO_MAXIMO_US = 2400;
const int SERVO_FREQUENCIA_HZ = 50;

// ---------- OBJETOS E ESTADOS COMPARTILHADOS ----------
WebServer servidor(PORTA_SERVIDOR);
Servo servoMotor;

// false = desligado; true = ligado.
bool estadoReles[QUANTIDADE_RELES] = { false };

// false = fechado; true = aberto.
bool servoEstaAberto = false;

// ======================= CONTROLE DOS RELES =======================

/* ================================================================
   CONTROLE DOS 16 RELES
   O indice usado pelo aplicativo comeca em zero:
   id 0 = Rele 1, id 1 = Rele 2 ... id 15 = Rele 16.
   ================================================================ */

inline void inicializarReles() {
  for (uint8_t i = 0; i < QUANTIDADE_RELES; i++) {
    // Prepara o nivel DESLIGADO antes de habilitar a saida.
    digitalWrite(CONFIG_RELES[i].pino, nivelRele(i, false));
    pinMode(CONFIG_RELES[i].pino, OUTPUT);
    estadoReles[i] = false;
  }

  Serial.println("16 saidas configuradas para DESLIGADO (estado comandado).");
  Serial.println("ATENCAO: verifique polaridade e estado fisico dos modulos.");
}

// Liga ou desliga um rele pelo indice de 0 a 15.
inline bool definirEstadoRele(uint8_t indice, bool ligado) {
  if (indice >= QUANTIDADE_RELES) {
    return false;
  }

  digitalWrite(
    CONFIG_RELES[indice].pino,
    nivelRele(indice, ligado)
  );

  // O estado reflete o comando aplicado ao GPIO, nao o contato fisico.
  estadoReles[indice] = ligado;

  Serial.printf(
    "Rele %u: %s\n",
    indice + 1,
    ligado ? "LIGADO" : "DESLIGADO"
  );

  return true;
}

// Inverte o estado atual de um rele.
inline bool alternarEstadoRele(uint8_t indice) {
  if (indice >= QUANTIDADE_RELES) {
    return false;
  }

  return definirEstadoRele(indice, !estadoReles[indice]);
}

// ======================= CONTROLE DO SERVO =======================

/* ================================================================
   CONTROLE DO SERVO
   Este projeto usa duas posicoes: ABERTO e FECHADO.
   Os angulos ficam centralizados em Configuracao.h.
   ================================================================ */

inline void inicializarServo() {
  servoMotor.setPeriodHertz(SERVO_FREQUENCIA_HZ);

  // attach() associa o sinal PWM do servo ao pino configurado.
  int canal = servoMotor.attach(
    PINO_SERVO,
    SERVO_PULSO_MINIMO_US,
    SERVO_PULSO_MAXIMO_US
  );

  if (canal == 0) {
    Serial.println("ERRO: nao foi possivel inicializar o servo.");
    return;
  }

  // Estado inicial escolhido para o projeto: FECHADO.
  servoMotor.write(SERVO_ANGULO_FECHADO);
  servoEstaAberto = false;
  Serial.println("Servo inicializado na posicao FECHADO.");
}

inline bool definirEstadoServo(bool abrir) {
  if (!servoMotor.attached()) {
    Serial.println("ERRO: servo ainda nao foi inicializado.");
    return false;
  }

  servoMotor.write(abrir ? SERVO_ANGULO_ABERTO : SERVO_ANGULO_FECHADO);
  servoEstaAberto = abrir;

  Serial.printf("Servo: %s\n", abrir ? "ABERTO" : "FECHADO");
  return true;
}

inline bool abrirServo() {
  return definirEstadoServo(true);
}

inline bool fecharServo() {
  return definirEstadoServo(false);
}

// ======================= SERVIDOR HTTP =======================

/* ================================================================
   ROTAS HTTP USADAS PELO APLICATIVO

   GET /status
     Consulta o estado dos 16 reles e do servo.

   GET /setRelay?id=0&state=1
     id: 0 a 15 | state: 0 desligado, 1 ligado.

   GET /setServo?position=open
   GET /setServo?position=close

   GET /toggle?rele=0
     Compatibilidade com a primeira versao do aplicativo.
   ================================================================ */

inline void adicionarCabecalhosCors() {
  servidor.sendHeader("Access-Control-Allow-Origin", "*");
  servidor.sendHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  servidor.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  servidor.sendHeader("Cache-Control", "no-store");
}

inline void responderJson(int codigoHttp, const String& conteudo) {
  adicionarCabecalhosCors();
  servidor.send(codigoHttp, "application/json; charset=utf-8", conteudo);
}

inline void responderErro(int codigoHttp, const String& mensagem) {
  String json = "{\"status\":\"error\",\"message\":\"" + mensagem + "\"}";
  responderJson(codigoHttp, json);
}

inline bool lerIndiceRele(const String& texto, uint8_t& indice) {
  if (texto.length() == 0) return false;

  // Evita aceitar texto invalido como indice zero.
  for (unsigned int i = 0; i < texto.length(); i++) {
    if (!isDigit(texto[i])) return false;
  }

  long valor = texto.toInt();
  if (valor < 0 || valor >= QUANTIDADE_RELES) return false;

  indice = static_cast<uint8_t>(valor);
  return true;
}

inline void tratarDefinirRele() {
  if (!servidor.hasArg("id") || !servidor.hasArg("state")) {
    responderErro(400, "Informe os parametros id e state.");
    return;
  }

  uint8_t indice;
  if (!lerIndiceRele(servidor.arg("id"), indice)) {
    responderErro(400, "ID de rele invalido. Use valores de 0 a 15.");
    return;
  }

  String estado = servidor.arg("state");
  if (estado != "0" && estado != "1") {
    responderErro(400, "O state deve ser 0 (desligado) ou 1 (ligado).");
    return;
  }

  bool ligado = (estado == "1");
  definirEstadoRele(indice, ligado);

  String json = "{\"status\":\"success\",\"id\":" + String(indice) +
                ",\"relay\":" + String(indice + 1) +
                ",\"state\":" + String(ligado ? 1 : 0) + "}";
  responderJson(200, json);
}

inline void tratarAlternarReleAntigo() {
  // A primeira versao do aplicativo enviava /toggle?rele=ID.
  String textoId = servidor.hasArg("rele")
                     ? servidor.arg("rele")
                     : servidor.arg("id");

  uint8_t indice;
  if (!lerIndiceRele(textoId, indice)) {
    responderErro(400, "Informe um ID de rele valido (0 a 15).");
    return;
  }

  alternarEstadoRele(indice);
  String json = "{\"status\":\"success\",\"id\":" + String(indice) +
                ",\"relay\":" + String(indice + 1) +
                ",\"state\":" + String(estadoReles[indice] ? 1 : 0) + "}";
  responderJson(200, json);
}

inline void tratarDefinirServo() {
  if (!servidor.hasArg("position")) {
    responderErro(400, "Informe position=open ou position=close.");
    return;
  }

  String posicao = servidor.arg("position");
  posicao.toLowerCase();

  if (posicao != "open" && posicao != "close") {
    responderErro(400, "Posicao invalida. Use open ou close.");
    return;
  }

  bool abrir = (posicao == "open");
  if (!definirEstadoServo(abrir)) {
    responderErro(503, "Servo indisponivel.");
    return;
  }

  String json = String("{\"status\":\"success\",\"servo\":\"") +
                (abrir ? "open" : "close") + "\",\"open\":" +
                (abrir ? "true" : "false") + "}";
  responderJson(200, json);
}

inline void tratarStatus() {
  String json = "{\"status\":\"success\",\"wifi\":";
  json += (WiFi.status() == WL_CONNECTED) ? "true" : "false";
  json += ",\"ip\":\"";
  json += WiFi.status() == WL_CONNECTED ? WiFi.localIP().toString() : "";
  json += "\",\"relays\":[";

  for (uint8_t i = 0; i < QUANTIDADE_RELES; i++) {
    if (i > 0) json += ",";
    json += estadoReles[i] ? "1" : "0";
  }

  // Estados reportados representam comandos do firmware, nao sensores fisicos.
  json += "],\"relayStateSource\":\"commanded\",\"servo\":{\"open\":";
  json += servoEstaAberto ? "true" : "false";
  json += ",\"state\":\"";
  json += servoEstaAberto ? "open" : "close";
  json += "\"},\"dht\":{\"valid\":";
  json += dhtValido ? "true" : "false";
  json += ",\"temperature\":";
  json += dhtValido ? String(temperaturaDht, 1) : "null";
  json += ",\"humidity\":";
  json += dhtValido ? String(umidadeDht, 1) : "null";
  json += ",\"heatIndex\":";
  json += dhtValido && !isnan(sensacaoDht) ? String(sensacaoDht, 1) : "null";
  json += "}}";

  responderJson(200, json);
}

inline void tratarRaiz() {
  responderJson(
    200,
    "{\"status\":\"success\",\"message\":\"Controlador da casa inteligente online\",\"endpoints\":[\"/status\",\"/setRelay?id=0&state=1\",\"/setServo?position=open\"]}"
  );
}

inline void tratarPreflight() {
  adicionarCabecalhosCors();
  servidor.send(204, "text/plain", "");
}

inline void tratarRotaNaoEncontrada() {
  if (servidor.method() == HTTP_OPTIONS) {
    tratarPreflight();
    return;
  }

  responderErro(404, "Rota nao encontrada.");
}

inline void iniciarServidorWeb() {
  servidor.on("/", HTTP_GET, tratarRaiz);
  servidor.on("/status", HTTP_GET, tratarStatus);
  servidor.on("/setRelay", HTTP_GET, tratarDefinirRele);
  servidor.on("/setServo", HTTP_GET, tratarDefinirServo);
  servidor.on("/toggle", HTTP_GET, tratarAlternarReleAntigo);

  servidor.on("/", HTTP_OPTIONS, tratarPreflight);
  servidor.on("/status", HTTP_OPTIONS, tratarPreflight);
  servidor.on("/setRelay", HTTP_OPTIONS, tratarPreflight);
  servidor.on("/setServo", HTTP_OPTIONS, tratarPreflight);
  servidor.onNotFound(tratarRotaNaoEncontrada);

  servidor.begin();
  Serial.println("Servidor HTTP iniciado na porta 80.");
}

// ======================= PROGRAMA PRINCIPAL =======================

const unsigned long INTERVALO_RECONEXAO_WIFI_MS = 10000;
unsigned long ultimaTentativaWiFi = 0;

void conectarWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("Conectando ao Wi-Fi: ");
  Serial.println(WIFI_NOME);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_NOME, WIFI_SENHA);

  // Espera ate 15 segundos. O servidor ainda inicia mesmo sem Wi-Fi.
  unsigned long inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 15000) {
    delay(250);
    Serial.print(".");
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("Wi-Fi conectado!");
    Serial.print("IP do ESP32: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("Wi-Fi ainda nao conectou. Nova tentativa sera feita automaticamente.");
  }

  ultimaTentativaWiFi = millis();
}

void setup() {
  Serial.begin(115200);
  delay(300);

  Serial.println();
  Serial.println("====================================");
  Serial.println("   CONTROLADOR DA CASA INTELIGENTE");
  Serial.println("====================================");

  // Inicializa as saidas em estado desligado.
  inicializarReles();

  // Inicializa o servo na posicao FECHADO.
  inicializarServo();

  sensorDht.begin();
  ultimaLeituraDht = millis() - INTERVALO_DHT_MS;
  atualizarDht();

  // Conecta a rede e inicia o servidor HTTP.
  conectarWiFi();
  iniciarServidorWeb();

  Serial.println("Inicializacao concluida.");
}

void loop() {
  // Recebe e responde aos comandos do aplicativo.
  servidor.handleClient();
  atualizarDht();

  // Tenta reconectar ao Wi-Fi sem travar o servidor.
  if (WiFi.status() != WL_CONNECTED &&
      millis() - ultimaTentativaWiFi >= INTERVALO_RECONEXAO_WIFI_MS) {
    Serial.println("Wi-Fi desconectado. Tentando reconectar...");
    WiFi.disconnect();
    conectarWiFi();
  }
}
