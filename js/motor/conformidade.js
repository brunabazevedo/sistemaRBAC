// Comparação entre requisito e valor efetivo. Uma redução do mínimo nunca vira obrigação de reduzir.
import { transicao, vasisVencido } from './transicao.js';
import { distanciasDeclaradas } from '../calculo/distancias.js';

export const ESTADOS = {
  atende: { texto: 'Atende ao requisito', cor: 'ok' },
  nao_atende: { texto: 'Não atende ao requisito', cor: 'erro' },
  transitorio: { texto: 'Sujeito a condição ou disposição transitória', cor: 'trans' },
  avaliacao: { texto: 'Necessita de avaliação técnica específica', cor: 'aval' },
  nao_especificada: { texto: 'Combinação não especificada na norma', cor: 'nesp' },
  insuficiente: { texto: 'Dados insuficientes', cor: 'falta' },
  nao_aplicavel: { texto: 'Não aplicável', cor: 'na' },
  nao_implementado: { texto: 'Requisito ainda não implementado ou validado', cor: 'nimp' },
};

const soma = (a, b) => (a == null || b == null ? null : a + b);
const menor = (...v) => (v.some((x) => x == null) ? null : Math.min(...v));
const simNao = (v) => (v == null ? null : v ? 'sim' : 'não');
const als = (p) => (p.alsTipo == null ? null : p.tipoPista === 'precisao_cat1' ? simNao(['cat1', 'cat2_3'].includes(p.alsTipo)) : simNao(p.alsTipo === 'cat2_3'));

/** 154.305(j)(1)(iii) e (iv): APAPI só com código 1 ou 2; T-VASIS e AT-VASIS só com código 3 ou 4. */
const rampaAceita = (tipo, n) => n == null || tipo === 'PAPI' || (tipo === 'APAPI') === (n <= 2);

/** Valores efetivos que já estão na configuração do componente. */
const EFETIVO = {
  'R-009': (p) => p.larguraM,
  'R-010': (p) => p.larguraM,
  'R-011': (p) => p.distanciaParalelaM,
  'R-012': (p) => p.distanciaParalelaM,
  'R-014': (p) => (p.acostamentoM == null ? null : simNao(p.acostamentoM > 0)),
  'R-015': (p) => soma(p.larguraM, p.acostamentoM == null ? null : 2 * p.acostamentoM),
  'R-018': (p) => simNao(p.areaDeGiro),
  'R-021': (p) => p.faixaExtensaoM,
  'R-022': (p) => p.faixaSemilarguraM,
  'R-026': (p) => p.faixaPreparadaM,
  'R-028': (p) => p.faixaPreparadaM,
  'R-029': (p) => menor(p.resa1M, p.resa2M),
  'R-030': (p) => p.resaLarguraM,
  'R-032': (p, r) => { const d = distanciasDeclaradas(p); const i = d?.findIndex((x) => r.variante?.endsWith(' ' + x.cabeceira)); return i === 0 ? p.clearway2M : i === 1 ? p.clearway1M : null; },
  'R-033': (p) => p.clearwaySemilarguraM,
  'R-034': (p) => p.stopwayLarguraM,
  'R-062': (p) => simNao(p.temEixoHorizontal), 'R-066': (p) => simNao(p.temCabeceiraHorizontal), 'R-061': (p) => simNao(p.temDesignacao),
  'R-076': (p) => simNao(p.temPontoVisada), 'R-078': (p) => simNao(p.temZonaToque), 'R-085': (p) => simNao(p.temBordaHorizontal),
  'R-125': als,
  'R-151': (p, r) => (p.rampaTipo == null ? null : simNao(p.rampaTipo !== 'nenhum' && rampaAceita(p.rampaTipo, r.vars?.numeroCodigo))),
  'R-160': (p) => simNao(p.temLuzIdentCabeceira),
  'R-163': (p) => simNao(p.luzesDeBorda), 'R-168': (p) => simNao(p.luzesDeCabeceira), 'R-172': (p) => simNao(p.temBarraLateral),
  'R-179': (p) => simNao(p.luzesDeEixo), 'R-183': (p) => simNao(p.temLuzZonaToque), 'R-242': (p) => simNao(p.sinalizacaoVerticalInstrucao),
  'R-038': (t) => t.larguraM,
  'R-039': (t, r) => (/^eixo/.test(r.variante) ? t.distEixoPistaM : /^D1|^D3/.test(r.variante) ? t.distOutraTaxiM : /^D2|^D4/.test(r.variante) ? t.distObjetoM : null),
  'R-040': (t) => t.raioSaidaM, 'R-042': (t) => t.anguloSaida,
  'R-044': (t) => soma(t.larguraM, t.acostamentoM == null ? null : 2 * t.acostamentoM),
  'R-045': (t) => t.faixaSemilarguraM, 'R-046': (t) => t.faixaNiveladaM, 'R-047': (t) => t.esperaDistM,
  'R-088': (t) => simNao(t.temEixoTaxi), 'R-192': (t) => simNao(t.luzesDeEixo), 'R-203': (t) => simNao(t.luzesDeBorda), 'R-210': (t) => simNao(t.barraDeParada),
  'R-217': (t) => (t.protecaoTipo == null ? null : simNao(t.protecaoTipo !== 'nenhuma')), 'R-257': (t) => simNao(t.sinalizadoresDeEixo), 'R-188': (t) => simNao(t.temRetil),
  'R-050': (y) => y.afastamentoM,
  'R-121': (a) => simNao(a.temFarol), 'R-124': (a) => simNao(a.temFarolIdentificacao), 'R-052': (a) => simNao(a.temIndicadorVento),
};
export const temCampoProprio = (r) => r.regraId in EFETIVO;
const TOLERANCIA = { 'R-156': 1, 'R-157': 1, 'R-299': 30 };

export function componente(cfg, id) {
  return id === 'ad' ? cfg.aerodromo : [...cfg.pistas, ...cfg.taxis, ...cfg.patios].find((x) => x.id === id);
}

export function valorEfetivo(cfg, r) {
  const manual = cfg.verificacoes?.[r.chave];
  if (manual !== undefined && manual !== null && manual !== '') return manual;
  const c = componente(cfg, r.instancia);
  return (c && EFETIVO[r.regraId]?.(c, r)) ?? null;
}

const COMPARAVEL = new Set(['min', 'max', 'igual', 'intervalo', 'opcoes', 'aplicavel']);

/** true, false ou null (não comparável automaticamente). */
export function satisfaz(r, v) {
  if (!COMPARAVEL.has(r.operador)) return null;
  if (r.operador === 'aplicavel') return v === 'sim' ? true : v === 'não' ? false : null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  if (Number.isNaN(n)) return typeof r.valor === 'string' && r.operador === 'igual' ? String(v).trim().toLowerCase() === r.valor.toLowerCase() : null;
  const t = TOLERANCIA[r.regraId] ?? 0; const a = r.valor;
  if (r.operador === 'intervalo') return Array.isArray(a) ? n >= a[0] && n <= a[1] : null;
  if (r.operador === 'opcoes') return Array.isArray(a) ? a.includes(n) : null;
  if (typeof a !== 'number') return null;
  return r.operador === 'min' ? n >= a : r.operador === 'max' ? n <= a : Math.abs(n - a) <= t + 1e-9;
}

export function analisar(motor, cfg, avaliacao, hoje = new Date().toISOString().slice(0, 10)) {
  return avaliacao.resultados.map((r) => {
    const efetivo = valorEfetivo(cfg, r);
    const x = { ...r, efetivo, notas: [] };
    const fim = (estado, nota) => { if (nota) x.notas.push(nota); x.conformidade = estado; return x; };
    if (['nao_aplicavel', 'nao_especificada', 'transitorio'].includes(r.estado)) return fim(r.estado);
    if (r.estado === 'insuficiente') return fim('insuficiente');
    if (r.estado === 'avaliacao') return fim('avaliacao');
    if (r.informativo) return fim('nao_aplicavel', 'Parcela de cálculo: verificada no requisito que a utiliza.');
    if (['R-001', 'R-002'].includes(r.regraId)) return fim('nao_aplicavel', 'Classificação do aeródromo, não é uma dimensão a verificar.');
    if (efetivo == null) return fim('insuficiente', 'Valor efetivo não informado.');
    if (r.regraId === 'R-151') {
      const p = componente(cfg, r.instancia);
      if (p.rampaTipo && p.rampaTipo !== 'nenhum' && !rampaAceita(p.rampaTipo, r.vars.numeroCodigo)) x.notas.push(`O sistema ${p.rampaTipo} não é aceito para o número de código ${r.vars.numeroCodigo} (154.305(j)(1)(iii) e (iv)).`);
      if (vasisVencido(p, cfg.aerodromo, hoje)) return fim('nao_atende', 'T-VASIS ou AT-VASIS cadastrado antes de 16/03/2018: o prazo de substituição terminou em 1º/01/2020 (154.601(g)).');
    }
    const s = satisfaz(r, efetivo);
    if (s === null) return fim('avaliacao', 'Comparação automática não é possível para este tipo de requisito.');
    if (s) return r.parcial ? fim('avaliacao', 'Atende à parte calculada, mas resta fração sem cálculo proporcional.') : fim('atende');
    const t = transicao({ resultado: { ...r, contexto: avaliacao.contextos[r.instancia] }, paragrafo: motor.paragrafos.get(r.refs[0]), tabela: motor.tab.T[r.tabela], ad: cfg.aerodromo, comp: r.instancia === 'ad' ? null : componente(cfg, r.instancia), hoje });
    if (t) { x.transicao = t; return fim('transitorio', `${t.texto} (${t.refs.join(', ')})`); }
    if (r.orientacao) return fim('avaliacao', 'Orientação não obrigatória: o valor difere do recomendado.');
    return fim('nao_atende');
  });
}

/** Parágrafos de requisito sem regra automática: entram como pendência do aeródromo. */
export function naoImplementados(motor) {
  return [...motor.paragrafos.values()].filter((p) => p.natureza === 'requisito' && p.tipo === 'parágrafo' && !p.regras.length && /\bdev(e|em|erá|erão)\b/i.test(p.texto) && /^154\.[2-5]/.test(p.ref));
}

export function resumir(lista, motor) {
  const n = Object.fromEntries(Object.keys(ESTADOS).map((k) => [k, 0]));
  for (const x of lista) n[x.conformidade]++;
  n.nao_implementado = naoImplementados(motor).length;
  const pendentes = n.insuficiente + n.avaliacao + n.transitorio + n.nao_especificada + n.nao_implementado;
  const conclusao = n.nao_atende ? `Há ${n.nao_atende} requisito(s) não atendido(s) e ${pendentes} pendência(s).`
    : `Nenhum requisito verificado está descumprido, mas há ${pendentes} pendência(s). Não é possível declarar conformidade integral.`;
  return { contagem: n, pendentes, conclusao };
}
