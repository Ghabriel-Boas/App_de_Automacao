import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Campo, useTema } from './interface';
import { agruparReles, canaisLivres, criarRele } from './organizacao';
import type { Casa, Rele } from './organizacao';

type Props = {
  casa: Casa;
  atualizarReles: (reles: Rele[]) => void;
  abrirConfiguracoes: () => void;
  voltar: () => void;
};

const numero = (canal: number) => String(canal + 1).padStart(2, '0');

export default function Organizador({ casa, atualizarReles, abrirConfiguracoes, voltar }: Props) {
  const { css } = useTema();
  const [rascunho, editar] = useState<Rele | null>(null);
  const [adicionando, setAdicionando] = useState(false);
  const livres = canaisLivres(casa.reles);
  const grupos = agruparReles(casa.reles);

  function trocarOrdem(canal: number, outroCanal: number) {
    const reles = [...casa.reles];
    const origem = reles.findIndex((item) => item.canal === canal);
    const destino = reles.findIndex((item) => item.canal === outroCanal);
    [reles[origem], reles[destino]] = [reles[destino], reles[origem]];
    atualizarReles(reles);
  }

  function salvarEdicao() {
    if (!rascunho?.nome.trim()) return;
    const rele = { ...rascunho, nome: rascunho.nome.trim(), grupo: rascunho.grupo.trim() };
    atualizarReles(casa.reles.map((item) => item.canal === rele.canal ? rele : item));
    editar(null);
  }

  return (
    <>
      <View style={css.linha}><Acao texto="Voltar ao painel" onPress={voltar} /></View>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={css.titulo}>Organizar dispositivos</Text>
        <Text style={css.suave}>{casa.nome} · {casa.reles.length} canais atribuídos</Text>
      </View>

      <View style={css.bloco}>
        <View style={css.linhaTopo}>
          <Text style={css.secao}>Dispositivos</Text>
          {!!livres.length && <Acao texto={adicionando ? 'Fechar canais livres' : '+ Adicionar canal'} desabilitado={!casa.endereco || !!rascunho} onPress={() => setAdicionando(!adicionando)} />}
        </View>
        {!casa.endereco && (
          <>
            <Text style={css.suave}>Configure o endereço do ESP32 para atribuir canais a esta casa.</Text>
            <View style={css.linha}><Acao texto="Configurar ESP32" onPress={abrirConfiguracoes} /></View>
          </>
        )}
        {adicionando && !!casa.endereco && !!livres.length && (
          <View style={css.divisor}>
            <Text style={css.rotulo}>Canais disponíveis neste ESP32</Text>
            <View style={css.linha}>
              {livres.map((canal) => (
                <Acao key={canal} texto={`Canal ${numero(canal)}`} onPress={() => atualizarReles([...casa.reles, criarRele(canal)])} />
              ))}
            </View>
          </View>
        )}
        {!!casa.endereco && !casa.reles.length && <Text style={css.suave}>Adicione um canal livre para começar.</Text>}

        {grupos.map(([nome, reles]) => (
          <View key={nome} style={css.divisor}>
            <Text style={css.rotulo}>{nome || 'Sem grupo'}</Text>
            {reles.map((rele, indice) => (
              <View key={rele.canal} style={css.divisor}>
                <View style={css.linhaTopo}>
                  <View style={{ flex: 1, minWidth: 100 }}>
                    <Text style={css.texto}>{rele.nome}</Text>
                    <Text style={css.suave}>Canal {numero(rele.canal)}{rele.oculto ? ' · Oculto' : ''}{rele.desabilitado ? ' · Desabilitado' : ''}</Text>
                  </View>
                  <View style={css.linha}>
                    <Acao texto="↑" rotulo={`Subir canal ${numero(rele.canal)}`} desabilitado={indice === 0 || !!rascunho}
                      onPress={() => trocarOrdem(rele.canal, reles[indice - 1].canal)} />
                    <Acao texto="↓" rotulo={`Descer canal ${numero(rele.canal)}`} desabilitado={indice === reles.length - 1 || !!rascunho}
                      onPress={() => trocarOrdem(rele.canal, reles[indice + 1].canal)} />
                    <Acao texto="Editar" rotulo={`Editar canal ${numero(rele.canal)}`} desabilitado={!!rascunho}
                      onPress={() => editar(rele)} />
                  </View>
                </View>
                {rascunho?.canal === rele.canal && (
                  <View style={css.bloco}>
                    <Campo rotulo="Nome do dispositivo" value={rascunho.nome} maxLength={48} onChangeText={(nome) => editar({ ...rascunho, nome })} />
                    <Campo rotulo="Grupo, cômodo ou andar" placeholder="Ex.: 1º andar" value={rascunho.grupo} maxLength={36}
                      onChangeText={(grupo) => editar({ ...rascunho, grupo })} />
                    {grupos.some(([grupo]) => grupo && grupo !== rascunho.grupo) && (
                      <View style={css.linha}>
                        {grupos.filter(([grupo]) => grupo && grupo !== rascunho.grupo).map(([grupo]) => (
                          <Acao key={grupo} texto={grupo} onPress={() => editar({ ...rascunho, grupo })} />
                        ))}
                      </View>
                    )}
                    <View style={css.linha}>
                      <Acao texto={rascunho.desabilitado ? 'Habilitar dispositivo' : 'Desabilitar dispositivo'}
                        onPress={() => editar({ ...rascunho, desabilitado: !rascunho.desabilitado })} />
                      <Acao texto={rascunho.oculto ? 'Mostrar no painel' : 'Ocultar do painel'}
                        onPress={() => editar({ ...rascunho, oculto: !rascunho.oculto })} />
                      <Acao texto="Cancelar" onPress={() => editar(null)} />
                      <Acao texto="Salvar dispositivo" ativo desabilitado={!rascunho.nome.trim()} onPress={salvarEdicao} />
                    </View>
                    {rascunho.desabilitado && <Text style={css.suave}>Ao salvar, os comandos deste dispositivo serão bloqueados.</Text>}
                    <Text style={css.suave}>{rascunho.oculto ? 'Este dispositivo ficará oculto no painel.' : 'Este dispositivo aparecerá no painel.'}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
    </>
  );
}
