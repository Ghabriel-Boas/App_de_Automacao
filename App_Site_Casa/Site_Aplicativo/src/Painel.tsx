import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BotaoRele from '../BotaoRele';
import { Acao, useTema } from './interface';
import { agruparReles, TOTAL_RELES } from './organizacao';
import type { Casa } from './organizacao';
import { useControlador } from './useControlador';

export default function Painel({ casa, desktop, abrirOrganizacao, abrirConfiguracoes }: {
  casa: Casa; desktop: boolean; abrirOrganizacao: () => void; abrirConfiguracoes: () => void;
}) {
  const { css, cores } = useTema();
  const [mostrarAcoes, setMostrarAcoes] = useState(false);
  const desabilitados = new Set(casa.reles.filter((rele) => rele.desabilitado).map((rele) => rele.canal));
  const { estado, canaisControlaveis, atualizar, atualizando, comando, erro, alternarRele, definirTodos, definirServo } =
    useControlador(casa.endereco, desabilitados);
  const visiveis = casa.reles.filter((rele) => !rele.oculto);
  const ligados = visiveis.filter((rele) => estado?.relays[rele.canal] === 1).length;
  const ligadosControlaveis = estado ? canaisControlaveis.filter((canal) => estado.relays[canal] === 1).length : undefined;
  const totalControlavel = canaisControlaveis.length;
  const dht = estado?.dht;
  const portaAberta = estado?.servo?.open;
  const grupos = agruparReles(visiveis);
  const bloqueado = !estado || atualizando || comando !== null;

  return (
    <>
      <View style={css.destaque}>
        <View style={[estilos.anel, { borderColor: cores.heroBrilho }]} aria-hidden />
        <View style={css.linhaTopo}>
          <Text accessibilityRole="header" style={[css.titulo, { color: cores.heroTexto }]}>{casa.nome}</Text>
          <Text accessibilityLiveRegion="polite" style={[estilos.conexao, { color: cores.heroTexto, borderColor: cores.heroBorda, backgroundColor: cores.hero }]}>
            {estado ? '● ESP32 conectado' : !casa.endereco ? 'ESP32 sem endereço' : atualizando ? 'Conectando ao ESP32…' : '○ ESP32 desconectado'}
          </Text>
        </View>
        <View style={estilos.resumo}>
          <Text style={[estilos.contagem, { color: cores.heroTexto }]}>
            {estado ? ligados : '—'}<Text style={[estilos.total, { color: cores.heroSuave }]}> / {visiveis.length}</Text>
          </Text>
          <Text style={[css.rotulo, { color: cores.heroSuave }]}>Dispositivos visíveis ligados</Text>
          {estado && !!visiveis.length && (
            <View style={[estilos.barra, { backgroundColor: cores.heroBorda }]} aria-hidden>
              <View style={{ width: `${ligados / visiveis.length * 100}%`, height: 4, backgroundColor: cores.heroSuave }} />
            </View>
          )}
        </View>
        {!!erro && <Text accessibilityLiveRegion="polite" style={[css.suave, { color: cores.heroSuave }]}>{erro}</Text>}
        {!casa.endereco && <View style={css.linha}><Acao texto="Configurar ESP32" onPress={abrirConfiguracoes} /></View>}
      </View>

      <View style={css.bloco}>
        <View style={css.linhaTopo}>
          <Text accessibilityRole="header" style={css.secao}>Dispositivos</Text>
          <View style={css.linha}>
            <Acao texto={atualizando ? 'Atualizando…' : '↻ Atualizar'} rotulo="Atualizar estados" onPress={() => void atualizar()}
              desabilitado={!casa.endereco || atualizando || comando !== null} />
            <Acao texto="Organizar" onPress={abrirOrganizacao} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ações em grupo"
              aria-expanded={mostrarAcoes}
              onPress={() => setMostrarAcoes((visivel) => !visivel)}
              style={({ pressed }) => [
                estilos.mais,
                { backgroundColor: mostrarAcoes || pressed ? cores.preenchimento : 'transparent' },
              ]}
            >
              <Text aria-hidden style={[estilos.maisIcone, { color: mostrarAcoes ? cores.realce : cores.suave }]}>⋯</Text>
            </Pressable>
          </View>
        </View>
        {mostrarAcoes && (
          <View style={[estilos.acoesGrupo, { backgroundColor: cores.campo, borderColor: cores.borda }]}>
            <View style={css.linhaTopo}>
              <View style={{ gap: 4 }}>
                <Text style={css.secao}>Ações em grupo</Text>
                <Text style={css.suave}>{totalControlavel === TOTAL_RELES
                    ? `Todos os ${TOTAL_RELES} canais do ESP32, inclusive os ocultos.`
                    : `Controla ${totalControlavel} de ${TOTAL_RELES} canais. Os desabilitados ficam de fora.`}</Text>
              </View>
              <View style={css.linha}>
                <Acao texto="Ligar todos" ativo desabilitado={bloqueado || !totalControlavel || ligadosControlaveis === totalControlavel} onPress={() => void definirTodos(true)} />
                <Acao texto="Desligar todos" desabilitado={bloqueado || !ligadosControlaveis} onPress={() => void definirTodos(false)} />
              </View>
            </View>
            <Text accessibilityLiveRegion="polite" style={css.rotulo}>
              {comando === 'ligarTodos' ? 'Ligando os dispositivos…'
                : comando === 'desligarTodos' ? 'Desligando os dispositivos…'
                : ligadosControlaveis === undefined ? 'Aguardando leitura da placa'
                : `${ligadosControlaveis} de ${totalControlavel} canais ligados`}
            </Text>
          </View>
        )}
        {!visiveis.length && <Text style={css.suave}>Nenhum dispositivo visível nesta casa. Abra Organizar para adicionar canais ou mostrar os ocultos.</Text>}
        {grupos.map(([nome, reles]) => (
          <View key={nome} style={css.grupo}>
            {(nome || grupos.length > 1) ? <Text style={[css.rotulo, { color: cores.realce }]}>{nome || 'Sem grupo'}</Text> : null}
            <View style={css.grade}>
              {reles.map((rele) => (
                <BotaoRele key={rele.canal} id={rele.canal} nome={rele.nome}
                  ligado={estado?.relays[rele.canal] === 1} carregando={comando === rele.canal}
                  disponivel={!!estado} desabilitado={!!rele.desabilitado} bloqueado={bloqueado || !!rele.desabilitado} onPress={() => void alternarRele(rele.canal)}
                  desktop={desktop} />
              ))}
            </View>
          </View>
        ))}
      </View>

      <View style={css.bloco}>
        <View style={css.linhaTopo}>
          <Text accessibilityRole="header" style={css.secao}>Clima</Text>
          <Text style={css.suave}>{!estado ? 'ESP32 desconectado' : dht?.valid ? 'DHT11 ativo' : 'Sensor sem leitura'}</Text>
        </View>
        <View style={css.grade}>
          {([
            ['Temperatura', dht?.temperature, '°C'],
            ['Umidade', dht?.humidity, '%'],
            ['Sensação térmica', dht?.heatIndex, '°C'],
          ] as const).map(([nome, valor, unidade]) => (
            <View key={nome} style={css.medida}>
              <Text style={css.rotulo}>{nome}</Text>
              <Text style={css.secao}>{dht?.valid && typeof valor === 'number' ? `${valor.toFixed(1)} ${unidade}` : '—'}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[css.bloco, css.linhaTopo]}>
        <View>
          <Text accessibilityRole="header" style={css.secao}>Porta / servo</Text>
          <Text style={css.suave}>{portaAberta === undefined ? 'Aguardando leitura' : portaAberta ? 'Aberta' : 'Fechada'}</Text>
        </View>
        <View style={css.linha}>
          <Acao texto={comando === 'servo' ? 'Enviando…' : 'Abrir porta'} ativo desabilitado={bloqueado} onPress={() => void definirServo(true)} />
          <Acao texto="Fechar porta" desabilitado={bloqueado} onPress={() => void definirServo(false)} />
        </View>
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  mais: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  maisIcone: { fontSize: 22, fontWeight: '700', lineHeight: 24 },
  acoesGrupo: { padding: 12, gap: 8, borderRadius: 12, borderWidth: 1 },
  anel: { position: 'absolute', width: 280, height: 280, borderRadius: 140, borderWidth: 28, top: -104, right: -95, opacity: 0.55 },
  conexao: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, fontSize: 12, fontWeight: '700' },
  resumo: { alignSelf: 'flex-start', gap: 4, minWidth: 160 },
  contagem: { fontSize: 34, fontWeight: '800' },
  total: { fontSize: 20, fontWeight: '600' },
  barra: { marginTop: 4, borderRadius: 4, overflow: 'hidden', height: 4 },
});
