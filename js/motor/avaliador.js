// Motor determinístico: configuração + base normativa -> lista de requisitos avaliados.
import { criarTabelas } from './tabelas.js';
import { contextoPista, contextoTaxi, contextoPatio, contextoAerodromo } from './contexto.js';
import { ELEMENTOS, SELETORES, FILTROS, SEM_VALOR, ROTULOS, ehTransitoria } from './aplicabilidade.js';
import { ESPECIAIS } from './especiais.js';

const FECHADAS = new Set(['rvrM|550-1200', 'elevacaoM|4000-5000']); // faixas com limite superior incluído

/** Compara uma condição com o valor do contexto: true, false ou null (desconhecido). */
export function condicao(chave, esperado, atual) {
  if (atual == null) return null;
  if (Array.isArray(esperado)) return esperado.includes(atual);
  if (chave === 'cabeceiraDeslocada' && esperado === 'permanente' && atual === true) return null; // deslocada, sem dizer se é permanente
  if (typeof esperado === 'boolean') return (atual === 'permanente' || atual === 'temporaria' ? true : atual) === esperado;
  if (typeof esperado === 'string' && typeof atual === 'number') {
    const m = esperado.match(/^(>=|<=|>|<)(\d+(?:\.\d+)?)$/);
    if (m) { const n = Number(m[2]); return { '>': atual > n, '<': atual < n, '>=': atual >= n, '<=': atual <= n }[m[1]]; }
    const f = esperado.match(/^(\d+)-(\d+)$/);
    if (f) return atual >= +f[1] && (FECHADAS.has(`${chave}|${esperado}`) ? atual <= +f[2] : atual < +f[2]);
  }
  return esperado === atual;
}

// Obrigatoriedades primeiro; R-043 (ponte) por último, pois usa R-046.
const ordem = (r) => (r.operador === 'aplicavel' ? 0 : r.id === 'R-043' ? 2 : 1);

// Quantidades escritas por extenso no texto viram número, para comparar com o valor efetivo.
const EXTENSO = { 'seis luzes': 6, 'cinco luzes': 5, '2 segundos': 2, '5 segundos': 5 };
const numero = (v) => EXTENSO[v] ?? (typeof v === 'string' && /^\d+(,\d+)?$/.test(v) ? Number(v.replace(',', '.')) : v);
const fmtSel = (k, v) => {
  const val = v === true ? '' : v === false ? 'não' : String(v).replace('>=', 'a partir de ').replace('<', 'menor que ').replace('>', 'maior que ');
  return (ROTULOS[k] ?? k) + (val ? ': ' + val : '');
};

/** Avaliação genérica por casos. */
function porCasos(regra, ctx) {
  const grupos = new Map();
  for (const caso of regra.casos) {
    const sel = Object.entries(caso.quando).filter(([k]) => SELETORES.has(k));
    const chave = sel.map(([k, v]) => fmtSel(k, v)).join('; ');
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push({ ...caso, sel, cond: Object.entries(caso.quando).filter(([k]) => !SELETORES.has(k)) });
  }
  const saida = [];
  for (const [variante, casos] of grupos) {
    const vars = {}; const faltam = new Set(); const certos = []; let abertos = 0, fora = false;
    for (const c of casos) {
      const testes = c.cond.map(([k, v]) => { vars[k] = ctx[k] ?? null; if (ctx[k] === 'fora') fora = true; return [k, condicao(k, v, ctx[k])]; });
      for (const [k, v] of c.sel) if (FILTROS[k]) testes.push([k === 'sistema' && !['simples', 'REL', 'THL'].includes(v) ? 'rampaTipo' : 'alsTipo', FILTROS[k](v, ctx)]);
      if (testes.some((t) => t[1] === false)) continue;
      const n = testes.filter((t) => t[1] == null);
      if (n.length) { abertos++; n.forEach((t) => faltam.add(t[0])); } else certos.push(c);
    }
    const base = { variante: variante || undefined, vars, memoria: [], alertas: [] };
    const aplica = regra.operador === 'aplicavel';
    if (certos.length) {
      let c = certos[0];
      if (certos.length > 1 && !aplica) {
        const v = (x) => numero(x.valor);
        if (regra.operador === 'min' && certos.every((x) => typeof v(x) === 'number')) c = certos.reduce((a, b) => (v(b) > v(a) ? b : a));
        else if (regra.operador === 'max' && certos.every((x) => typeof v(x) === 'number')) c = certos.reduce((a, b) => (v(b) < v(a) ? b : a));
        else c = certos.reduce((a, b) => (b.cond.length > a.cond.length ? b : a));
        if (new Set(certos.map((x) => String(x.valor))).size > 1) base.alertas.push(`Mais de um caso se aplica (${certos.map((x) => x.ref).join(', ')}): adotado o mais restritivo ou específico.`);
      }
      const val = Array.isArray(c.valor) ? c.valor.map(numero) : aplica ? 'obrigatório' : numero(c.valor);
      const cond = c.cond.map(([k]) => `${ROTULOS[k] ?? k} = ${mostrar(ctx[k])}`).join('; ');
      saida.push({ ...base, estado: 'calculado', valor: val, refs: [...new Set(certos.map((x) => x.ref))], memoria: [cond ? `Condição atendida: ${cond}.` : 'Requisito sem condição adicional.'] });
    } else if (abertos) saida.push({ ...base, estado: 'insuficiente', faltam: [...faltam] });
    else if (fora || SEM_VALOR[regra.id]?.(ctx)) saida.push({ ...base, estado: 'nao_especificada', memoria: ['Nenhum caso do texto cobre esta combinação.'] });
    else saida.push({ ...base, estado: 'nao_aplicavel', memoria: ['As condições do requisito não ocorrem nesta configuração.'] });
  }
  return saida;
}

export function mostrar(v) {
  if (v == null) return 'não informado';
  if (v === true) return 'sim'; if (v === false) return 'não';
  const T = { nao_instrumento: 'não-instrumento', nao_precisao: 'não-precisão', precisao_cat1: 'precisão Cat. I', precisao_cat2: 'precisão Cat. II', precisao_cat3: 'precisão Cat. III', media: 'média', fora: 'fora das faixas da tabela' };
  if (Array.isArray(v)) return v.map(mostrar).join(', ');
  return T[v] ?? (typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: 3 }) : String(v));
}

/** Exceção textual de 154.305(w)(1)(i)(A), (B) e (D): densidade baixa com luzes de borda. */
function excecaoEixoTaxi(r, c) {
  if (r.estado === 'calculado' && c.densidadeTrafego === 'baixa' && c.luzesDeBordaDeTaxi === true && !c.sistemaAvancadoDeSuperficie) {
    r.estado = 'avaliacao'; r.valor = undefined;
    r.memoria.push('Densidade de tráfego baixa com luzes de borda: as luzes de eixo podem ser dispensadas se a orientação for adequada. Isso exige avaliação técnica.');
    r.vars.densidadeTrafego = c.densidadeTrafego; r.vars.luzesDeBordaDeTaxi = true;
  }
}
/** Exceção de 154.305(q)(1)(i). */
function excecaoCabeceira(r, c) {
  if (r.estado === 'calculado' && (c.tipoPista === 'nao_instrumento' || c.tipoPista === 'nao_precisao') && c.cabeceiraDeslocada && c.temBarraLateral === true) {
    r.estado = 'nao_aplicavel'; r.valor = undefined; r.memoria.push('Exceção: cabeceira recuada com luzes de barra lateral de cabeceira.'); r.vars.cabeceiraDeslocada = c.cabeceiraDeslocada;
  }
}
/** 154.305(x)(1)(i): dispensa por orientação adequada é qualitativa. */
function avisoBordaTaxi(r) { if (r.estado === 'calculado') r.alertas.push('O item (i) dispensa as luzes quando a orientação for adequada por outros meios (avaliação qualitativa).'); }
const POS = { 'R-192': excecaoEixoTaxi, 'R-168': excecaoCabeceira, 'R-203': avisoBordaTaxi };

export function criarMotor({ abc, defg, tabelas, apendices }) {
  const tab = criarTabelas(tabelas.tabelas);
  const regras = [...abc.regras, ...defg.regras];
  const paragrafos = new Map([...abc.paragrafos, ...defg.paragrafos, ...(apendices?.itens ?? [])].map((p) => [p.ref, p]));
  const avaliaveis = regras.filter((r) => !ehTransitoria(r));
  const semMapa = avaliaveis.filter((r) => !ELEMENTOS[r.elemento]).map((r) => r.elemento);
  if (semMapa.length) throw new Error('Elementos sem mapeamento: ' + [...new Set(semMapa)].join('; '));

  function instancia(escopo, id, nome, ctx) {
    const meus = new Map(); const lista = [];
    const primeira = (rid) => { const g = meus.get(rid); if (!g) return null; return g.find((x) => x.estado === 'calculado') ?? g.find((x) => x.estado === 'avaliacao') ?? g.find((x) => x.estado === 'insuficiente') ?? g[0]; };
    const daVez = avaliaveis.filter((r) => ELEMENTOS[r.elemento].escopo === escopo)
      .sort((a, b) => ordem(a) - ordem(b) || a.id.localeCompare(b.id));
    for (const regra of daVez) {
      const el = ELEMENTOS[regra.elemento];
      const proprio = el.exige?.includes(regra.id);
      let porta = proprio || !el.quando ? true : el.quando(ctx); let motivo = `Elemento não previsto na configuração: ${regra.elemento.toLowerCase()}.`; let faltamPorta = [];
      if (porta === true && el.exige && !proprio) {
        const ob = primeira(el.exige[0]);
        const instalado = el.instalado ? ctx[el.instalado] ?? null : null;
        if (instalado === true || ob?.estado === 'calculado') porta = true;
        else if (ob?.estado === 'insuficiente' || ob?.estado === 'avaliacao') { porta = null; faltamPorta = ob.faltam ?? []; }
        else { porta = false; motivo = 'Elemento não exigido nesta configuração. O requisito passa a valer se ele for instalado.'; }
      } else if (porta == null) faltamPorta = descobreFalta(el, ctx);
      let rs;
      if (porta === false) rs = [{ estado: 'nao_aplicavel', memoria: [motivo] }];
      else if (porta == null) rs = [{ estado: 'insuficiente', faltam: faltamPorta, memoria: ['Não é possível saber se o elemento existe ou é exigido.'] }];
      else { const esp = ESPECIAIS[regra.id]; rs = [].concat(esp ? esp(ctx, () => porCasos(regra, ctx), tab, primeira) : porCasos(regra, ctx)); }
      rs = rs.map((r) => ({ vars: {}, alertas: [], faltam: [], memoria: [], ...r }));
      for (const r of rs) {
        POS[regra.id]?.(r, ctx);
        r.faltam = [...new Set(r.faltam)].filter(Boolean);
        Object.assign(r, { chave: `${id}|${regra.id}|${r.variante ?? ''}`, regraId: regra.id, instancia: id, instanciaNome: nome, escopo, aba: el.aba, elemento: regra.elemento, grandeza: regra.grandeza,
          operador: r.operador ?? regra.operador, unidade: r.unidade ?? regra.unidade ?? (regra.casos.some((c) => /^\d+ segundos$/.test(c.valor)) ? 'segundos' : null), ref: regra.ref, refs: r.refs ?? [regra.ref], tabela: regra.tabela, orientacao: regra.forca && regra.forca !== 'requisito' ? regra.forca : null,
          observacoes: regra.observacoes, dependeDe: regra.dependeDe, pagina: paragrafos.get(r.refs?.[0] ?? regra.ref)?.pagina ?? paragrafos.get(regra.ref)?.pagina ?? null });
      }
      meus.set(regra.id, rs); lista.push(...rs);
    }
    return lista.sort((a, b) => a.regraId.localeCompare(b.regraId));
  }

  function descobreFalta(el, ctx) { // quais variáveis a condição consultou e estavam vazias
    const vistas = new Set();
    el.quando(new Proxy(ctx, { get: (o, k) => { if (o[k] == null) vistas.add(String(k)); return o[k]; } }));
    return [...vistas];
  }

  function avaliar(cfg) {
    const contextos = { ad: contextoAerodromo(cfg, tab) };
    const rs = instancia('aerodromo', 'ad', 'Aeródromo', contextos.ad);
    for (const [grupo, escopo, fn] of [['pistas', 'pista', contextoPista], ['taxis', 'taxi', contextoTaxi], ['patios', 'patio', contextoPatio]])
      for (const x of cfg[grupo]) { contextos[x.id] = fn(cfg, x, tab); rs.push(...instancia(escopo, x.id, x.nome, contextos[x.id])); }
    return { resultados: rs, contextos, porChave: new Map(rs.map((r) => [r.chave, r])) };
  }
  return { avaliar, tab, regras, paragrafos, avaliaveis };
}
