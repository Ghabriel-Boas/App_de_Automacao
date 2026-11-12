import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

interface BotaoReleProps {
  id: number;
  nome: string;
  ligado: boolean;
  carregando: boolean;
  onPress: () => void;
  desktop: boolean;
}

export default function BotaoRele({ id, nome, ligado, carregando, onPress, desktop }: BotaoReleProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nome}, ${ligado ? 'ligado' : 'desligado'}`}
      accessibilityState={{ selected: ligado, disabled: carregando }}
      disabled={carregando}
      onPress={onPress}
      style={({ pressed }) => [styles.cartao, desktop ? styles.desktop : styles.mobile, ligado ? styles.ligado : styles.desligado, pressed && styles.pressionado, carregando && styles.carregando]}
    >
      <Text style={[styles.numero, ligado && styles.numeroLigado]}>CANAL {String(id + 1).padStart(2, '0')}</Text>
      <Text style={[styles.nome, ligado && styles.nomeLigado]}>{nome}</Text>
      <Text style={[styles.estado, ligado && styles.estadoLigado]}>
        {carregando ? 'ENVIANDO…' : ligado ? '●  LIGADO' : '○  DESLIGADO'}
      </Text>
      {carregando && <ActivityIndicator size="small" color={ligado ? '#FFFFFF' : '#32634F'} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: { minHeight: 105, borderRadius: 14, padding: 13, justifyContent: 'space-between', borderWidth: 1, flexGrow: 0 },
  mobile: { width: '48%' },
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
