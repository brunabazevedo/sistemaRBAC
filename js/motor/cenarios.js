// Comparação de cenários e detecção de impacto: cada alteração é aplicada sozinha sobre o Cenário A.
import { mostrar } from './avaliador.js';
import { analisar } from './conformidade.js';
import { ROTULOS } from './aplicabilidade.js';

const IGNORAR = new Set(['nome', 'id', 'substitui']);
const GRUPOS = ['aeronaves', 'pistas', 'taxis', 'patios'];
const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const clonar = (x) => structuredClone(x);

export const CATEGORIAS = {
  aumentou: 'Aumentou', diminuiu: 'Diminuiu', alterado: 'Mudou (não numérico)', passou: 'Passou a ser aplicável', deixou: 'Deixou de ser aplicável',
  nao_especificada: 'Combinação não especificada', avaliacao: 'Exige avaliação técnica', transitorio: 'Sujeito a disposição transitória', insuficiente: 'Depende de informações adicionais', inalterado: 'Inalterado',
};

/** Lista as diferenças entre configurações, cada uma com uma função que a aplica sobre A. */
export function diferencas(A, B) {
  const ds = [];
  for (const k of new Set([...Object.keys(A.aerodromo), ...Object.keys(B.aerodromo)]))
    if (!IGNORAR.has(k) && !igual(A.aerodromo[k], B.aerodromo[k])) ds.push({ caminho: `aerodromo.${k}`, grupo: 'aerodromo', campo: k, componente: 'Aeródromo', antes: A.aerodromo[k], depois: B.aerodromo[k], aplicar: (c) => { c.aerodromo[k] = clonar(B.aerodromo[k] ?? null); } });
  for (const g of GRUPOS) {
    const ma = new Map(A[g].map((x) => [x.id, x])); const mb = new Map(B[g].map((x) => [x.id, x]));
    const trocados = new Set(g === 'aeronaves' ? B[g].filter((x) => x.substitui && ma.has(x.substitui) && !mb.has(x.substitui)).map((x) => x.substitui) : []);
    const nome = (x) => x.modelo ?? x.nome ?? x.id;
    for (const [id, x] of mb) {
      const a = ma.get(id);
      if (!a) {
        const troca = trocados.has(x.substitui) ? ma.get(x.substitui) : null;
        ds.push({ caminho: `${g}.${id}`, grupo: g, tipo: troca ? 'substituicao' : 'inclusao', campo: null, componente: nome(x), antes: troca ? nome(troca) : 'não existia', depois: nome(x),
          rotulo: g === 'aeronaves' ? (troca ? 'Substituição de aeronave' : 'Inclusão de aeronave na frota') : 'Inclusão de componente',
          aplicar: (c) => { if (troca) { c[g] = c[g].filter((y) => y.id !== troca.id); for (const k of GRUPOS.slice(1)) c[k].forEach((y) => { y.aeronavesIds = (y.aeronavesIds ?? []).map((i) => (i === troca.id ? id : i)); }); } c[g].push(clonar(x)); } });
        continue;
      }
      for (const k of new Set([...Object.keys(a), ...Object.keys(x)]))
        if (!IGNORAR.has(k) && !igual(a[k], x[k])) {
          if (k === 'aeronavesIds' && [...trocados].length && igual((a[k] ?? []).map((i) => B.aeronaves.find((z) => z.substitui === i && trocados.has(i))?.id ?? i), x[k])) continue;
          ds.push({ caminho: `${g}.${id}.${k}`, grupo: g, campo: k, componente: nome(x), antes: a[k], depois: x[k], aplicar: (c) => { const y = c[g].find((z) => z.id === id); if (y) y[k] = clonar(x[k] ?? null); } });
        }
    }
    for (const [id, a] of ma) if (!mb.has(id) && !trocados.has(id))
      ds.push({ caminho: `${g}.${id}`, grupo: g, tipo: 'retirada', campo: null, componente: nome(a), antes: nome(a), depois: 'retirado', rotulo: g === 'aeronaves' ? 'Retirada de aeronave da frota' : 'Retirada de componente',
        aplicar: (c) => { c[g] = c[g].filter((y) => y.id !== id); for (const k of GRUPOS.slice(1)) c[k].forEach((y) => { y.aeronavesIds = (y.aeronavesIds ?? []).filter((i) => i !== id); }); } });
  }
  return ds;
}

const NA = { estado: 'nao_aplicavel', valor: undefined };
const assinatura = (r) => `${r.estado}|${JSON.stringify(r.valor ?? null)}|${(r.alertas ?? []).filter((x) => x.startsWith('Restam')).join()}`;

export function categoria(a = NA, b = NA) {
  if (assinatura(a) === assinatura(b)) return 'inalterado';
  if (b.estado === 'insuficiente' || b.estado === 'nao_especificada' || b.estado === 'transitorio') return b.estado;
  if (b.estado === 'avaliacao') return 'avaliacao';
  if (b.estado === 'nao_aplicavel') return 'deixou';
  if (a.estado === 'nao_aplicavel') return 'passou';
  if (typeof a.valor === 'number' && typeof b.valor === 'number') return b.valor > a.valor ? 'aumentou' : b.valor < a.valor ? 'diminuiu' : 'alterado';
  if (Array.isArray(a.valor) && Array.isArray(b.valor)) { const [x, y] = [a.valor, b.valor]; if (y.every((v, i) => v >= x[i])) return 'aumentou'; if (y.every((v, i) => v <= x[i])) return 'diminuiu'; }
  return 'alterado';
}

function justificar(a, b, cat) {
  const dif = Object.keys({ ...a?.vars, ...b?.vars }).filter((k) => !igual(a?.vars?.[k], b?.vars?.[k])).map((k) => `${ROTULOS[k] ?? k}: de ${mostrar(a?.vars?.[k])} para ${mostrar(b?.vars?.[k])}`);
  const t = [];
  if (dif.length) t.push(`Mudou ${dif.join('; ')}.`);
  if (b?.memoria?.length) t.push(b.memoria.join(' '));
  if (cat === 'diminuiu' || cat === 'deixou') t.push('A redução do requisito não obriga a reduzir a infraestrutura existente.');
  if (b?.alertas?.length) t.push(...b.alertas);
  return t.join(' ');
}

export function comparar(motor, A, B, hoje) {
  const ra = motor.avaliar(A), rb = motor.avaliar(B);
  const ca = new Map(analisar(motor, A, ra, hoje).map((x) => [x.chave, x])), cb = new Map(analisar(motor, B, rb, hoje).map((x) => [x.chave, x]));
  const linhas = [];
  for (const k of new Set([...ra.porChave.keys(), ...rb.porChave.keys()])) {
    const a = ca.get(k), b = cb.get(k), m = b ?? a;
    const cat = categoria(a, b);
    const num = typeof a?.valor === 'number' && typeof b?.valor === 'number';
    const dif = num ? +(b.valor - a.valor).toFixed(4) : null;
    const razao = num && a.valor !== 0 && m.unidade && m.unidade !== 'data' && m.regraId !== 'R-001';
    let adequacao = 'Não identificada';
    if (b?.conformidade === 'nao_atende') adequacao = b.operador === 'aplicavel' ? 'Implantar o elemento exigido' : typeof b.efetivo === 'number' && typeof b.valor === 'number' ? `Adequar: ${mostrar(b.efetivo)} para ${mostrar(b.valor)} ${b.unidade ?? ''}`.trim() : 'Adequar ao requisito';
    else if (b?.conformidade === 'insuficiente') adequacao = 'Indeterminada: faltam dados';
    else if (b?.conformidade === 'avaliacao' || b?.conformidade === 'nao_especificada') adequacao = 'Depende de avaliação técnica';
    else if (b?.conformidade === 'transitorio') adequacao = 'Depende de disposição transitória';
    else if (!b || b.conformidade === 'nao_aplicavel') adequacao = 'Não se aplica';
    linhas.push({ chave: k, regraId: m.regraId, aba: m.aba, instanciaNome: m.instanciaNome, elemento: m.elemento, grandeza: m.grandeza, variante: m.variante, unidade: m.unidade, operador: m.operador, orientacao: m.orientacao, refs: m.refs, tabela: m.tabela, pagina: m.pagina,
      a, b, categoria: cat, diferenca: dif, percentual: razao ? +((100 * dif) / a.valor).toFixed(1) : null, efetivo: b?.efetivo ?? a?.efetivo ?? null, adequacao, justificativa: cat === 'inalterado' ? 'Sem alteração.' : justificar(a, b, cat) });
  }
  const mudou = new Set(linhas.filter((l) => l.categoria !== 'inalterado').map((l) => l.chave));
  const ds = diferencas(A, B).map((d) => {
    const c = clonar(A); d.aplicar(c);
    const r = motor.avaliar(c); const afetados = [];
    for (const k of new Set([...ra.porChave.keys(), ...r.porChave.keys()])) if (categoria(ra.porChave.get(k), r.porChave.get(k)) !== 'inalterado') afetados.push(k);
    const { aplicar, ...resto } = d;
    return { ...resto, afetados };
  });
  const isolados = new Set(ds.flatMap((d) => d.afetados));
  return { parametros: ds, linhas, conjunto: [...mudou].filter((k) => !isolados.has(k)), contagem: Object.fromEntries(Object.keys(CATEGORIAS).map((c) => [c, linhas.filter((l) => l.categoria === c).length])) };
}
