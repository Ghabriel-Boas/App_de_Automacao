import React, { useState } from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { styles } from './styles';

// 1. Aqui nós avisamos ao TypeScript os tipos das propriedades!
interface BotaoReleProps {
  id: number;
  nome: string;
}

// Aplica a interface aqui: ({ id, nome }: BotaoReleProps)
export default function BotaoRele({ id, nome }: BotaoReleProps) {
  // Avisa que o estado será sempre um boolean (true/false)
  const [ligado, setLigado] = useState<boolean>(false);

  const alternarRele = async () => {
    const novoEstado = !ligado;
    setLigado(novoEstado);

    // mudar o http para o mesmo do esp32
    try {
      await fetch(`http://192.168.1.100/toggle?rele=${id}`);
    } catch (error) {
      console.log(`Erro ao comunicar com o relé ${id}:`, error);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, ligado ? styles.on : styles.off]}
      onPress={alternarRele}
    >
      <Text style={styles.cardText}>{nome}</Text>
      <Text style={styles.statusText}>{ligado ? 'LIGADO' : 'DESLIGADO'}</Text>
    </TouchableOpacity>
  );
}