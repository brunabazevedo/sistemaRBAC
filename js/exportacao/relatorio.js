// CSV, JSON e relatório para impressão.
import { esc } from '../ui/html.js';
import { exigido, efetivoTxt, nomeVar } from '../ui/componentes.js';
import { CAMPOS, mostrarCampo, rotuloCampo } from '../campos.js';
import { ESTADOS, resumir } from '../motor/conformidade.js';
import { CATEGORIAS } from '../motor/cenarios.js';
import { ABAS } from '../motor/aplicabilidade.js';
import { mostrar } from '../motor/avaliador.js';
import { svg } from '../visual/desenho.js';

export const AVISO = 'Ferramenta acadêmica e não oficial. Resultados preliminares, que não substituem projetos, estudos aeronáuticos, avaliação de pavimento, certificação ou decisão da ANAC.';

const cel = (v) => {
  if (v == null) return '';
  if (typeof v === 'number') return String(v).replace('.', ',');
  let s = String(v).replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t]/.test(s)) s = "'" + s; // evita que a planilha interprete texto como fórmula
  return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const csv = (linhas) => '﻿' + linhas.map((l) => l.map(cel).join(';')).join('\r\n') + '\r\n';

export function csvResultados(analise, norma) {
  return csv([['Base normativa', `RBAC nº 154, Emenda ${norma.emenda}`, norma.nome], ['Regra', 'Componente', 'Grupo', 'Elemento', 'Requisito', 'Variante', 'Exigido', 'Unidade', 'Efetivo', 'Situação', 'Natureza', 'Memória de cálculo', 'Dados faltantes', 'Alertas', 'Referência', 'Tabela', 'Página'],
    ...analise.map((r) => [r.regraId, r.instanciaNome, ABAS[r.aba], r.elemento, r.grandeza, r.variante, exigido(r), r.unidade, r.efetivo, ESTADOS[r.conformidade].texto, r.orientacao ?? 'requisito', r.memoria.join(' '), r.faltam.map(nomeVar).join(', '), [...r.alertas, ...r.notas].join(' '), r.refs.join(', '), r.tabela, r.pagina])]);
}
export function csvComparacao(k, norma) {
  return csv([['Base normativa', `RBAC nº 154, Emenda ${norma.emenda}`, norma.nome], ['Regra', 'Componente', 'Elemento', 'Requisito', 'Variante', 'Cenário A', 'Cenário B', 'Diferença', 'Variação (%)', 'Unidade', 'Efeito', 'Efetivo', 'Situação em A', 'Situação em B', 'Adequação', 'Justificativa', 'Parâmetros que afetam', 'Referência', 'Tabela', 'Página'],
    ...k.linhas.map((l) => [l.regraId, l.instanciaNome, l.elemento, l.grandeza, l.variante, exigido(l.a), exigido(l.b), l.diferenca, l.percentual, l.unidade, CATEGORIAS[l.categoria], l.efetivo, l.a ? ESTADOS[l.a.conformidade].texto : '', l.b ? ESTADOS[l.b.conformidade].texto : '', l.adequacao, l.justificativa, k.parametros.filter((d) => d.afetados.includes(l.chave)).map((d) => `${d.componente}: ${d.campo ? rotuloCampo(d.grupo, d.campo) : d.rotulo}`).join(', '), l.refs.join(', '), l.tabela, l.pagina])]);
}
const limpo = (r) => r && { regra: r.regraId, componente: r.instanciaNome, elemento: r.elemento, requisito: r.grandeza, variante: r.variante ?? null, operador: r.operador, valor: r.valor ?? null, unidade: r.unidade ?? null, estadoDoCalculo: r.estado, efetivo: r.efetivo ?? null, situacao: r.conformidade, memoria: r.memoria, faltam: r.faltam, alertas: [...r.alertas, ...r.notas], referencias: r.refs, tabela: r.tabela ?? null, pagina: r.pagina };
export function jsonCompleto({ estado, analiseA, analiseB, comparacao, norma }) {
  return JSON.stringify({ aplicativo: 'AeroSim 154', aviso: AVISO, geradoEm: new Date().toISOString(), norma, cenarios: { A: { configuracao: estado.A, resultados: analiseA.map(limpo) }, B: { configuracao: estado.B, resultados: analiseB.map(limpo) } },
    comparacao: { parametros: comparacao.parametros, contagem: comparacao.contagem, requisitos: comparacao.linhas.filter((l) => l.categoria !== 'inalterado').map(({ a, b, ...l }) => ({ ...l, valorA: a?.valor ?? null, valorB: b?.valor ?? null, situacaoA: a?.conformidade ?? null, situacaoB: b?.conformidade ?? null })) } }, null, 1);
}

function entradas(cfg) {
  const bloco = (tipo, o, nome) => { const ls = CAMPOS[tipo].flatMap(([, cs]) => cs).filter((d) => (!d.quando || d.quando(o, cfg)) && o[d.campo] != null && o[d.campo] !== '' && !(Array.isArray(o[d.campo]) && !o[d.campo].length)); return `<h4>${esc(nome)}</h4><p class="entradas">${ls.map((d) => `<span>${esc(d.rotulo)}: <b>${esc(mostrarCampo(tipo, d.campo, o[d.campo], cfg))}</b></span>`).join('')}</p>`; };
  return bloco('aerodromo', cfg.aerodromo, cfg.aerodromo.nome || 'Aeródromo') + cfg.aeronaves.map((a) => bloco('aeronave', a, 'Aeronave: ' + a.modelo)).join('') + cfg.pistas.map((p) => bloco('pista', p, p.nome)).join('') + cfg.taxis.map((p) => bloco('taxi', p, p.nome)).join('') + cfg.patios.map((p) => bloco('patio', p, p.nome)).join('');
}
const tab = (cab, ls) => `<table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${ls.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const nomeR = (r) => `${esc(r.elemento)}: ${esc(r.grandeza)}${r.variante ? ` (${esc(r.variante)})` : ''}`;

export function htmlRelatorio({ estado, analiseA, analiseB, comparacao: k, norma, geoA, geoB, motor, destaque }) {
  const mudou = k.linhas.filter((l) => l.categoria !== 'inalterado'); const iguais = k.parametros.length === 0;
  const cen = (nome, cfg, an, g, dq) => { const r = resumir(an, motor); const calc = an.filter((q) => q.estado !== 'nao_aplicavel' && q.efetivo != null); const pend = an.filter((q) => ['insuficiente', 'avaliacao', 'nao_especificada', 'transitorio'].includes(q.conformidade));
    return `<section><h2>${nome}</h2><h3>Dados de entrada</h3>${entradas(cfg)}<h3>Planta</h3>${svg(g, { destaque: dq, rotulo: nome })}${g.faltas.length ? `<p class="nota">Não representado: ${g.faltas.map((f) => esc(`${f.nome} (${f.motivo})`)).join('; ')}.</p>` : ''}
    <h3>Resultado</h3><p>${esc(r.conclusao)}</p>${tab(['Situação', 'Requisitos'], Object.entries(r.contagem).map(([c, n]) => [esc(ESTADOS[c].texto), n]))}
    <h3>Requisitos verificados e memória de cálculo</h3>${tab(['Componente', 'Requisito', 'Exigido', 'Efetivo', 'Situação', 'Memória', 'Fonte'], calc.map((q) => [esc(q.instanciaNome), nomeR(q), esc(exigido(q)), esc(efetivoTxt(q)), esc(ESTADOS[q.conformidade].texto), esc([...q.memoria, ...q.alertas, ...q.notas].join(' ')), esc(q.refs.slice(0, 2).join(', ')) + `, p. ${q.pagina}`]))}
    <h3>Pendências</h3>${tab(['Componente', 'Requisito', 'Exigido', 'Motivo', 'Fonte'], pend.map((q) => [esc(q.instanciaNome), nomeR(q), esc(exigido(q)), esc(q.faltam.length ? 'Falta informar: ' + q.faltam.map(nomeVar).join(', ') : q.notas[0] ?? q.memoria.at(-1) ?? ESTADOS[q.conformidade].texto), esc(q.refs[0]) + `, p. ${q.pagina}`]))}</section>`; };
  return `<article class="relatorio"><header><h1>AeroSim 154: relatório de simulação</h1><p>${esc(estado.A.aerodromo.nome || 'Aeródromo')}. Gerado em ${new Date().toLocaleString('pt-BR')}.</p><p class="aviso">${AVISO}</p><p>Base normativa: ${esc(norma.titulo)}, Emenda ${esc(norma.emenda)} (${esc(norma.resolucao)}). Arquivo ${esc(norma.nome)}, ${norma.paginas} páginas, SHA-256 <span class="hash">${norma.sha256}</span>.</p></header>
  ${cen('Cenário A', estado.A, analiseA, geoA, null)}
  ${iguais ? '<section><h2>Cenário B</h2><p>Igual ao Cenário A. Não há comparação a apresentar.</p></section>' : cen('Cenário B', estado.B, analiseB, geoB, destaque) + `<section><h2>Comparação</h2><h3>Parâmetros alterados</h3>${tab(['Componente', 'Parâmetro', 'Cenário A', 'Cenário B', 'Requisitos afetados'], k.parametros.map((d) => [esc(d.componente), esc(d.campo ? rotuloCampo(d.grupo, d.campo) : d.rotulo), esc(d.campo ? mostrarCampo(d.grupo, d.campo, d.antes, estado.A) : d.antes), esc(d.campo ? mostrarCampo(d.grupo, d.campo, d.depois, estado.B) : d.depois), d.afetados.length]))}
    <h3>Requisitos que mudaram (${mudou.length})</h3>${tab(['Componente', 'Requisito', 'A', 'B', 'Diferença', 'Efeito', 'Efetivo', 'Situação em B', 'Adequação', 'Justificativa', 'Fonte'], mudou.map((l) => [esc(l.instanciaNome), nomeR(l), esc(exigido(l.a)), esc(exigido(l.b)), l.diferenca == null ? '—' : esc(mostrar(l.diferenca)), esc(CATEGORIAS[l.categoria]), esc(efetivoTxt(l)), l.b ? esc(ESTADOS[l.b.conformidade].texto) : '—', esc(l.adequacao), esc(l.justificativa), esc(l.refs.slice(0, 2).join(', ')) + `, p. ${l.pagina}`]))}
    <p>${k.contagem.inalterado} requisitos permaneceram iguais. Redução de exigência não obriga a reduzir a infraestrutura existente.</p></section>`}
  <section><h2>Limitações</h2><ul><li>O relatório não declara conformidade integral: há requisitos sem regra automática, sem dado informado ou que dependem de avaliação técnica.</li><li>Não avalia capacidade do pavimento, desempenho de aeronaves nem superfícies limitadoras de obstáculos.</li><li>A planta usa a escala das dimensões informadas ou exigidas. Posições de ligações, pátios e auxílios são esquemáticas.</li><li>As notas da norma são informativas e os apêndices são orientação.</li></ul></section></article>`;
}
