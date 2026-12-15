// Configuração: modelos vazios, exemplo fictício, validação e gravação local.
import { CAMPOS, definicao } from './campos.js';

export const VERSAO = 1;
const CHAVE = 'aerosim154.v1';
const GRUPO = { aeronaves: 'aeronave', pistas: 'pista', taxis: 'taxi', patios: 'patio' };
const PREFIXO = { aeronaves: 'v', pistas: 'p', taxis: 't', patios: 'y' };

const vazio = (tipo) => Object.fromEntries(CAMPOS[tipo].flatMap(([, cs]) => cs.map((c) => [c.campo, c.tipo === 'multi' || c.tipo === 'aeronaves' ? [] : c.tipo === 'texto' ? '' : null])));
export const novo = (grupo, id, dados = {}) => ({ ...vazio(GRUPO[grupo]), id, ...dados });
export const novoId = (cfg, grupo, outros = []) => {
  const ids = [cfg, ...outros].flatMap((c) => c[grupo].map((x) => Number(x.id.slice(1)) || 0));
  return PREFIXO[grupo] + (Math.max(0, ...ids) + 1);
};

/** Aeronaves fictícias: servem só para demonstração, não descrevem modelos reais. */
export const FICTICIAS = {
  '3C': { modelo: 'Exemplo 3C (fictícia)', comprimentoBasicoM: 1500, envergaduraM: 30, omgwsM: 7, baseRodasM: 14, comprimentoM: 32, alturaM: 10, motores: 2, olhoRodaM: 5.5, pesoRampaKg: 45000 },
  '4C': { modelo: 'Exemplo 4C (fictícia)', comprimentoBasicoM: 2100, envergaduraM: 35, omgwsM: 7.5, baseRodasM: 17, comprimentoM: 39, alturaM: 12, motores: 2, olhoRodaM: 6.5, pesoRampaKg: 78000 },
  '4E': { modelo: 'Exemplo 4E (fictícia)', comprimentoBasicoM: 2600, envergaduraM: 60, omgwsM: 12, baseRodasM: 26, comprimentoM: 63, alturaM: 17, motores: 2, olhoRodaM: 9, pesoRampaKg: 240000 },
  '2B': { modelo: 'Exemplo 2B (fictícia)', comprimentoBasicoM: 1000, envergaduraM: 18, omgwsM: 5, baseRodasM: 7, comprimentoM: 16, alturaM: 5, motores: 2, olhoRodaM: 2.5, pesoRampaKg: 7500 },
};

export function configVazia() {
  return { versao: VERSAO, aerodromo: { ...vazio('aerodromo'), nome: 'Novo aeródromo', situacao: 'projeto', codigoModo: 'frota' }, aeronaves: [], pistas: [novo('pistas', 'p1', { nome: 'Pista 1', cab1: '09', cab2: '27', principal: true })], taxis: [], patios: [], verificacoes: {} };
}

export function exemplo() {
  const c = configVazia();
  Object.assign(c.aerodromo, { nome: 'Aeródromo de exemplo (hipotético)', usoNoturno: true, aviacaoInternacional: false, elevacaoM: 750, temperaturaRefC: 30, densidadeTrafego: 'media', sistemaAvancado: false, viaDeServicoServePista: true, temIndicadorVento: true, condicaoFarol: 'navegação visual predominante', temFarol: true, identificavelPorOutrosMeios: true });
  c.aeronaves = [novo('aeronaves', 'v1', FICTICIAS['3C'])];
  Object.assign(c.pistas[0], { tipoPista: 'nao_instrumento', usoParaDecolagem: true, somenteDecolagem: false, rvrM: 1500, comprimentoM: 1800, larguraM: 30, acostamentoM: 0, pavimentada: true, desloc1M: 0, desloc2M: 0, elevCabeceiraM: 750, extremidadePerpendicular: true, faltaDeContraste: false,
    faixaExtensaoM: 60, faixaSemilarguraM: 75, faixaPreparadaM: 55, resa1M: 90, resa2M: 90, resaLarguraM: 60, stopway1M: 0, stopway2M: 0, clearway1M: 0, clearway2M: 0, cabeceirasServidas: true, areaDeGiro: false, radioAltimetro: false, paralelaSimultanea: false,
    temDesignacao: true, temEixoHorizontal: true, temCabeceiraHorizontal: true, usadaComoTaxi: false, alsTipo: 'nenhum', rampaTipo: 'PAPI', condicaoRampa: true, luzesDeBorda: true, luzesDeCabeceira: true, interditada: false, areaAnteriorPavimentada: false, luzesDeEixoDeTaxi: false });
  c.taxis = [novo('taxis', 't1', { nome: 'Táxi A', pistaId: 'p1', tipo: 'paralela', pavimentada: true, somenteSaida: false, larguraM: 15, acostamentoM: 5, faixaSemilarguraM: 26, faixaNiveladaM: 12.5, distEixoPistaM: 93, distOutraTaxiM: null, distObjetoM: 30, temPonte: false, esperaDistM: 75, esperaElevM: 750, posicaoIntermediaria: false, temEixoTaxi: true, luzesDeEixo: false, luzesDeBorda: true, barraDeParada: false, sinalizacaoVerticalInstrucao: true, protecaoTipo: 'nenhuma' })];
  c.patios = [novo('patios', 'y1', { nome: 'Pátio 1', larguraM: 160, profundidadeM: 70, posicoes: 4, afastamentoM: 4.5, noseIn: true, pavimentado: true, temAvdgs: false, temIndicadorParada: false, temLuzManobra: false })];
  return c;
}

/** Lê um arquivo salvo. Completa campos novos, descarta desconhecidos e recusa tipos errados. */
export function normalizar(x) {
  if (!x || typeof x !== 'object' || !x.aerodromo || !Array.isArray(x.pistas)) throw new Error('O arquivo não é uma configuração do AeroSim 154.');
  if (x.versao > VERSAO) throw new Error('O arquivo foi salvo por uma versão mais nova do AeroSim 154.');
  const limpa = (tipo, o) => {
    const r = vazio(tipo);
    for (const k of Object.keys(r)) {
      const v = o?.[k]; if (v == null) continue; const d = definicao(tipo, k);
      const certo = d.tipo === 'numero' ? Number.isFinite(v) && (d.negativo || v >= 0) : d.tipo === 'sn' ? typeof v === 'boolean' : d.tipo === 'lista' ? d.opcoes.some((op) => op[0] === v) : d.tipo === 'multi' || d.tipo === 'aeronaves' ? Array.isArray(v) && v.every((i) => typeof i === 'string') : d.tipo === 'data' ? /^\d{4}-\d\d-\d\d$/.test(v) : typeof v === 'string';
      if (!certo) throw new Error(`Valor inválido em "${d.rotulo}".`);
      r[k] = Array.isArray(v) ? [...v] : v;
    }
    return r;
  };
  const c = { versao: VERSAO, aerodromo: { ...limpa('aerodromo', x.aerodromo) }, verificacoes: {} };
  c.aerodromo.situacao ??= 'projeto'; c.aerodromo.codigoModo ??= 'frota';
  for (const g of Object.keys(GRUPO)) {
    const vistos = new Set();
    c[g] = (x[g] ?? []).map((o) => {
      if (!new RegExp(`^${PREFIXO[g]}\\d+$`).test(o?.id) || vistos.has(o.id)) throw new Error('Identificador de componente inválido ou repetido.');
      vistos.add(o.id);
      const r = { ...limpa(GRUPO[g], o), id: o.id };
      if (typeof o.substitui === 'string') r.substitui = o.substitui;
      return r;
    });
  }
  for (const [k, v] of Object.entries(x.verificacoes ?? {})) if (typeof v === 'number' || typeof v === 'string') c.verificacoes[k] = v;
  return c;
}

/** Incompatibilidades geométricas e operacionais evidentes. */
export function inconsistencias(cfg) {
  const e = [];
  for (const p of cfg.pistas) {
    if (p.comprimentoM != null && (p.desloc1M ?? 0) + (p.desloc2M ?? 0) >= p.comprimentoM) e.push(`${p.nome}: os deslocamentos das cabeceiras somam mais que o comprimento da pista.`);
    if (p.faixaPreparadaM != null && p.faixaSemilarguraM != null && p.faixaPreparadaM > p.faixaSemilarguraM) e.push(`${p.nome}: a faixa preparada é mais larga que a faixa de pista.`);
    if (p.somenteDecolagem && p.usoParaDecolagem === false) e.push(`${p.nome}: marcada como somente decolagem e, ao mesmo tempo, não usada para decolagem.`);
    if (p.larguraM != null && p.faixaSemilarguraM != null && p.larguraM / 2 > p.faixaSemilarguraM) e.push(`${p.nome}: a faixa é mais estreita que a pista.`);
    if (p.tipoPista === 'nao_instrumento' && p.rvrM != null && p.rvrM < 550) e.push(`${p.nome}: pista não-instrumento com RVR de ${p.rvrM} m. Confira o tipo de operação.`);
    if (p.somenteDecolagem && p.tipoPista && p.tipoPista !== 'nao_instrumento') e.push(`${p.nome}: somente decolagem, mas com tipo de aproximação por instrumentos.`);
  }
  for (const t of cfg.taxis) {
    if (t.protecaoTipo === 'B' && t.barraDeParada) e.push(`${t.nome}: luzes de proteção Configuração B não devem ser instaladas junto a uma barra de parada (154.305(bb)(1)(ii)).`);
    if (t.faixaNiveladaM != null && t.faixaSemilarguraM != null && t.faixaNiveladaM > t.faixaSemilarguraM) e.push(`${t.nome}: a área nivelada é mais larga que a faixa de táxi.`);
    if (t.tipo === 'paralela' && t.esperaDistM != null && t.distEixoPistaM != null && t.esperaDistM > t.distEixoPistaM) e.push(`${t.nome}: a posição de espera fica além do eixo da pista de táxi paralela.`);
  }
  for (const a of cfg.aeronaves) if (a.omgwsM != null && a.envergaduraM != null && a.omgwsM >= a.envergaduraM) e.push(`${a.modelo}: OMGWS maior ou igual à envergadura.`);
  return e;
}

export const salvarLocal = (estado) => { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); return true; } catch { return false; } };
export function lerLocal() {
  try { const x = JSON.parse(localStorage.getItem(CHAVE)); return x && { A: normalizar(x.A), B: normalizar(x.B), ativo: x.ativo === 'B' ? 'B' : 'A' }; } catch { return null; }
}
