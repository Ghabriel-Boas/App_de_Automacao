import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Aparencia from './Aparencia';
import CartaoESP32 from './CartaoESP32';
import { Acao, Campo, useTema } from './interface';
import { criarRele, normalizarEndereco, TOTAL_RELES } from './organizacao';
import type { Preferencias } from './organizacao';

export default function Configuracoes({ preferencias, salvar }: {
  preferencias: Preferencias; salvar: (valor: Preferencias) => void;
}) {
  const { css, cores } = useTema();
  const { casa } = preferencias;
  const [nome, setNome] = useState(casa.nome);
  const [endereco, setEndereco] = useState(casa.endereco);
  const [tentativa, setTentativa] = useState(0);
  const [feedback, setFeedback] = useState<{ texto: string; erro?: boolean } | null>(null);

  function salvarCasa() {
    try {
      const nomeLimpo = nome.trim();
      if (!nomeLimpo) throw new Error('Dê um nome à casa.');
      const url = endereco.trim() ? normalizarEndereco(endereco) : '';
      if (!url && casa.reles.length) throw new Error('Informe o endereço do ESP32 para os canais atribuídos.');
      const reles = url && !casa.endereco && !casa.reles.length
        ? Array.from({ length: TOTAL_RELES }, (_, canal) => criarRele(canal))
        : casa.reles;
      salvar({ ...preferencias, casa: { nome: nomeLimpo, endereco: url, reles } });
      setNome(nomeLimpo);
      setEndereco(url);
      setTentativa((anterior) => anterior + 1);
      setFeedback({ texto: 'Configuração salva.' });
    } catch (falha) {
      setFeedback({ texto: falha instanceof Error ? falha.message : 'Endereço inválido.', erro: true });
    }
  }

  return (
    <>
      <Text accessibilityRole="header" style={css.titulo}>Configurações</Text>
      <Aparencia preferencias={preferencias} salvar={salvar} />
      <View style={css.bloco}>
        <Text accessibilityRole="header" style={css.secao}>Conexão com o ESP32</Text>
        <CartaoESP32 key={tentativa} endereco={casa.endereco} />
        <View style={css.grade}>
          <View style={{ flexGrow: 1, flexBasis: 190 }}><Campo rotulo="Nome da casa" value={nome} onChangeText={setNome} maxLength={40} /></View>
          <View style={{ flexGrow: 1, flexBasis: 230 }}>
            <Campo rotulo="Endereço do ESP32" value={endereco} onChangeText={setEndereco} maxLength={200}
              placeholder="http://192.168.1.100" keyboardType="url" autoCapitalize="none" autoCorrect={false} />
          </View>
        </View>
        <Text style={css.suave}>Use o endereço exibido no Monitor Serial do ESP32.</Text>
        <View style={css.linha}>
          <Acao texto={endereco.trim() ? 'Salvar e conectar' : 'Salvar configuração'} ativo onPress={salvarCasa} />
        </View>
        {feedback && <Text accessibilityLiveRegion="polite" style={feedback.erro ? css.erro : [css.suave, { color: cores.ok }]}>{feedback.texto}</Text>}
      </View>
    </>
  );
}
