# HomeSync — aplicativo e site com código compartilhado

O projeto usa React Native + Expo + React Native Web. A tela e a lógica de controle ficam em um único código (`App.tsx` e `BotaoRele.tsx`), executado no Android e no navegador.

## Instalação

Instale Node.js LTS. Abra o terminal nesta pasta e execute:

```bash
npm install
npx expo install react-dom react-native-web @expo/metro-runtime
```

## Abrir no celular e no site

```bash
npx expo start --tunnel ngrok
```

## Conectar ao ESP32

1. Grave `FIRMWARE/CasaInteligente.ino` na placa e conecte-a à rede Wi-Fi.
2. Veja o IP no Monitor Serial.
3. Abra o painel no celular ou navegador e informe o endereço no campo de conexão, por exemplo `http://192.168.1.100`.
4. O dispositivo que executa o painel e o ESP32 devem estar na mesma rede local.

O endereço pode ser configurado diretamente no painel, tanto no app quanto no site. A tela consulta o estado a cada cinco segundos.

## Arquivos principais

- `App.tsx`: tela, estados, conexão HTTP e comandos.
- `BotaoRele.tsx`: cartão reutilizável dos 16 relés.
- `app.json`: configuração Expo para Android e Web.

## Observação de segurança

O firmware usa HTTP sem autenticação. Mantenha o ESP32 em uma rede Wi-Fi confiável e não exponha a porta do dispositivo diretamente à internet. `usesCleartextTraffic` permite HTTP local no Android; isso não adiciona criptografia.
