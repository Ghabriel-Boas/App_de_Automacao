# Firmware — ESP32 WROOM-32

O firmware foi consolidado em um único arquivo: `CasaInteligente.ino`.
As antigas partes `Configuracao.h`, `ControleRele.h`, `ControleServo.h` e
`ServidorWeb.h` estão incorporadas nele. Não é necessário copiar esses headers.

## Preparação

1. Abra `CasaInteligente.ino` na Arduino IDE.
2. Preencha `WIFI_NOME` e `WIFI_SENHA` na seção de configuração do próprio arquivo.
3. Instale o pacote de placas **esp32 by Espressif Systems**.
4. Instale a biblioteca **ESP32Servo** pelo Gerenciador de Bibliotecas.
5. Selecione uma placa compatível com ESP32 WROOM-32 (normalmente `ESP32 Dev Module`).
6. Envie o programa.
7. Abra o Monitor Serial em **115200 baud** e anote o IP exibido.
8. Configure esse IP em `SITE_E_APLICATIVO/aplicativo/App.tsx`. No site, informe-o no próprio painel.

## Pinos configurados

| Função | GPIO |
|---|---:|
| Relés 1 a 13 | 4, 25, 13, 14, 18, 19, 21, 22, 23, 26, 27, 32, 33 |
| Relé 14 | 16 |
| Relé 15 | 17 |
| Relé 16 | 5 |
| Sinal do servo | 2 |

GPIO 2 e GPIO 5 participam da configuração de inicialização (strapping) do ESP32.
Confirme o comportamento do hardware real. Se a placa não iniciar de forma
consistente, redistribua os GPIOs ou use uma expansão de entradas/saídas.

## Servo motor

- Ângulo fechado: `SERVO_ANGULO_FECHADO` (inicialmente 0°).
- Ângulo aberto: `SERVO_ANGULO_ABERTO` (inicialmente 90°).
- Ajuste os ângulos à mecânica sem forçar o batente.
- Não alimente o servo pelo pino 3V3 do ESP32. Use fonte adequada ao servo e
  una o GND da fonte ao GND do ESP32.

## Relés

A lógica preservada pressupõe módulo ativo em nível baixo:
- `LOW` = ligado
- `HIGH` = desligado

Confirme a especificação do seu módulo e a compatibilidade dos sinais de 3,3 V.
Teste primeiro sem cargas de rede elétrica. A instalação em tensão de rede deve
ser feita com isolamento e proteção adequados por pessoa qualificada.

## Rotas HTTP

- `GET /status` — consulta os 16 relés e o servo.
- `GET /setRelay?id=0&state=1` — liga o relé 1. IDs de 0 a 15; `state=0` desliga.
- `GET /setServo?position=open` — abre o servo.
- `GET /setServo?position=close` — fecha o servo.
- `GET /toggle?rele=0` — rota antiga mantida para compatibilidade.

O servidor é local e não possui HTTPS/autenticação. Não encaminhe a porta 80
do roteador para a internet; use somente em uma rede Wi-Fi confiável.
