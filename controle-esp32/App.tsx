import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import BotaoRele from './BotaoRele';
import { styles } from './styles';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Painel de Automação</Text>
      
      <ScrollView contentContainerStyle={styles.grid}>
        
        <BotaoRele id={0} nome="1" />
        <BotaoRele id={1} nome="2" />
        <BotaoRele id={2} nome="3" />
        <BotaoRele id={3} nome="4" />
        <BotaoRele id={4} nome="5" />
        <BotaoRele id={5} nome="6" />
        <BotaoRele id={6} nome="7" />
        <BotaoRele id={7} nome="8" />
        <BotaoRele id={8} nome="9" />
        <BotaoRele id={9} nome="10" />
        <BotaoRele id={10} nome="11" />
        <BotaoRele id={11} nome="12" />
        <BotaoRele id={12} nome="13" />
        <BotaoRele id={13} nome="14" />
        <BotaoRele id={14} nome="15" />
        <BotaoRele id={15} nome="16" />
        
      </ScrollView>
    </View>
  );
}