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

// ---------- WI-FI ----------
// Coloque aqui os dados da rede Wi-Fi que o celular tambem utiliza.
const char WIFI_NOME[] = "Visitante";
const char WIFI_SENHA[] = "Bemvindo";

// Porta HTTP usada pelo aplicativo.
const uint16_t PORTA_SERVIDOR = 80;

// ---------- 16 RELES ----------
const uint8_t QUANTIDADE_RELES = 16;

// Os primeiros 13 pinos foram mantidos conforme o codigo original.
// Os novos pinos adicionados sao GPIO 16, GPIO 17 e GPIO 5.
// ATENCAO: GPIO 5 e pino de strapping. Veja o LEIA-ME antes de ligar.
const uint8_t PINOS_RELES[QUANTIDADE_RELES] = {
  4, 25, 13, 14, 18, 19, 21, 22,
  23, 26, 27, 32, 33, 16, 17, 5
};

// O modulo original usa rele ativo em nivel LOW:
// LOW = ligado | HIGH = desligado.
const uint8_t NIVEL_RELE_LIGADO = LOW ;
const uint8_t NIVEL_RELE_DESLIGADO = HIGH;

// ---------- SERVO MOTOR ----------
// GPIO 2 foi reservado para o sinal do servo.
// GPIO 2 tambem participa da configuracao de inicializacao do ESP32.
const uint8_t PINO_SERVO = 2;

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
    digitalWrite(PINOS_RELES[i], NIVEL_RELE_DESLIGADO);
    pinMode(PINOS_RELES[i], OUTPUT);
    estadoReles[i] = false;
  }

  Serial.println("16 reles inicializados: todos desligados.");
}

// Liga ou desliga um rele pelo indice de 0 a 15.
inline bool definirEstadoRele(uint8_t indice, bool ligado) {
  if (indice >= QUANTIDADE_RELES) {
    return false;
  }

  digitalWrite(
    PINOS_RELES[indice],
    ligado ? NIVEL_RELE_LIGADO : NIVEL_RELE_DESLIGADO
  );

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

  json += "],\"servo\":{\"open\":";
  json += servoEstaAberto ? "true" : "false";
  json += ",\"state\":\"";
  json += servoEstaAberto ? "open" : "close";
  json += "\"}}";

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

  // Conecta a rede e inicia o servidor HTTP.
  conectarWiFi();
  iniciarServidorWeb();

  Serial.println("Inicializacao concluida.");
}

void loop() {
  // Recebe e responde aos comandos do aplicativo.
  servidor.handleClient();

  // Tenta reconectar ao Wi-Fi sem travar o servidor.
  if (WiFi.status() != WL_CONNECTED &&
      millis() - ultimaTentativaWiFi >= INTERVALO_RECONEXAO_WIFI_MS) {
    Serial.println("Wi-Fi desconectado. Tentando reconectar...");
    WiFi.disconnect();
    conectarWiFi();
  }
}
