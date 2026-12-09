import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CORES, paletaTema, useTema } from './interface';
import type { Preferencias } from './organizacao';

export default function Aparencia({ preferencias, salvar }: {
  preferencias: Preferencias; salvar: (valor: Preferencias) => void;
}) {
  const { css, cores } = useTema();
  const { corDestaque, modoEscuro } = preferencias;

  return (
    <View style={css.bloco}>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={css.secao}>Aparência</Text>
        <Text style={css.suave}>Escolha o modo e a paleta do painel.</Text>
      </View>

      <View style={css.grade}>
        {[{ escuro: false, nome: 'Claro' }, { escuro: true, nome: 'Escuro' }].map(({ escuro, nome }) => {
          const selecionado = modoEscuro === escuro;
          const amostra = paletaTema(escuro, corDestaque);
          return (
            <Pressable key={nome} accessibilityRole="radio" aria-checked={selecionado}
              onPress={() => salvar({ ...preferencias, modoEscuro: escuro })}
              style={[estilos.modo, { backgroundColor: cores.campo, borderColor: selecionado ? cores.realce : cores.borda }]}>
              <View style={[estilos.amostra, { backgroundColor: amostra.fundo, borderColor: amostra.borda }]} aria-hidden>
                <View style={[estilos.amostraTopo, { backgroundColor: amostra.hero }]} />
                <View style={estilos.amostraLinha}>
                  <View style={[estilos.amostraCartao, { backgroundColor: amostra.preenchimento, borderColor: amostra.contorno }]} />
                  <View style={[estilos.amostraCartao, { backgroundColor: amostra.painel, borderColor: amostra.borda }]} />
                </View>
              </View>
              <View style={css.linhaTopo}>
                <Text style={css.texto}>{nome}</Text>
                {selecionado && <Text style={[css.rotulo, { color: cores.realce }]} aria-hidden>✓</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={css.divisor}>
        <Text style={css.rotulo}>Paleta de cores</Text>
        <View style={css.linha}>
          {CORES.map((cor) => {
            const selecionado = corDestaque === cor.valor;
            const amostra = paletaTema(modoEscuro, cor.valor);
            return (
              <Pressable key={cor.valor} accessibilityRole="radio" aria-checked={selecionado}
                onPress={() => salvar({ ...preferencias, corDestaque: cor.valor })}
                style={[estilos.paleta, {
                  backgroundColor: selecionado ? cores.preenchimento : cores.campo,
                  borderColor: selecionado ? cores.realce : cores.borda,
                }]}>
                <View style={[estilos.ponto, { backgroundColor: amostra.realce }]} aria-hidden />
                <Text style={css.texto}>{cor.nome}</Text>
                {selecionado && <Text style={[css.rotulo, { color: cores.realce }]} aria-hidden>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  modo: { flexGrow: 1, flexBasis: 135, padding: 10, gap: 8, borderRadius: 14, borderWidth: 1 },
  amostra: { gap: 6, padding: 7, borderRadius: 8, borderWidth: 1 },
  amostraTopo: { height: 16, borderRadius: 4 },
  amostraLinha: { flexDirection: 'row', gap: 5 },
  amostraCartao: { flex: 1, height: 15, borderRadius: 4, borderWidth: 1 },
  paleta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 20, paddingHorizontal: 12, minHeight: 44, borderWidth: 1 },
  ponto: { width: 12, height: 12, borderRadius: 6 },
});
