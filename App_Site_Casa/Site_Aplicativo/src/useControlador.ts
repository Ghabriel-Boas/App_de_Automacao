import { useCallback, useEffect, useRef, useState } from 'react';
import { TOTAL_RELES } from './organizacao';

type Estado = {
  relays: number[];
  ip?: string;
  wifi?: boolean;
  servo?: { open: boolean };
  dht?: { valid: boolean; temperature: number | null; humidity: number | null; heatIndex: number | null };
};

type Comando = number | 'servo' | 'ligarTodos' | 'desligarTodos';

const comandosEmCurso = new Set<string>();
const semCanaisDesabilitados = new Set<number>();

async function chamarESP32(endereco: string, caminho: string) {
  const controlador = new AbortController();
  const prazo = setTimeout(() => controlador.abort(), 4500);
  try {
    const resposta = await fetch(`${endereco}${caminho}`, { cache: 'no-store', signal: controlador.signal });
    if (!resposta.ok) throw new Error(`O ESP32 respondeu com erro HTTP ${resposta.status}.`);
    const dados = await resposta.json();
    if (dados.status !== 'success') throw new Error(dados.message || 'O ESP32 não confirmou a solicitação.');
    return dados;
  } finally {
    clearTimeout(prazo);
  }
}

export function useControlador(endereco: string, desabilitados: ReadonlySet<number> = semCanaisDesabilitados) {
  const canaisControlaveis = Array.from({ length: TOTAL_RELES }, (_, canal) => canal).filter((canal) => !desabilitados.has(canal));
  const [estado, setEstado] = useState<Estado | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [comando, setComando] = useState<Comando | null>(null);
  const [erro, setErro] = useState('');
  const [erroComando, setErroComando] = useState('');
  const [ultimaResposta, setUltimaResposta] = useState<number | null>(null);
  const lendo = useRef(false);
  const ativo = useRef(false);

  const atualizar = useCallback(async () => {
    if (!endereco || lendo.current || comandosEmCurso.has(endereco)) return;
    lendo.current = true;
    setAtualizando(true);
    try {
      const dados: Estado = await chamarESP32(endereco, '/status');
      if (!Array.isArray(dados.relays) || dados.relays.length !== TOTAL_RELES ||
          !dados.relays.every((item) => item === 0 || item === 1)) {
        throw new Error('Resposta inesperada. Confira o firmware instalado no ESP32.');
      }
      if (ativo.current) {
        setEstado(dados);
        setUltimaResposta(Date.now());
        setErro('');
      }
    } catch (falha) {
      if (ativo.current) {
        setEstado(null);
        const detalhe = falha instanceof Error ? falha.message : '';
        setErro(detalhe.startsWith('O ESP32') || detalhe.startsWith('Resposta inesperada')
          ? detalhe : 'Sem resposta do ESP32. Confira o endereço e a rede Wi-Fi.');
      }
    } finally {
      lendo.current = false;
      if (ativo.current) setAtualizando(false);
    }
  }, [endereco]);

  useEffect(() => {
    ativo.current = true;
    void atualizar();
    const timer = endereco ? setInterval(() => void atualizar(), 5000) : undefined;
    return () => {
      ativo.current = false;
      clearInterval(timer);
    };
  }, [atualizar, endereco]);

  async function enviar(
    alvo: Comando,
    executar: () => Promise<unknown>,
    aplicar: (atual: Estado) => Estado,
    descreverFalha = () => 'Não foi possível confirmar o comando.',
  ) {
    if (!estado || lendo.current || comandosEmCurso.has(endereco)) return;
    comandosEmCurso.add(endereco);
    setComando(alvo);
    setErroComando('');
    try {
      await executar();
      if (ativo.current) setEstado((atual) => atual && aplicar(atual));
    } catch {
      if (ativo.current) {
        setEstado(null);
        setErroComando(descreverFalha());
      }
    } finally {
      comandosEmCurso.delete(endereco);
      if (ativo.current) setComando(null);
    }
  }

  function definirRele(canal: number, valor: 0 | 1) {
    return chamarESP32(endereco, `/setRelay?id=${canal}&state=${valor}`);
  }

  function alternarRele(canal: number) {
    if (desabilitados.has(canal)) return;
    const valor = estado?.relays[canal] === 1 ? 0 : 1;
    return enviar(canal, () => definirRele(canal, valor), (atual) => ({
      ...atual,
      relays: atual.relays.map((item, indice) => indice === canal ? valor : item),
    }));
  }

  function definirTodos(ligar: boolean) {
    if (!canaisControlaveis.length) return;
    const valor = ligar ? 1 : 0;
    let confirmados = 0;
    return enviar(
      ligar ? 'ligarTodos' : 'desligarTodos',
      async () => {
        for (const canal of canaisControlaveis) {
          await definirRele(canal, valor);
          confirmados += 1;
        }
      },
      (atual) => ({ ...atual, relays: atual.relays.map((item, canal) => desabilitados.has(canal) ? item : valor) }),
      () => `Comando em grupo interrompido. ${confirmados} de ${canaisControlaveis.length} canais confirmados.`,
    );
  }

  function definirServo(abrir: boolean) {
    return enviar('servo', () => chamarESP32(endereco, `/setServo?position=${abrir ? 'open' : 'close'}`), (atual) => ({
      ...atual,
      servo: { open: abrir },
    }));
  }

  return { estado, canaisControlaveis, atualizar, atualizando, comando, erro: erroComando || erro, ultimaResposta, alternarRele, definirTodos, definirServo };
}
