import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

interface BotaoReleProps {
  id: number;
  nome: string;
  ligado: boolean;
  carregando: boolean;
  disponivel: boolean;
  onPress: () => void;
  desktop: boolean;
  destaque: string;
  escuro: boolean;
}

export default function BotaoRele({ id, nome, ligado, carregando, disponivel, onPress, desktop, destaque, escuro }: BotaoReleProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nome}, ${!disponivel ? 'estado desconhecido' : ligado ? 'ligado' : 'desligado'}`}
      accessibilityState={{ selected: ligado, disabled: carregando || !disponivel }}
      disabled={carregando || !disponivel}
      onPress={onPress}
      style={({ pressed }) => [styles.cartao, desktop ? styles.desktop : styles.mobile, ligado ? { backgroundColor: destaque, borderColor: destaque } : { backgroundColor: escuro ? '#1C2B3E' : '#F7F9FC', borderColor: escuro ? '#2B3A50' : '#E3E8F0' }, pressed && styles.pressionado, carregando && styles.carregando]}
    >
      <Text style={[styles.numero, escuro && !ligado && { color: '#A3B2C6' }, ligado && styles.numeroLigado]}>CANAL {String(id + 1).padStart(2, '0')}</Text>
      <Text style={[styles.nome, escuro && !ligado && { color: '#EFF5FC' }, ligado && styles.nomeLigado]}>{nome}</Text>
      <Text style={[styles.estado, escuro && !ligado && { color: '#A3B2C6' }, ligado && styles.estadoLigado]}>
        {!disponivel ? '—  SEM LEITURA' : carregando ? 'ENVIANDO…' : ligado ? '●  LIGADO' : '○  DESLIGADO'}
      </Text>
      {carregando && <ActivityIndicator size="small" color={ligado ? '#FFFFFF' : '#32634F'} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: { minHeight: 105, borderRadius: 14, padding: 13, justifyContent: 'space-between', borderWidth: 1, flexGrow: 0 },
  mobile: { width: '47%' },
  desktop: { width: '23%' },
  ligado: { backgroundColor: '#1D5944', borderColor: '#1D5944' },
  desligado: { backgroundColor: '#F7F9F7', borderColor: '#E2EAE4' },
  pressionado: { opacity: 0.75, transform: [{ scale: 0.99 }] },
  carregando: { opacity: 0.7 },
  numero: { color: '#8A9A90', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  numeroLigado: { color: '#B7D8C8' },
  nome: { color: '#29483A', fontSize: 14, fontWeight: '800', marginTop: 12 },
  nomeLigado: { color: '#FFFFFF' },
  estado: { color: '#87968D', fontSize: 9, fontWeight: '900', letterSpacing: 0.5, marginTop: 10 },
  estadoLigado: { color: '#C4E9D7' },
});
