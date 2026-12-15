# App_de_Automacao
# 🏠 Sistema de Automação Residencial

![ESP32](https://img.shields.io/badge/ESP32-IoT-red)
![React Native](https://img.shields.io/badge/React_Native-61DAFB?logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-000020?logo=expo)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/Status-Em_desenvolvimento-green)

## 📖 Sobre o projeto

Este projeto consiste no desenvolvimento de um sistema de automação residencial utilizando um ESP32, integrado a uma interface web e a um aplicativo mobile.

O sistema permite controlar e monitorar dispositivos de uma residência inteligente de maneira simples, intuitiva e centralizada, utilizando a rede Wi-Fi.

O aplicativo e o site compartilham a mesma base de código, facilitando a manutenção, a implementação de novas funcionalidades e a compatibilidade entre diferentes dispositivos.

## 🎯 Objetivos

- Desenvolver um sistema de automação residencial de baixo custo.
- Integrar hardware e software utilizando conceitos de Internet das Coisas (IoT).
- Permitir o controle de dispositivos pelo computador e pelo celular.
- Desenvolver uma interface moderna, intuitiva e responsiva.
- Facilitar a manutenção e a expansão do sistema.

## ⚙️ Funcionalidades

- Controle individual dos dispositivos.
- Acionamento de módulos relés.
- Controle de abertura e fechamento da garagem.
- Monitoramento do estado dos dispositivos.
- Organização dos dispositivos por ambientes e andares.
- Controle centralizado da residência.
- Comunicação através da rede Wi-Fi.
- Interface com tema escuro.
- Compatibilidade com computadores e smartphones.
- Código compartilhado entre aplicativo e site.

## 💻 Tecnologias utilizadas

### Software

| Tecnologia | Finalidade |
|---|---|
| React Native | Desenvolvimento da interface |
| Expo | Execução multiplataforma |
| React Native Web | Compatibilidade com navegadores |
| JavaScript | Lógica da aplicação |
| C/C++ | Programação do ESP32 |
| HTTP | Comunicação entre software e hardware |
| Arduino IDE | Programação do microcontrolador |

### Hardware

- ESP32 WROOM-32.
- Módulos relés.
- Servomotor.
- Sensor de temperatura e umidade DHT11.
- LEDs e componentes eletrônicos.
- Jumpers e alimentação elétrica.

## 🌐 Comunicação entre o ESP32 e a aplicação

O ESP32 funciona como um servidor HTTP conectado à rede Wi-Fi local.

O aplicativo e o site utilizam o endereço IP do microcontrolador para enviar requisições HTTP, permitindo o controle dos dispositivos conectados.

Ao pressionar um botão na interface, uma requisição é enviada ao ESP32, que interpreta o comando recebido e realiza a ação correspondente.

A aplicação também consulta o microcontrolador para obter informações sobre o estado dos dispositivos.

### Arquitetura do sistema

```text
┌──────────────┐     ┌──────────────┐
│ Aplicativo   │     │     Site     │
│    Mobile    │     │     Web      │
└──────┬───────┘     └──────┬───────┘
       │                    │
       └─────────┬──────────┘
                 │
         Código compartilhado
                 │
          Requisições HTTP
                 │
           Rede Wi-Fi
                 │
           ┌─────▼─────┐
           │   ESP32   │
           └─────┬─────┘
                 │
      ┌──────────┼──────────┐
      │          │          │
    Relés     Sensores    Servo
```

## 🚀 Como executar o projeto

### Pré-requisitos

- Node.js.
- NPM.
- Expo Go instalado no celular.
- Arduino IDE.
- ESP32 conectado à rede Wi-Fi.

### 1. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO
```

### 2. Instalar as dependências

Acesse a pasta da aplicação e execute:

```bash
npm install
```

### 3. Iniciar a aplicação

```bash
npx expo start
```

### 4. Executar no navegador

Pressione a tecla `W` no terminal ou execute:

```bash
npx expo start --web
```

### 5. Executar no celular

- Abra o aplicativo Expo Go.
- Escaneie o QR Code apresentado no terminal.
- Aguarde o carregamento da aplicação.

## 🔌 Configuração do ESP32

1. Abra o código do ESP32 na Arduino IDE.
2. Configure o nome e a senha da rede Wi-Fi.
3. Conecte o ESP32 ao computador.
4. Selecione a placa e a porta de comunicação.
5. Envie o código para o microcontrolador.
6. Verifique o endereço IP pelo monitor serial.
7. Configure o endereço IP na aplicação.

Para a comunicação local, o dispositivo utilizado para acessar a aplicação deve possuir acesso à mesma rede do ESP32.

## 📱 Compatibilidade

| Plataforma | Tecnologia |
|---|---|
| Android | Expo / React Native |
| Windows | Navegador web |
| Linux | Navegador web |
| macOS | Navegador web |
| Navegadores mobile | React Native Web |

## 🔐 Segurança

O sistema foi desenvolvido inicialmente para utilização em uma rede local.

Não é recomendado disponibilizar diretamente o servidor HTTP do ESP32 na internet sem implementar mecanismos adequados de autenticação, criptografia e controle de acesso.

## 📌 Melhorias futuras

- [ ] Melhorar a organização e documentação do código.
- [ ] Separar os arquivos de estilização.
- [ ] Aprimorar a responsividade da interface.
- [ ] Implementar autenticação de usuários.
- [ ] Adicionar agendamento de dispositivos.
- [ ] Implementar rotinas automáticas.
- [ ] Adicionar histórico de acionamentos.
- [ ] Implementar monitoramento de consumo energético.
- [ ] Implementar notificações.
- [ ] Desenvolver acesso remoto seguro.

## 🎓 Contexto acadêmico

Projeto acadêmico desenvolvido no curso de Engenharia da Computação do Instituto Federal do Rio de Janeiro (IFRJ) — Campus Niterói.

O projeto integra conhecimentos de programação, desenvolvimento mobile, desenvolvimento web, eletrônica, sistemas embarcados e Internet das Coisas (IoT).

## 👥 Desenvolvedores

Projeto desenvolvido por estudantes de Engenharia da Computação.

---

**Desenvolvido com o objetivo de tornar a automação residencial mais acessível, prática e inteligente.**

