import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTema } from './src/interface';

interface BotaoReleProps {
  id: number;
  nome: string;
  ligado: boolean;
  carregando: boolean;
  disponivel: boolean;
  bloqueado: boolean;
  desabilitado: boolean;
  onPress: () => void;
  desktop: boolean;
}

export default function BotaoRele({ id, nome, ligado, carregando, disponivel, bloqueado, desabilitado, onPress, desktop }: BotaoReleProps) {
  const { css, cores } = useTema();
  const ativo = disponivel && ligado;
  const indicador = ativo ? cores.realce : cores.suave;

  const estado = !disponivel ? 'Sem leitura' : ligado ? 'Ligado' : 'Desligado';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nome}, ${!disponivel ? 'estado desconhecido' : estado.toLowerCase()}${desabilitado ? ', desabilitado' : ''}`}
      accessibilityState={{ selected: ativo, disabled: bloqueado, busy: carregando }}
      disabled={bloqueado}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.cartao, desktop && estilos.desktop,
        { backgroundColor: ativo ? cores.preenchimento : cores.campo, borderColor: ativo ? cores.contorno : cores.borda },
        pressed && estilos.pressionado,
        desabilitado && { opacity: 0.78 },
      ]}
    >
      <View style={css.linhaTopo}>
        <Text style={css.rotulo}>Canal {String(id + 1).padStart(2, '0')}</Text>
        <View style={[estilos.selo, { backgroundColor: ativo ? cores.botao : cores.painel, borderColor: ativo ? cores.botao : cores.borda }]} aria-hidden>
          {carregando ? <ActivityIndicator size="small" color={ativo ? '#FFFFFF' : cores.realce} />
            : <Text style={[estilos.icone, { color: ativo ? '#FFFFFF' : cores.suave }]}>⏻</Text>}
        </View>
      </View>
      <Text style={[css.texto, estilos.nome]}>{nome}</Text>
      <Text style={[css.rotulo, { color: indicador }]}>
        {carregando ? 'Enviando…' : disponivel ? `${ligado ? '●' : '○'} ${estado}` : estado}
        {desabilitado ? ' · Desabilitado' : ''}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cartao: { flexBasis: 116, flexGrow: 1, minHeight: 115, borderRadius: 15, padding: 13, gap: 8, borderWidth: 1 },
  desktop: { flexBasis: '22%', maxWidth: '32%' },
  pressionado: { opacity: 0.78 },
  nome: { fontWeight: '800' },
  selo: { width: 30, height: 30, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  icone: { fontSize: 15, fontWeight: '700' },
});
