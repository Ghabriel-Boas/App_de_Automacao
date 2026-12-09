export const TOTAL_RELES = 16;
export const IP_PADRAO = 'http://192.168.1.100';

export type Rele = {
  canal: number;
  nome: string;
  grupo: string;
  oculto: boolean;
  desabilitado?: boolean;
};

export type Casa = {
  nome: string;
  endereco: string;
  reles: Rele[];
};

export type Preferencias = {
  casa: Casa;
  modoEscuro: boolean;
  corDestaque: string;
};

export function criarRele(canal: number): Rele {
  return { canal, nome: `Dispositivo ${canal + 1}`, grupo: '', oculto: false };
}

export const preferenciasIniciais: Preferencias = {
  casa: { nome: 'Minha casa', endereco: IP_PADRAO, reles: Array.from({ length: TOTAL_RELES }, (_, canal) => criarRele(canal)) },
  modoEscuro: true,
  corDestaque: '#8253D9',
};

type ReleSalvo = Omit<Rele, 'grupo'> & { grupo?: string; andar?: 1 | 2 };
type CasaSalva = Omit<Casa, 'reles'> & { reles: ReleSalvo[] };
type PreferenciasSalvas = Omit<Preferencias, 'casa'> & ({ casa: CasaSalva } | {
  casas: (CasaSalva & { id: string })[];
  casaAtiva: string;
});

function atualizarDispositivos(reles: ReleSalvo[]): Rele[] {
  return reles.map(({ andar, grupo, ...rele }) => ({
    ...rele,
    nome: rele.nome === `Relé ${rele.canal + 1}` ? criarRele(rele.canal).nome : rele.nome,
    grupo: grupo ?? (andar === 1 || andar === 2 ? `${andar}º andar` : ''),
  }));
}

export function lerPreferencias(salvo: string): Preferencias {
  const dados: PreferenciasSalvas = JSON.parse(salvo);
  if ('casa' in dados && Array.isArray(dados.casa?.reles)) {
    return { ...dados, casa: { ...dados.casa, reles: atualizarDispositivos(dados.casa.reles) } };
  }
  if (!('casas' in dados) || !Array.isArray(dados.casas) || !dados.casas.length) {
    throw new Error('Preferências inválidas');
  }

  const principal = dados.casas.find((casa) => casa.id === dados.casaAtiva) ?? dados.casas[0];
  const reles = new Map(principal.reles.map((rele) => [rele.canal, rele]));
  for (const casa of dados.casas) {
    if (casa.endereco !== principal.endereco) continue;
    for (const rele of casa.reles) {
      if (!reles.has(rele.canal)) reles.set(rele.canal, rele);
    }
  }

  return {
    casa: { nome: principal.nome, endereco: principal.endereco, reles: atualizarDispositivos([...reles.values()]) },
    modoEscuro: dados.modoEscuro,
    corDestaque: dados.corDestaque,
  };
}

export function canaisLivres(reles: Rele[]) {
  const usados = new Set(reles.map((rele) => rele.canal));
  return Array.from({ length: TOTAL_RELES }, (_, canal) => canal).filter((canal) => !usados.has(canal));
}

export function normalizarEndereco(valor: string) {
  let url: URL;
  try {
    url = new URL(valor.trim());
  } catch {
    throw new Error('Informe o endereço do ESP32, como http://192.168.1.100.');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' ||
      url.search || url.hash || url.username || url.password) {
    throw new Error('Informe o endereço do ESP32, como http://192.168.1.100.');
  }
  return url.origin;
}

export function agruparReles(reles: Rele[]) {
  const grupos = new Map<string, Rele[]>();
  for (const rele of reles) {
    const grupo = grupos.get(rele.grupo) ?? [];
    grupo.push(rele);
    grupos.set(rele.grupo, grupo);
  }
  return [...grupos.entries()];
}
