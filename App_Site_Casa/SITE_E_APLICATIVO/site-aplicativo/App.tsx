import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

const TOTAL_RELES = 16;
const INTERVALO_ATUALIZACAO_MS = 5000;
const IP_PADRAO = 'http://192.168.1.100';

type RespostaStatus = {
  status: string;
  wifi?: boolean;
  ip?: string;
  relays?: number[];
  servo?: { open: boolean; state?: string };
};

export default function App() {
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const [endereco, setEndereco] = useState(IP_PADRAO);
  const [esp32Url, setEsp32Url] = useState(IP_PADRAO);
  const [reles, setReles] = useState<boolean[]>(Array(TOTAL_RELES).fill(false));
  const [servoAberto, setServoAberto] = useState<boolean | null>(null);
  const [conectado, setConectado] = useState(false);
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
    setAtualizando(true);
    try {
      const dados: RespostaStatus = await chamarESP32('/status');
      if (!Array.isArray(dados.relays) || dados.relays.length !== TOTAL_RELES) {
        throw new Error('Resposta inesperada. Confira o firmware instalado no ESP32.');
      }
      setReles(dados.relays.map((estado) => estado === 1));
      if (typeof dados.servo?.open === 'boolean') setServoAberto(dados.servo.open);
      setConectado(true);
      if (mostrarMensagem) {
        setMensagem(`Conectado ao ESP32${dados.ip ? ` em ${dados.ip}` : ''}.`);
        setTipoMensagem('sucesso');
      }
    } catch (erro) {
      setConectado(false);
      if (mostrarMensagem) {
        setMensagem(erro instanceof Error ? erro.message : 'Não foi possível conectar ao ESP32.');
        setTipoMensagem('erro');
      }
    } finally {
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
    setEsp32Url(limpo);
    setMensagem('Endereço salvo. Testando conexão…');
    setTipoMensagem('normal');
  }

  async function alternarRele(indice: number) {
    const novoEstado = !reles[indice];
    setRelesOcupados((antigos) => antigos.map((v, i) => i === indice || v));
    try {
      await chamarESP32(`/setRelay?id=${indice}&state=${novoEstado ? 1 : 0}`);
      setReles((antigos) => antigos.map((v, i) => i === indice ? novoEstado : v));
      setConectado(true);
      setMensagem(`Relé ${indice + 1} ${novoEstado ? 'ligado' : 'desligado'} com sucesso.`);
      setTipoMensagem('sucesso');
    } catch (erro) {
      setConectado(false);
      setMensagem(erro instanceof Error ? erro.message : 'Falha ao controlar o relé.');
      setTipoMensagem('erro');
    } finally {
      setRelesOcupados((antigos) => antigos.map((v, i) => i === indice ? false : v));
    }
  }

  async function definirServo(abrir: boolean) {
    setServoOcupado(true);
    try {
      await chamarESP32(`/setServo?position=${abrir ? 'open' : 'close'}`);
      setServoAberto(abrir);
      setConectado(true);
      setMensagem(`Comando para ${abrir ? 'abrir' : 'fechar'} enviado.`);
      setTipoMensagem('sucesso');
    } catch (erro) {
      setConectado(false);
      setMensagem(erro instanceof Error ? erro.message : 'Falha ao controlar o servo.');
      setTipoMensagem('erro');
    } finally {
      setServoOcupado(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.pagina}>
        <View style={[styles.container, desktop && styles.containerDesktop]}>
          <View style={styles.cabecalho}>
            <View style={styles.marcaLinha}>
              <View style={styles.logo}><Text style={styles.logoTexto}>⌂</Text></View>
              <Text style={styles.marca}>HOME<Text style={styles.marcaDestaque}>SYNC</Text></Text>
            </View>
            <View style={styles.cabecalhoPrincipal}>
              <View style={styles.tituloArea}>
                <Text style={styles.sobretitulo}>AUTOMAÇÃO RESIDENCIAL</Text>
                <Text style={styles.titulo}>Sua casa,{ '\n' }sob seu controle.</Text>
                <Text style={styles.subtitulo}>Gerencie iluminação e acesso em um só lugar.</Text>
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

          <View style={styles.resumoLinha}>
            <View style={styles.resumoCard}>
              <Text style={styles.resumoLabel}>DISPOSITIVOS ATIVOS</Text>
              <Text style={styles.resumoNumero}>{totalLigados}<Text style={styles.resumoTotal}> / {TOTAL_RELES}</Text></Text>
              <Text style={styles.resumoAjuda}>Relés ligados agora</Text>
            </View>
            <View style={styles.resumoCard}>
              <Text style={styles.resumoLabel}>PORTA / SERVO</Text>
              <Text style={styles.resumoNumeroMenor}>{servoAberto === null ? '—' : servoAberto ? 'Aberta' : 'Fechada'}</Text>
              <Text style={styles.resumoAjuda}>Estado informado pelo ESP32</Text>
            </View>
          </View>

          <View style={styles.painel}>
            <View style={styles.tituloSecaoLinha}>
              <View>
                <Text style={styles.tituloSecao}>Iluminação e tomadas</Text>
                <Text style={styles.descricaoSecao}>Toque em um dispositivo para alterar o estado.</Text>
              </View>
              <Pressable onPress={() => atualizarStatus(true)} style={({ pressed }) => [styles.botaoAtualizar, pressed && styles.pressionado]}>
                {atualizando ? <ActivityIndicator color="#D9F5EC" size="small" /> : <Text style={styles.botaoAtualizarTexto}>↻  Atualizar</Text>}
              </Pressable>
            </View>
            <View style={styles.gradeReles}>
              {reles.map((ligado, indice) => (
                <BotaoRele key={indice} id={indice} nome={`Relé ${indice + 1}`} ligado={ligado}
                  carregando={relesOcupados[indice]} onPress={() => alternarRele(indice)} desktop={desktop} />
              ))}
            </View>
          </View>

          <View style={[styles.painel, styles.painelServo]}>
            <View style={styles.servoIcone}><Text style={styles.servoIconeTexto}>↔</Text></View>
            <View style={styles.servoInfo}>
              <Text style={styles.tituloSecao}>Controle de acesso</Text>
              <Text style={styles.descricaoSecao}>Porta com acionamento pelo servo motor.</Text>
              <Text style={styles.estadoServo}>Estado atual: <Text style={styles.estadoServoDestaque}>{servoAberto === null ? 'aguardando leitura' : servoAberto ? 'aberta' : 'fechada'}</Text></Text>
            </View>
            <View style={styles.acoesServo}>
              <Pressable disabled={servoOcupado} onPress={() => definirServo(true)} style={({ pressed }) => [styles.botaoAbrir, pressed && styles.pressionado, servoOcupado && styles.desabilitado]}>
                {servoOcupado ? <ActivityIndicator color="#08251D" /> : <Text style={styles.botaoAbrirTexto}>Abrir porta</Text>}
              </Pressable>
              <Pressable disabled={servoOcupado} onPress={() => definirServo(false)} style={({ pressed }) => [styles.botaoFechar, pressed && styles.pressionado, servoOcupado && styles.desabilitado]}>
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

          <Text style={styles.rodape}>HOMESYNC  ·  CONTROLE LOCAL PELA REDE WI-FI  ·  ATUALIZAÇÃO A CADA 5 SEGUNDOS</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F3F6F5' },
  pagina: { flexGrow: 1, paddingHorizontal: 18, paddingVertical: 24, alignItems: 'center' },
  container: { width: '100%', maxWidth: 1120 },
  containerDesktop: { width: '100%' },
  cabecalho: { backgroundColor: '#102A27', borderRadius: 24, padding: 26, overflow: 'hidden' },
  marcaLinha: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 30 },
  logo: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#B8E6D5', alignItems: 'center', justifyContent: 'center' },
  logoTexto: { color: '#102A27', fontSize: 25, fontWeight: '800', lineHeight: 30 },
  marca: { color: '#F3FAF7', fontSize: 14, fontWeight: '900', letterSpacing: 2 },
  marcaDestaque: { color: '#A9DDC9' },
  cabecalhoPrincipal: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' },
  tituloArea: { flex: 1, minWidth: 220 },
  sobretitulo: { color: '#A9DDC9', fontSize: 10, fontWeight: '800', letterSpacing: 2.2, marginBottom: 10 },
  titulo: { color: '#FFFFFF', fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -1.2 },
  subtitulo: { color: '#C0D2CC', fontSize: 13, marginTop: 12, lineHeight: 20 },
  statusCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 14, borderWidth: 1 },
  statusOnline: { backgroundColor: '#1A4037', borderColor: '#356B58' },
  statusOffline: { backgroundColor: '#3B302B', borderColor: '#745044' },
  statusPonto: { width: 9, height: 9, borderRadius: 5 },
  pontoOnline: { backgroundColor: '#75D6A9' },
  pontoOffline: { backgroundColor: '#F2A18B' },
  statusLabel: { color: '#AFC6BC', fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  statusValor: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginTop: 3 },
  resumoLinha: { flexDirection: 'row', gap: 12, marginTop: 14 },
  resumoCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#E4EBE7' },
  resumoLabel: { color: '#7B8C84', fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  resumoNumero: { color: '#163D32', fontSize: 30, fontWeight: '800', marginTop: 7 },
  resumoTotal: { color: '#8B9B93', fontSize: 17, fontWeight: '600' },
  resumoNumeroMenor: { color: '#163D32', fontSize: 25, fontWeight: '800', marginTop: 9 },
  resumoAjuda: { color: '#8B9B93', fontSize: 11, marginTop: 3 },
  painel: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, marginTop: 14, borderWidth: 1, borderColor: '#E4EBE7' },
  tituloSecaoLinha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 },
  tituloSecao: { color: '#18372F', fontSize: 17, fontWeight: '800' },
  descricaoSecao: { color: '#87958E', fontSize: 11, marginTop: 5 },
  botaoAtualizar: { backgroundColor: '#183D33', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, minWidth: 100, alignItems: 'center' },
  botaoAtualizarTexto: { color: '#E4F4EC', fontSize: 11, fontWeight: '800' },
  gradeReles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-start' },
  painelServo: { flexDirection: 'row', alignItems: 'center', gap: 15, flexWrap: 'wrap' },
  servoIcone: { width: 48, height: 48, borderRadius: 15, backgroundColor: '#E6F2EC', alignItems: 'center', justifyContent: 'center' },
  servoIconeTexto: { color: '#28614B', fontSize: 26, fontWeight: '700' },
  servoInfo: { flex: 1, minWidth: 170 },
  estadoServo: { color: '#89978F', fontSize: 11, marginTop: 8 },
  estadoServoDestaque: { color: '#2B6650', fontWeight: '800' },
  acoesServo: { flexDirection: 'row', gap: 8 },
  botaoAbrir: { backgroundColor: '#BDE7D3', borderRadius: 10, paddingHorizontal: 17, paddingVertical: 12, minWidth: 100, alignItems: 'center', justifyContent: 'center' },
  botaoAbrirTexto: { color: '#153F31', fontSize: 11, fontWeight: '900' },
  botaoFechar: { backgroundColor: '#EEF2EF', borderRadius: 10, paddingHorizontal: 17, paddingVertical: 12, minWidth: 80, alignItems: 'center', justifyContent: 'center' },
  botaoFecharTexto: { color: '#52645B', fontSize: 11, fontWeight: '800' },
  pressionado: { opacity: 0.72 },
  desabilitado: { opacity: 0.55 },
  painelConexao: { backgroundColor: '#EAF1ED', borderRadius: 18, padding: 19, marginTop: 14 },
  conexaoTituloLinha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tituloConexao: { color: '#1D4034', fontSize: 14, fontWeight: '800' },
  descricaoConexao: { color: '#7C8D83', fontSize: 11, marginTop: 4 },
  wifiSimbolo: { color: '#65917A', fontSize: 28, fontWeight: '800' },
  linhaIp: { flexDirection: 'row', gap: 9, marginTop: 14 },
  linhaIpMobile: { flexDirection: 'column' },
  inputIp: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8E3DC', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, color: '#234337', fontSize: 13 },
  botaoSalvar: { backgroundColor: '#173D32', borderRadius: 10, paddingHorizontal: 17, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  botaoSalvarTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  mensagem: { color: '#74867B', fontSize: 10, marginTop: 10, lineHeight: 15 },
  mensagemSucesso: { color: '#26734F' },
  mensagemErro: { color: '#B34F45' },
  rodape: { color: '#A0ADA5', fontSize: 8, fontWeight: '700', letterSpacing: 1, textAlign: 'center', marginTop: 20, marginBottom: 8 },
});
