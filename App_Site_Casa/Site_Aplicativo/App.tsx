import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Configuracoes from './src/Configuracoes';
import { Acao, criarTema, Tema } from './src/interface';
import Organizador from './src/Organizador';
import Painel from './src/Painel';
import { lerPreferencias, preferenciasIniciais } from './src/organizacao';
import type { Preferencias } from './src/organizacao';

const CHAVE = 'casa-inteligente:preferencias:v2';
const CHAVE_ANTERIOR = 'casa-inteligente:preferencias:v1';
const ABAS = ['Painel', 'Organizar dispositivos', 'Configurações'] as const;
type Aba = (typeof ABAS)[number];

export default function App() {
  return <SafeAreaProvider><Aplicativo /></SafeAreaProvider>;
}

function Aplicativo() {
  const { width } = useWindowDimensions();
  const [preferencias, setPreferencias] = useState(preferenciasIniciais);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState('');
  const [menu, setMenu] = useState(false);
  const [aba, setAba] = useState<Aba>('Painel');
  const fila = useRef(Promise.resolve());
  const { modoEscuro, corDestaque, casa } = preferencias;
  const tema = useMemo(() => criarTema(modoEscuro, corDestaque), [modoEscuro, corDestaque]);
  const { css } = tema;

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const salvo = await AsyncStorage.getItem(CHAVE) ?? await AsyncStorage.getItem(CHAVE_ANTERIOR);
        if (!salvo || !ativo) return;
        setPreferencias(lerPreferencias(salvo));
      } catch {
        if (ativo) setAviso('Não foi possível carregar a organização salva neste aparelho.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    void carregar();
    return () => { ativo = false; };
  }, []);

  function salvar(valor: Preferencias) {
    setPreferencias(valor);
    fila.current = fila.current.then(async () => {
      try {
        await AsyncStorage.setItem(CHAVE, JSON.stringify(valor));
        setAviso('');
      } catch {
        setAviso('A alteração está nesta sessão. O aparelho não conseguiu salvá-la.');
      }
    });
  }

  function navegar(destino: Aba) {
    setAba(destino);
    setMenu(false);
  }

  if (carregando) {
    return <SafeAreaView style={[css.plano, { justifyContent: 'center' }]}><ActivityIndicator accessibilityLabel="Carregando organização" color={corDestaque} /></SafeAreaView>;
  }

  return (
    <Tema.Provider value={tema}>
      <SafeAreaView style={css.plano}>
        <View style={css.topo}>
          <View style={css.topoInterno}>
            <Acao texto="☰" rotulo="Abrir menu lateral" onPress={() => setMenu(true)} />
            <View style={css.marcaSelo} accessible={false}><Text aria-hidden style={css.marcaIcone}>⌂</Text></View>
            <View style={css.marca}>
              <Text style={css.secao}>Casa Inteligente</Text>
              {aba !== 'Painel' && <Text numberOfLines={1} style={css.suave}>{casa.nome}</Text>}
            </View>
          </View>
        </View>
        <ScrollView key={aba} keyboardShouldPersistTaps="handled" contentContainerStyle={css.pagina}>
          {!!aviso && <Text accessibilityLiveRegion="polite" style={css.erro}>{aviso}</Text>}
          {aba === 'Painel' && <Painel key={casa.endereco} casa={casa} desktop={width >= 760}
            abrirOrganizacao={() => navegar('Organizar dispositivos')} abrirConfiguracoes={() => navegar('Configurações')} />}
          {aba === 'Organizar dispositivos' && <Organizador casa={casa} voltar={() => navegar('Painel')}
            atualizarReles={(reles) => salvar({ ...preferencias, casa: { ...casa, reles } })} abrirConfiguracoes={() => navegar('Configurações')} />}
          {aba === 'Configurações' && <Configuracoes preferencias={preferencias} salvar={salvar} />}
        </ScrollView>

        <Modal transparent visible={menu} animationType="fade" onRequestClose={() => setMenu(false)}>
          <View style={css.modal}>
            <SafeAreaView style={css.lateral} accessibilityViewIsModal>
              <View style={css.linhaTopo}>
                <Text accessibilityRole="header" style={css.secao}>Menu</Text>
                <Acao texto="✕" rotulo="Fechar menu lateral" onPress={() => setMenu(false)} />
              </View>
              <ScrollView contentContainerStyle={css.lateralConteudo}>
                {ABAS.map((item) => <Acao key={item} texto={item} ativo={aba === item} onPress={() => navegar(item)} />)}
              </ScrollView>
            </SafeAreaView>
            <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              onPress={() => setMenu(false)} style={css.fundoMenu} />
          </View>
        </Modal>
      </SafeAreaView>
    </Tema.Provider>
  );
}
