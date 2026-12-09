# Casa Inteligente

O painel usa React Native, Expo e React Native Web. Ele controla os relés, o servo e acompanha o sensor DHT11 pela rede local.

## Abrir no celular e no computador

Instale o Node.js 22.13 ou superior. Extraia o ZIP e abra o terminal na pasta
`App_Site_Casa/Site_Aplicativo`, onde está o arquivo `package.json`.

```bash
npx expo start --tunnel ngrok
```

- **Celular:** use o Expo Go compatível com o Expo SDK 58 e escaneie o QR code que aparece no terminal. No Android, abra o leitor do Expo Go. No iPhone, use o app Câmera e toque no link.
- **Computador:** pressione **w** no mesmo terminal para abrir no navegador. Para iniciar só a versão do navegador, use `npm run web`.
- **ESP32:** conecte o computador, o celular e a placa à mesma rede local. Em **Configurações → Conexão com o ESP32**, informe o endereço HTTP do Monitor Serial em cada aparelho. Use **Testar conexão**. Se o sistema pedir acesso à rede local, permita para o app ou navegador.

A prévia hospedada usa um ESP32 simulado. Para controlar a placa real, abra o projeto local com os comandos acima. No computador, use a URL local informada pelo Expo.

## Configurar e personalizar

1. Abra **☰ → Configurações**. Em **Conexão com o ESP32**, informe o endereço exibido no Monitor Serial, por exemplo `http://192.168.1.100`, e toque em **Salvar e conectar**. O cartão mostra o IP informado pela placa, a conexão Wi-Fi e os canais detectados. Use **Testar conexão** para consultar a placa novamente.
2. Em **Aparência**, escolha **Claro** ou **Escuro** e uma paleta de cores. A escolha se aplica ao painel, aos cartões, aos campos e ao menu. As amostras mostram os modos com a paleta selecionada.
3. Use **Organizar dispositivos → Editar** para mudar o nome e o grupo de cada canal. Use as setas para reordenar dispositivos dentro do grupo e **Ocultar do painel** ou **Mostrar no painel** para escolher os canais visíveis.

Na seção **Dispositivos** do painel, toque em **⋯** para abrir as ações em grupo. **Ligar todos** e **Desligar todos** enviam o comando aos canais habilitados do ESP32, inclusive os ocultos. Em **Organizar → Editar**, use **Desabilitar dispositivo** e salve para bloquear comandos do painel para aquele canal. O estado atual do dispositivo é preservado.

O aplicativo usa uma casa por aparelho ou navegador. Ao abrir dados da versão anterior, ele aproveita a casa que estava selecionada e os canais organizados em outras casas com o mesmo endereço de ESP32. Os dados antigos ficam gravados separadamente.

## Estrutura

- `App.tsx` reúne a navegação, o menu lateral e a persistência.
- `src/Painel.tsx`, `src/Organizador.tsx`, `src/Configuracoes.tsx` e `src/Aparencia.tsx` implementam a interface.
- `src/useControlador.ts` envia comandos e lê o estado do ESP32.
- `../FIRMWARE/CasaInteligente.ino` contém o firmware.

O ESP32 recebe comandos HTTP sem autenticação. Use a placa na rede local.
