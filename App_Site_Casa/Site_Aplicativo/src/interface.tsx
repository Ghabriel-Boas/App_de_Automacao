import React, { createContext, useContext } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';

export const CORES = [
  { nome: 'Íris', valor: '#8253D9', matiz: 262 },
  { nome: 'Oceano', valor: '#3569E8', matiz: 218 },
  { nome: 'Floresta', valor: '#168665', matiz: 158 },
  { nome: 'Aurora', valor: '#BF3980', matiz: 326 },
  { nome: 'Âmbar', valor: '#B65113', matiz: 34 },
];

export function paletaTema(escuro: boolean, destaque: string) {
  const { matiz } = CORES.find((cor) => cor.valor === destaque) ?? CORES[0];
  const tom = (saturacao: number, luz: number) => `hsl(${matiz}, ${saturacao}%, ${luz}%)`;

  return {
    fundo: escuro ? tom(7, 9) : tom(10, 95),
    painel: escuro ? tom(26, 14) : tom(35, 99),
    campo: escuro ? tom(26, 19) : tom(40, 96),
    borda: escuro ? tom(25, 31) : tom(30, 83),
    texto: escuro ? tom(30, 96) : tom(33, 15),
    suave: escuro ? tom(24, 76) : tom(26, 38),
    realce: escuro ? tom(88, 80) : tom(77, 32),
    preenchimento: escuro ? tom(39, 23) : tom(76, 91),
    contorno: escuro ? tom(53, 43) : tom(61, 71),
    botao: tom(74, matiz === 34 || matiz === 158 ? 30 : 40),
    hero: tom(48, escuro ? 18 : 23),
    heroBorda: tom(46, 37),
    heroBrilho: tom(53, 29),
    heroTexto: '#FCFAFF',
    heroSuave: tom(40, 87),
    ok: escuro ? '#83E2BA' : '#116846',
    erro: escuro ? '#FF9C9C' : '#AD2734',
  };
}

export function criarTema(escuro: boolean, destaque: string) {
  const cores = paletaTema(escuro, destaque);

  const css = StyleSheet.create({
    plano: { flex: 1, backgroundColor: cores.fundo },
    topo: { backgroundColor: cores.painel, borderBottomWidth: 1, borderColor: cores.borda },
    topoInterno: { width: '100%', maxWidth: 1060, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
    marca: { flex: 1, minWidth: 0 },
    marcaSelo: { width: 36, height: 36, borderRadius: 12, backgroundColor: cores.preenchimento, alignItems: 'center', justifyContent: 'center' },
    marcaIcone: { color: cores.realce, fontSize: 19, fontWeight: '800' },
    pagina: { width: '100%', maxWidth: 1060, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 36, gap: 16 },
    linha: { flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap' },
    linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
    grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    bloco: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: cores.painel, borderWidth: 1, borderColor: cores.borda },
    grupo: { gap: 10, paddingTop: 4 },
    destaque: { gap: 16, padding: 22, borderRadius: 22, overflow: 'hidden', backgroundColor: cores.hero, borderWidth: 1, borderColor: cores.heroBorda },
    medida: { flexGrow: 1, flexBasis: 124, padding: 12, borderRadius: 12, backgroundColor: cores.campo, gap: 6 },
    divisor: { borderTopWidth: 1, borderColor: cores.borda, paddingTop: 12, gap: 10 },
    titulo: { color: cores.texto, fontSize: 27, fontWeight: '800', letterSpacing: -0.5 },
    secao: { color: cores.texto, fontSize: 17, fontWeight: '800' },
    texto: { color: cores.texto, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 13, lineHeight: 19 },
    erro: { color: cores.erro, fontSize: 13, lineHeight: 19 },
    rotulo: { color: cores.suave, fontSize: 12, fontWeight: '700' },
    botao: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.campo },
    botaoAtivo: { backgroundColor: cores.botao, borderColor: cores.botao },
    botaoTexto: { color: cores.texto, fontSize: 13, fontWeight: '700', textAlign: 'center' },
    botaoTextoAtivo: { color: '#FFFFFF' },
    campo: { borderWidth: 1, borderColor: cores.borda, borderRadius: 10, minHeight: 44, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: cores.campo, color: cores.texto, fontSize: 14 },
    modal: { flex: 1, backgroundColor: '#0009', flexDirection: 'row' },
    lateral: { width: '86%', maxWidth: 350, backgroundColor: cores.painel, padding: 16, gap: 16 },
    lateralConteudo: { gap: 8, paddingBottom: 16 },
    fundoMenu: { flex: 1 },
  });

  return { css, cores, destaque, escuro };
}

export const Tema = createContext(criarTema(true, '#8253D9'));
export const useTema = () => useContext(Tema);

export function Acao({ texto, rotulo, onPress, ativo, desabilitado }: {
  texto: string; rotulo?: string; onPress: () => void; ativo?: boolean; desabilitado?: boolean;
}) {
  const { css } = useTema();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo ?? texto}
      accessibilityState={{ disabled: desabilitado, selected: ativo }} disabled={desabilitado} onPress={onPress}
      style={({ pressed }) => [css.botao, ativo && css.botaoAtivo, (pressed || desabilitado) && { opacity: 0.55 }]}>
      <Text style={[css.botaoTexto, ativo && css.botaoTextoAtivo]}>{texto}</Text>
    </Pressable>
  );
}

export function Campo({ rotulo, ...props }: TextInputProps & { rotulo: string }) {
  const { css, cores } = useTema();
  return (
    <View style={{ gap: 5 }}>
      <Text style={css.rotulo}>{rotulo}</Text>
      <TextInput accessibilityLabel={rotulo} placeholderTextColor={cores.suave} style={css.campo} {...props} />
    </View>
  );
}
