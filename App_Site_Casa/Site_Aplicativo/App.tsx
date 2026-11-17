import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import BotaoRele from './BotaoRele';

// ========== EDITE AQUI O NOME DE CADA RELE NO SITE E NO APP ==========
// A ordem corresponde exatamente aos canais 01 a 16 do firmware.
const NOMES_RELES = [
  'Relé 1',  // Canal 01
  'Relé 2',  // Canal 02
  'Relé 3',  // Canal 03
  'Relé 4',  // Canal 04
  'Relé 5',  // Canal 05
  'Relé 6',  // Canal 06
  'Relé 7',  // Canal 07
  'Relé 8',  // Canal 08
  'Relé 9',  // Canal 09
  'Relé 10', // Canal 10
  'Relé 11', // Canal 11
  'Relé 12', // Canal 12
  'Relé 13', // Canal 13
  'Relé 14', // Canal 14
  'Relé 15', // Canal 15
  'Relé 16', // Canal 16
];
const TOTAL_RELES = NOMES_RELES.length;
const INTERVALO_ATUALIZACAO_MS = 5000;
const IP_PADRAO = 'http://192.168.1.100';
// PERSONALIZE AQUI as cores de destaque do site e aplicativo.
const CORES = [
  { nome: 'Verde', valor: '#168665' },
  { nome: 'Azul', valor: '#3569E8' },
  { nome: 'Roxo', valor: '#8253D9' },
  { nome: 'Rosa', valor: '#D04F8D' },
  { nome: 'Laranja', valor: '#D97724' },
] as const;

const TEMA_CLARO = {
  fundo: '#F3F5F9', superficie: '#FFFFFF', superficieAlt: '#F7F9FC',
  texto: '#192536', secundario: '#69788E', borda: '#E3E8F0',
  cabecalho: '#15243A', cabecalhoTexto: '#FFFFFF',
  entrada: '#FFFFFF', sucesso: '#138052', erro: '#C24145',
};
const TEMA_ESCURO = {
  fundo: '#0C1421', superficie: '#172234', superficieAlt: '#1C2B3E',
  texto: '#EFF5FC', secundario: '#A3B2C6', borda: '#2B3A50',
  cabecalho: '#1D2C42', cabecalhoTexto: '#FFFFFF',
  entrada: '#101C2C', sucesso: '#6BDC9E', erro: '#FF8585',
};


type RespostaStatus = {
  status: string;
  wifi?: boolean;
  ip?: string;
  relays?: number[];
  servo?: { open: boolean; state?: string };
  dht?: { valid: boolean; temperature: number | null; humidity: number | null; heatIndex: number | null };
};

export default function App() {
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const [modoEscuro, setModoEscuro] = useState(true);
  const [corDestaque, setCorDestaque] = useState<string>(CORES[2].valor);
  const paleta = modoEscuro ? TEMA_ESCURO : TEMA_CLARO;
  const styles = useMemo(() => criarEstilos(paleta, corDestaque), [modoEscuro, corDestaque]);
  const [endereco, setEndereco] = useState(IP_PADRAO);
  const [esp32Url, setEsp32Url] = useState(IP_PADRAO);
  const [reles, setReles] = useState<boolean[]>(Array(TOTAL_RELES).fill(false));
  const [sincronizado, setSincronizado] = useState(false);
  const requisicaoEmCurso = useRef(false);
  const [servoAberto, setServoAberto] = useState<boolean | null>(null);
  const [conectado, setConectado] = useState(false);
  const [dht, setDht] = useState<RespostaStatus["dht"] | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [relesOcupados, setRelesOcupados] = useState<boolean[]>(Array(TOTAL_RELES).fill(false));
  const [servoOcupado, setServoOcupado] = useState(false);
  const [mensagem, setMensagem] = useState('Informe o endereço do ESP32 e conecte os dispositivos à mesma rede Wi-Fi.');
  const [tipoMensagem, setTipoMensagem] = useState<'normal' | 'sucesso' | 'erro'>('normal');

  const totalLigados = useMemo(() => reles.filter(Boolean).length, [reles]);

  const chamarESP32 = useCallback(async (caminho: string) => {
    const resposta = await fetch(`${esp32Url}${caminho}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`O ESP32 respondeu com erro HTTP ${resposta.status}.`);
    const dados = await resposta.json();
    if (dados.status !== 'success') throw new Error(dados.message || 'O ESP32 não confirmou o comando.');
    return dados;
  }, [esp32Url]);

  const atualizarStatus = useCallback(async (mostrarMensagem = false) => {
    if (requisicaoEmCurso.current) return;
    requisicaoEmCurso.current = true;
    setAtualizando(true);
    try {
      const dados: RespostaStatus = await chamarESP32('/status');
      if (!Array.isArray(dados.relays) || dados.relays.length !== TOTAL_RELES) {
        throw new Error('Resposta inesperada. Confira o firmware instalado no ESP32.');
      }
      if (!dados.relays.every((estado) => estado === 0 || estado === 1)) {
        throw new Error('O ESP32 enviou estados de relés inválidos.');
      }
      setReles(dados.relays.map((estado) => estado === 1));
      setSincronizado(true);
      if (typeof dados.servo?.open === 'boolean') setServoAberto(dados.servo.open);
      setConectado(true);
      setDht(dados.dht ?? null);
      if (mostrarMensagem) {
        setMensagem(`Conectado ao ESP32${dados.ip ? ` em ${dados.ip}` : ''}.`);
        setTipoMensagem('sucesso');
      }
    } catch (erro) {
      setConectado(false);
      setSincronizado(false);
      setDht(null);
      if (mostrarMensagem) {
        setMensagem(erro instanceof Error ? erro.message : 'Não foi possível conectar ao ESP32.');
        setTipoMensagem('erro');
      }
    } finally {
      requisicaoEmCurso.current = false;
      setAtualizando(false);
    }
  }, [chamarESP32]);

  useEffect(() => {
    atualizarStatus(true);
    const temporizador = setInterval(() => atualizarStatus(false), INTERVALO_ATUALIZACAO_MS);
    return () => clearInterval(temporizador);
  }, [atualizarStatus]);

  function salvarEndereco() {
    const limpo = endereco.trim().replace(/\/$/, '');
    if (!/^https?:\/\//i.test(limpo)) {
      setMensagem('O endereço precisa começar com http:// ou https://.');
      setTipoMensagem('erro');
      return;
    }
    setSincronizado(false);
    setConectado(false);
    setEsp32Url(limpo);
    setMensagem('Endereço salvo. Testando conexão…');
    setTipoMensagem('normal');
  }

  async function alternarRele(indice: number) {
    if (!conectado || !sincronizado || requisicaoEmCurso.current) {
      setMensagem('Aguarde a sincronização com o ESP32 antes de enviar comandos.');
      setTipoMensagem('erro');
      return;
    }
    requisicaoEmCurso.current = true;
    const novoEstado = !reles[indice];
    setRelesOcupados((antigos) => antigos.map((v, i) => i === indice || v));
    try {
      await chamarESP32(`/setRelay?id=${indice}&state=${novoEstado ? 1 : 0}`);
      // O retorno do comando confirma o pedido; a proxima consulta reconcilia o estado.
      setReles((antigos) => antigos.map((v, i) => i === indice ? novoEstado : v));
      setConectado(true);
      setMensagem(`Relé ${indice + 1} ${novoEstado ? 'ligado' : 'desligado'} com sucesso.`);
      setTipoMensagem('sucesso');
    } catch (erro) {
      setConectado(false);
      setSincronizado(false);
      setMensagem(erro instanceof Error ? erro.message : 'Falha ao controlar o relé.');
      setTipoMensagem('erro');
    } finally {
      requisicaoEmCurso.current = false;
      setRelesOcupados((antigos) => antigos.map((v, i) => i === indice ? false : v));
      void atualizarStatus(false);
    }
  }

  async function definirServo(abrir: boolean) {
    if (!conectado || !sincronizado || requisicaoEmCurso.current) return;
    requisicaoEmCurso.current = true;
    setServoOcupado(true);
    try {
      await chamarESP32(`/setServo?position=${abrir ? 'open' : 'close'}`);
      setServoAberto(abrir);
      setConectado(true);
      setMensagem(`Comando para ${abrir ? 'abrir' : 'fechar'} enviado.`);
      setTipoMensagem('sucesso');
    } catch (erro) {
      setConectado(false);
      setSincronizado(false);
      setMensagem(erro instanceof Error ? erro.message : 'Falha ao controlar o servo.');
      setTipoMensagem('erro');
    } finally {
      requisicaoEmCurso.current = false;
      setServoOcupado(false);
      void atualizarStatus(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.pagina}>
        <View style={[styles.container, desktop && styles.containerDesktop]}>
          <View style={styles.cabecalho}>
            <View style={styles.marcaLinha}>
              <View style={styles.logo}><Text style={styles.logoTexto}>⌂</Text></View>
              <Text style={styles.marca}>MEU PAINEL • AUTOMAÇÃO</Text>
            </View>
            <View style={styles.cabecalhoPrincipal}>
              <View style={styles.tituloArea}>
                <Text style={styles.sobretitulo}>PAINEL DE AUTOMAÇÃO</Text>
                <Text style={styles.titulo}>Controle tudo,{'\n'}em um só lugar.</Text>
                <Text style={styles.subtitulo}>16 canais independentes • controle do servo • Wi-Fi</Text>
              </View>
              <View style={[styles.statusCard, conectado ? styles.statusOnline : styles.statusOffline]}>
                <View style={[styles.statusPonto, conectado ? styles.pontoOnline : styles.pontoOffline]} />
                <View>
                  <Text style={styles.statusLabel}>CONEXÃO</Text>
                  <Text style={styles.statusValor}>{conectado ? 'ESP32 conectado' : 'Sem conexão'}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.painelPersonalizacao}>
            <View style={styles.personalizacaoTopo}>
              <View style={styles.personalizacaoInfo}>
                <Text style={styles.tituloSecao}>Aparência</Text>
                <Text style={styles.descricaoSecao}>Escolha sua cor e o tema do painel.</Text>
              </View>
              <Pressable accessibilityRole="switch" accessibilityState={{ checked: modoEscuro }} onPress={() => setModoEscuro((anterior) => !anterior)} style={[styles.botaoTema, modoEscuro && styles.botaoTemaAtivo]}>
                <Text style={styles.botaoTemaTexto}>{modoEscuro ? '☀  Modo claro' : '☾  Modo escuro'}</Text>
              </Pressable>
            </View>
            <View style={styles.coresLinha}>
              {CORES.map((cor) => (
                <Pressable key={cor.nome} accessibilityRole="button" accessibilityLabel={`Selecionar cor ${cor.nome}`} accessibilityState={{ selected: corDestaque === cor.valor }} onPress={() => setCorDestaque(cor.valor)} style={[styles.opcaoCor, corDestaque === cor.valor && { borderColor: cor.valor, borderWidth: 2 }]}>
                  <View style={[styles.bolinhaCor, { backgroundColor: cor.valor }]} />
                  <Text style={styles.opcaoCorTexto}>{cor.nome}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.resumoLinha}>
            <View style={styles.resumoCard}>
              <Text style={styles.resumoLabel}>DISPOSITIVOS ATIVOS</Text>
              <Text style={styles.resumoNumero}>{conectado && sincronizado ? totalLigados : '—'}<Text style={styles.resumoTotal}> / {TOTAL_RELES}</Text></Text>
              <Text style={styles.resumoAjuda}>{conectado && sincronizado ? 'Relés comandados como ligados' : 'Aguardando sincronização'}</Text>
            </View>
            <View style={styles.resumoCard}>
              <Text style={styles.resumoLabel}>PORTA / SERVO</Text>
              <Text style={styles.resumoNumeroMenor}>{servoAberto === null ? '—' : servoAberto ? 'Aberta' : 'Fechada'}</Text>
              <Text style={styles.resumoAjuda}>Estado informado pelo ESP32</Text>
            </View>
          </View>

          <View style={styles.painel}>
            <View style={[styles.tituloSecaoLinha, !desktop && styles.tituloSecaoMobile]}>
              <View style={styles.tituloSecaoInfo}>
                <Text style={styles.tituloSecao}>Seus 16 dispositivos</Text>
                <Text style={styles.descricaoSecao}>{conectado && sincronizado ? 'Estados informados pelo firmware (não são sensores físicos).' : 'Aguardando leitura dos estados do ESP32.'}</Text>
              </View>
              <Pressable disabled={atualizando} accessibilityRole="button" onPress={() => atualizarStatus(true)} style={({ pressed }) => [styles.botaoAtualizar, !desktop && styles.botaoAtualizarMobile, pressed && styles.pressionado]}>
                {atualizando ? <ActivityIndicator color="#D9F5EC" size="small" /> : <Text style={styles.botaoAtualizarTexto}>↻  Atualizar</Text>}
              </Pressable>
            </View>
            <View style={styles.gradeReles}>
              {reles.map((ligado, indice) => (
                <BotaoRele key={indice} id={indice} nome={NOMES_RELES[indice]} ligado={ligado}
                  carregando={relesOcupados[indice]} disponivel={conectado && sincronizado} onPress={() => alternarRele(indice)} desktop={desktop} destaque={corDestaque} escuro={modoEscuro} />
              ))}
            </View>
          </View>

          <View style={styles.painel}>
            <View style={styles.sensorCabecalho}>
              <View>
                <Text style={styles.tituloSecao}>Clima da casa</Text>
                <Text style={styles.descricaoSecao}>Sensor DHT11 · atualização automática a cada 5 segundos</Text>
              </View>
              <Text style={[styles.sensorIndicador, { color: conectado && dht?.valid ? paleta.sucesso : paleta.secundario }]}>
                {!conectado ? 'ESP32 offline' : !dht ? 'Aguardando sensor' : dht.valid ? '● Sensor ativo' : 'Sensor sem leitura'}
              </Text>
            </View>
            <View style={styles.sensorGrade}>
              {[
                { rotulo: 'TEMPERATURA', valor: dht?.valid && dht.temperature != null ? `${dht.temperature.toFixed(1)} °C` : '—', simbolo: '🌡' },
                { rotulo: 'UMIDADE', valor: dht?.valid && dht.humidity != null ? `${dht.humidity.toFixed(1)} %` : '—', simbolo: '💧' },
                { rotulo: 'SENSAÇÃO TÉRMICA', valor: dht?.valid && dht.heatIndex != null ? `${dht.heatIndex.toFixed(1)} °C` : '—', simbolo: '☀' },
              ].map((item) => (
                <View key={item.rotulo} style={styles.sensorCartao}>
                  <Text style={styles.sensorRotulo}>{item.simbolo}  {item.rotulo}</Text>
                  <Text style={styles.sensorValor}>{item.valor}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.sensorNota}>As medições são informativas e não acionam nenhum relé.</Text>
          </View>

          <View style={[styles.painel, styles.painelServo]}>
            <View style={styles.servoIcone}><Text style={styles.servoIconeTexto}>↔</Text></View>
            <View style={styles.servoInfo}>
              <Text style={styles.tituloSecao}>Controle de acesso</Text>
              <Text style={styles.descricaoSecao}>Porta com acionamento pelo servo motor.</Text>
              <Text style={styles.estadoServo}>Estado atual: <Text style={styles.estadoServoDestaque}>{servoAberto === null ? 'aguardando leitura' : servoAberto ? 'aberta' : 'fechada'}</Text></Text>
            </View>
            <View style={styles.acoesServo}>
              <Pressable disabled={servoOcupado || !conectado || !sincronizado} onPress={() => definirServo(true)} style={({ pressed }) => [styles.botaoAbrir, pressed && styles.pressionado, servoOcupado && styles.desabilitado]}>
                {servoOcupado ? <ActivityIndicator color="#08251D" /> : <Text style={styles.botaoAbrirTexto}>Abrir porta</Text>}
              </Pressable>
              <Pressable disabled={servoOcupado || !conectado || !sincronizado} onPress={() => definirServo(false)} style={({ pressed }) => [styles.botaoFechar, pressed && styles.pressionado, servoOcupado && styles.desabilitado]}>
                <Text style={styles.botaoFecharTexto}>Fechar</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.painelConexao}>
            <View style={styles.conexaoTituloLinha}>
              <View><Text style={styles.tituloConexao}>Configuração da conexão</Text><Text style={styles.descricaoConexao}>Digite o IP exibido no Monitor Serial do ESP32.</Text></View>
              <Text style={styles.wifiSimbolo}>⌁</Text>
            </View>
            <View style={[styles.linhaIp, !desktop && styles.linhaIpMobile]}>
              <TextInput value={endereco} onChangeText={setEndereco} autoCapitalize="none" autoCorrect={false}
                keyboardType="url" placeholder="http://192.168.1.100" placeholderTextColor="#718096" style={styles.inputIp} />
              <Pressable onPress={salvarEndereco} style={({ pressed }) => [styles.botaoSalvar, pressed && styles.pressionado]}><Text style={styles.botaoSalvarTexto}>Salvar endereço</Text></Pressable>
            </View>
            <Text style={[styles.mensagem, tipoMensagem === 'sucesso' && styles.mensagemSucesso, tipoMensagem === 'erro' && styles.mensagemErro]}>{mensagem}</Text>
          </View>

          <Text style={styles.rodape}>CASA INTELIGENTE  ·  CONTROLE LOCAL VIA WI-FI  ·  SINCRONIZAÇÃO A CADA 5 SEGUNDOS</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type Paleta = typeof TEMA_CLARO;
function criarEstilos(tema: Paleta, destaque: string) {
return StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.fundo },
  pagina: { flexGrow: 1, paddingHorizontal: 18, paddingVertical: 24, alignItems: 'center' },
  container: { width: '100%', maxWidth: 1120 },
  containerDesktop: { width: '100%' },
  cabecalho: { backgroundColor: tema.cabecalho, borderRadius: 24, padding: 26, overflow: 'hidden' },
  marcaLinha: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 30 },
  logo: { width: 36, height: 36, borderRadius: 12, backgroundColor: destaque, alignItems: 'center', justifyContent: 'center' },
  logoTexto: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', lineHeight: 30 },
  marca: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', letterSpacing: 2 },
  marcaDestaque: { color: destaque },
  cabecalhoPrincipal: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' },
  tituloArea: { flex: 1, minWidth: 220 },
  sobretitulo: { color: '#C6D6ED', fontSize: 10, fontWeight: '800', letterSpacing: 2.2, marginBottom: 10 },
  titulo: { color: '#FFFFFF', fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -1.2 },
  subtitulo: { color: '#D1DDEF', fontSize: 13, marginTop: 12, lineHeight: 20 },
  statusCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 14, borderWidth: 1 },
  statusOnline: { backgroundColor: '#1D463C', borderColor: '#356D5C' },
  statusOffline: { backgroundColor: '#3B302B', borderColor: '#745044' },
  statusPonto: { width: 9, height: 9, borderRadius: 5 },
  pontoOnline: { backgroundColor: '#75D6A9' },
  pontoOffline: { backgroundColor: '#F2A18B' },
  statusLabel: { color: '#D1DDEF', fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  statusValor: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginTop: 3 },
  resumoLinha: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  resumoCard: { flexGrow: 1, flexBasis: 140, minWidth: 0, backgroundColor: tema.superficie, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: tema.borda },
  resumoLabel: { color: tema.secundario, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  resumoNumero: { color: tema.texto, fontSize: 30, fontWeight: '800', marginTop: 7 },
  resumoTotal: { color: tema.secundario, fontSize: 17, fontWeight: '600' },
  resumoNumeroMenor: { color: tema.texto, fontSize: 25, fontWeight: '800', marginTop: 9 },
  resumoAjuda: { color: tema.secundario, fontSize: 11, marginTop: 3 },
  painel: { backgroundColor: tema.superficie, borderRadius: 20, padding: 20, marginTop: 14, borderWidth: 1, borderColor: tema.borda },
  tituloSecaoLinha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 },
  tituloSecaoMobile: { flexDirection: 'column', alignItems: 'stretch' },
  tituloSecaoInfo: { flexShrink: 1, minWidth: 0 },
  botaoAtualizarMobile: { alignSelf: 'stretch', width: '100%', minHeight: 42 },
  tituloSecao: { color: tema.texto, fontSize: 17, fontWeight: '800' },
  descricaoSecao: { color: tema.secundario, fontSize: 11, marginTop: 5 },
  botaoAtualizar: { backgroundColor: destaque, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, minWidth: 100, alignItems: 'center' },
  botaoAtualizarTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  gradeReles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-start' },
  sensorCabecalho: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 },
  sensorIndicador: { fontSize: 11, fontWeight: '700' },
  sensorGrade: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sensorCartao: { flexGrow: 1, flexBasis: 175, minWidth: 0, borderRadius: 14, backgroundColor: tema.superficieAlt, padding: 16, borderWidth: 1, borderColor: tema.borda },
  sensorRotulo: { color: tema.secundario, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  sensorValor: { color: tema.texto, fontSize: 27, fontWeight: '800', marginTop: 12 },
  sensorNota: { color: tema.secundario, fontSize: 10, marginTop: 12 },
  painelServo: { flexDirection: 'row', alignItems: 'center', gap: 15, flexWrap: 'wrap' },
  servoIcone: { width: 48, height: 48, borderRadius: 15, backgroundColor: tema.superficieAlt, alignItems: 'center', justifyContent: 'center' },
  servoIconeTexto: { color: destaque, fontSize: 26, fontWeight: '700' },
  servoInfo: { flex: 1, minWidth: 170 },
  estadoServo: { color: tema.secundario, fontSize: 11, marginTop: 8 },
  estadoServoDestaque: { color: destaque, fontWeight: '800' },
  acoesServo: { flexDirection: 'row', gap: 8 },
  botaoAbrir: { backgroundColor: destaque, borderRadius: 10, paddingHorizontal: 17, paddingVertical: 12, minWidth: 100, alignItems: 'center', justifyContent: 'center' },
  botaoAbrirTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  botaoFechar: { backgroundColor: tema.superficieAlt, borderRadius: 10, paddingHorizontal: 17, paddingVertical: 12, minWidth: 80, alignItems: 'center', justifyContent: 'center' },
  botaoFecharTexto: { color: tema.texto, fontSize: 11, fontWeight: '800' },
  pressionado: { opacity: 0.72 },
  desabilitado: { opacity: 0.55 },
  painelConexao: { backgroundColor: tema.superficie, borderRadius: 18, padding: 19, marginTop: 14 },
  conexaoTituloLinha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tituloConexao: { color: tema.texto, fontSize: 14, fontWeight: '800' },
  descricaoConexao: { color: tema.secundario, fontSize: 11, marginTop: 4 },
  wifiSimbolo: { color: destaque, fontSize: 28, fontWeight: '800' },
  linhaIp: { flexDirection: 'row', gap: 9, marginTop: 14 },
  linhaIpMobile: { flexDirection: 'column' },
  inputIp: { flex: 1, minWidth: 0, backgroundColor: tema.entrada, borderWidth: 1, borderColor: tema.borda, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, color: tema.texto, fontSize: 13 },
  botaoSalvar: { backgroundColor: destaque, borderRadius: 10, paddingHorizontal: 17, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  botaoSalvarTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  mensagem: { color: tema.secundario, fontSize: 10, marginTop: 10, lineHeight: 15 },
  mensagemSucesso: { color: tema.sucesso },
  mensagemErro: { color: tema.erro },
  painelPersonalizacao: { backgroundColor: tema.superficie, borderRadius: 18, padding: 18, marginTop: 14, borderWidth: 1, borderColor: tema.borda },
  personalizacaoTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  personalizacaoInfo: { flexGrow: 1, flexShrink: 1 },
  botaoTema: { paddingVertical: 10, paddingHorizontal: 15, backgroundColor: tema.superficieAlt, borderWidth: 1, borderColor: tema.borda, borderRadius: 12 },
  botaoTemaAtivo: { borderColor: destaque },
  botaoTemaTexto: { fontWeight: '700', color: tema.texto, fontSize: 12 },
  coresLinha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  opcaoCor: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: tema.borda, paddingHorizontal: 10, paddingVertical: 9, gap: 7, borderRadius: 11, backgroundColor: tema.superficieAlt },
  bolinhaCor: { width: 15, height: 15, borderRadius: 8 },
  opcaoCorTexto: { color: tema.texto, fontSize: 11, fontWeight: '700' },
  rodape: { color: tema.secundario, fontSize: 8, fontWeight: '700', letterSpacing: 1, textAlign: 'center', marginTop: 20, marginBottom: 8 },
});
}
