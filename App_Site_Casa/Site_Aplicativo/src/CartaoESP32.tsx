import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Acao, useTema } from './interface';
import { useControlador } from './useControlador';

export default function CartaoESP32({ endereco }: { endereco: string }) {
  const { css, cores } = useTema();
  const { estado, atualizando, atualizar, erro, ultimaResposta } = useControlador(endereco);
  const status = !endereco ? 'Sem endereço cadastrado'
    : atualizando ? 'Verificando conexão…'
    : estado ? 'Conectado'
    : erro ? 'Sem resposta'
    : 'Aguardando conexão';
  const detalhes = estado ? [
    { rotulo: 'IP informado pela placa', valor: typeof estado.ip === 'string' && estado.ip ? estado.ip : 'Indisponível' },
    { rotulo: 'Wi-Fi da placa', valor: estado.wifi === true ? 'Conectado' : estado.wifi === false ? 'Desconectado' : 'Indisponível' },
    { rotulo: 'Canais detectados', valor: String(estado.relays.length) },
  ] : [];

  return (
    <View style={[css.medida, estilos.cartao]}>
      <View style={css.linha}>
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={estilos.placa}>
          <View style={estilos.antena} />
          <View style={estilos.pinos} />
          <View style={[estilos.pinos, estilos.pinosDireita]} />
          <View style={estilos.chip}><Text style={estilos.chipTexto}>ESP32</Text></View>
          <View style={[estilos.led, { backgroundColor: estado ? '#74F0B5' : '#8899A7' }]} />
          <View style={estilos.usb} />
        </View>
        <View style={estilos.resumo}>
          <Text style={css.secao}>Controlador ESP32</Text>
          <Text accessibilityLiveRegion="polite"
            style={[css.rotulo, { color: atualizando ? cores.suave : estado ? cores.ok : erro ? cores.erro : cores.suave }]}>{status}</Text>
          {!!endereco && <Text style={css.suave}>Endereço salvo: {endereco}</Text>}
        </View>
      </View>
      {!!detalhes.length && (
        <View style={css.grade}>
          {detalhes.map(({ rotulo, valor }) => (
            <View key={rotulo} style={[css.medida, { backgroundColor: cores.painel }]}>
              <Text style={css.rotulo}>{rotulo}</Text>
              <Text style={css.texto}>{valor}</Text>
            </View>
          ))}
        </View>
      )}
      {!!erro && <Text style={css.erro}>{erro}</Text>}
      {!!endereco && (
        <View style={css.linha}>
          <Acao texto="Testar conexão" onPress={() => void atualizar()} desabilitado={atualizando} />
          {ultimaResposta !== null && (
            <Text style={css.suave}>Última resposta: {new Date(ultimaResposta).toLocaleTimeString('pt-BR')}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: { flexGrow: 0, flexBasis: 'auto', gap: 12 },
  resumo: { flex: 1, minWidth: 120, gap: 3 },
  placa: {
    width: 54, height: 68, borderRadius: 6, backgroundColor: '#163734',
    borderWidth: 1, borderColor: '#527772', alignItems: 'center', justifyContent: 'center',
  },
  antena: { position: 'absolute', top: 7, width: 22, height: 7, borderWidth: 1, borderColor: '#D6A553', borderRadius: 2 },
  pinos: { position: 'absolute', left: 4, top: 18, width: 3, height: 37, borderRadius: 1, backgroundColor: '#D6A553' },
  pinosDireita: { left: undefined, right: 4 },
  chip: { height: 25, width: 33, backgroundColor: '#BEC8CB', borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  chipTexto: { color: '#17272E', fontSize: 7, fontWeight: '800' },
  led: { position: 'absolute', right: 12, bottom: 11, width: 4, height: 4, borderRadius: 2 },
  usb: { position: 'absolute', bottom: 0, width: 16, height: 7, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: '#BEC8CB' },
});
