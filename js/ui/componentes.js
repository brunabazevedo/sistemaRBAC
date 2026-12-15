// Blocos de interface reutilizados pelas páginas. Todos devolvem HTML em texto.
import { esc } from './html.js';
import { CAMPOS, definicao, rotuloCampo } from '../campos.js';
import { ROTULOS } from '../motor/aplicabilidade.js';
import { ESTADOS, temCampoProprio } from '../motor/conformidade.js';
import { mostrar } from '../motor/avaliador.js';
import { CAMADAS } from '../calculo/geometria.js';

export const TRI = [['', 'Não informado'], ['true', 'Sim'], ['false', 'Não']];
const opt = (lista, v) => lista.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('');

/** Um campo do formulário. `dono` é o caminho do objeto: "aerodromo" ou "pistas.p1". */
export function campo(d, obj, dono, cfg) {
  const nome = `${dono}.${d.campo}`; const v = obj[d.campo]; const id = 'c-' + nome.replace(/\./g, '-');
  const at = `id="${id}" data-campo="${nome}"`; let e;
  if (d.tipo === 'numero') e = `<span class="com-un"><input ${at} type="number" inputmode="decimal" step="${d.inteiro ? 1 : 'any'}"${d.negativo ? '' : ' min="0"'} value="${v ?? ''}" placeholder="não informado">${d.un ? `<i>${esc(d.un)}</i>` : ''}</span>`;
  else if (d.tipo === 'sn') e = `<select ${at}>${opt(TRI, v)}</select>`;
  else if (d.tipo === 'lista') e = `<select ${at}>${opt([['', 'Não informado'], ...d.opcoes], v)}</select>`;
  else if (d.tipo === 'pista') e = `<select ${at}>${opt([['', 'Não informada'], ...cfg.pistas.map((p) => [p.id, p.nome])], v)}</select>`;
  else if (d.tipo === 'data') e = `<input ${at} type="date" value="${esc(v ?? '')}">`;
  else if (d.tipo === 'multi' || d.tipo === 'aeronaves') {
    const os = d.tipo === 'multi' ? d.opcoes : cfg.aeronaves.map((a) => [a.id, a.modelo || a.id]);
    return `<fieldset class="campo multi"><legend>${esc(d.rotulo)}</legend>${os.map(([k, t]) => `<label><input type="checkbox" data-campo="${nome}" id="${id}-${esc(k)}" value="${esc(k)}"${(v ?? []).includes(k) ? ' checked' : ''}> ${esc(t)}</label>`).join('') || '<small>Nenhuma aeronave cadastrada.</small>'}${d.ajuda ? `<small>${esc(d.ajuda)}</small>` : ''}</fieldset>`;
  } else e = `<input ${at} type="text" value="${esc(v ?? '')}">`;
  return `<div class="campo"><label for="${id}">${esc(d.rotulo)}</label>${e}${d.ajuda ? `<small>${esc(d.ajuda)}</small>` : ''}</div>`;
}

/** Formulário por grupos. `grupos` filtra pelos títulos; `abertos` lista os que iniciam abertos. */
export function formulario(tipo, obj, dono, cfg, { grupos, abertos = 1 } = {}) {
  return CAMPOS[tipo].filter(([t]) => !grupos || grupos.includes(t)).map(([t, cs], i) => {
    const vis = cs.filter((d) => !d.quando || d.quando(obj, cfg)); if (!vis.length) return '';
    const faltam = vis.filter((d) => obj[d.campo] == null || obj[d.campo] === '').length;
    return `<details class="grupo" data-chave="g-${dono}-${esc(t)}"${i < abertos ? ' open' : ''}><summary>${esc(t)}${faltam ? `<span class="nota">${faltam} sem informação</span>` : ''}</summary><div class="campos">${vis.map((d) => campo(d, obj, dono, cfg)).join('')}</div></details>`;
  }).join('');
}

export const selo = (k) => `<span class="selo ${ESTADOS[k].cor}">${esc(ESTADOS[k].texto)}</span>`;
export const nomeVar = (k) => ROTULOS[k] ?? ['aerodromo', 'pista', 'taxi', 'patio', 'aeronave'].map((g) => definicao(g, k)?.rotulo?.toLowerCase()).find(Boolean) ?? rotuloCampo('pista', k);
export const linkRef = (r) => `<a href="#consulta?ref=${encodeURIComponent(r)}">${esc(r)}</a>`;

/** Valor exigido, por extenso. */
export function exigido(r) {
  if (!r) return '—';
  if (r.estado === 'nao_aplicavel') return 'não se aplica'; if (r.estado === 'insuficiente') return 'indeterminado';
  if (r.estado === 'nao_especificada') return 'não especificado'; if (r.estado === 'avaliacao') return 'avaliação técnica';
  if (r.operador === 'aplicavel') return 'obrigatório';
  const un = r.unidade && !String(r.valor).endsWith(r.unidade) ? ' ' + r.unidade : ''; const v = r.valor;
  if (Array.isArray(v)) return (r.operador === 'intervalo' && v.length === 2 ? `${mostrar(v[0])} a ${mostrar(v[1])}` : r.operador === 'opcoes' ? v.map(mostrar).join(' ou ') : v.map(mostrar).join('; ')) + un;
  const pre = { min: 'mín. ', max: 'máx. ', aproximado: 'cerca de ', 'a partir de': 'a partir de ' }[r.operador] ?? '';
  return (typeof v === 'number' ? pre : '') + mostrar(v) + un;
}

export function efetivoTxt(r) { return r.efetivo == null ? '—' : mostrar(r.efetivo) + (typeof r.efetivo === 'number' && r.unidade ? ' ' + r.unidade : ''); }

function campoEfetivo(r) {
  if (temCampoProprio(r)) return `<span class="num">${esc(efetivoTxt(r))}</span>`;
  if (r.estado !== 'calculado' || r.informativo) return '—';
  const at = `data-efetivo="${esc(r.chave)}" id="e-${esc(r.chave)}" aria-label="Valor efetivo: ${esc(r.elemento)}, ${esc(r.grandeza)}"`;
  if (r.operador === 'aplicavel') return `<select ${at}>${opt([['', '—'], ['sim', 'existe'], ['não', 'não existe']], r.efetivo)}</select>`;
  return `<input ${at} type="text" inputmode="decimal" value="${esc(r.efetivo == null ? '' : mostrar(r.efetivo))}" placeholder="informar">`;
}

/** Tabela de requisitos agrupada por elemento. */
export function requisitos(lista, { verNA = false, estado = '', chave = 'req', vazioTxt = 'Nenhum requisito neste filtro.' } = {}) {
  const vis = lista.filter((r) => (estado ? r.conformidade === estado : verNA || r.conformidade !== 'nao_aplicavel' || r.estado !== 'nao_aplicavel'));
  if (!vis.length) return `<p class="vazio">${esc(vazioTxt)}</p>`;
  const g = new Map(); for (const r of vis) { const k = r.elemento; if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
  return [...g].map(([el, rs]) => {
    const cont = {}; rs.forEach((r) => { cont[r.conformidade] = (cont[r.conformidade] ?? 0) + 1; });
    return `<details class="elemento" data-chave="${chave}-${esc(rs[0].instancia)}-${esc(el)}"${cont.nao_atende ? ' open' : ''}><summary><b>${siglas(el)}</b><span class="pontos">${Object.entries(cont).map(([k, n]) => `<span class="selo ${ESTADOS[k].cor}" title="${esc(ESTADOS[k].texto)}">${n} ${esc(CURTO[k])}</span>`).join('')}</span></summary>
    <div class="rolar"><table class="req"><thead><tr><th>Requisito</th><th>Exigido</th><th>Efetivo</th><th>Situação</th><th>Fonte</th></tr></thead><tbody>${rs.map(linhaReq).join('')}</tbody></table></div></details>`;
  }).join('');
}
export const CURTO = { atende: 'atende', nao_atende: 'não atende', transitorio: 'transitório', avaliacao: 'avaliar', nao_especificada: 'não especificado', insuficiente: 'sem dados', nao_aplicavel: 'não se aplica', nao_implementado: 'não implementado' };

function linhaReq(r) {
  const extra = [];
  if (r.faltam?.length) extra.push(`<p><b>Falta informar:</b> ${r.faltam.map((k) => esc(nomeVar(k))).join(', ')}.</p>`);
  if (r.memoria?.length) extra.push(`<p><b>Cálculo:</b> ${r.memoria.map(esc).join(' ')}</p>`);
  for (const a of [...(r.alertas ?? []), ...(r.notas ?? [])]) extra.push(`<p class="alerta">${esc(a)}</p>`);
  for (const o of r.observacoes ?? []) extra.push(`<p><b>Observação:</b> ${esc(o)}</p>`);
  if (r.orientacao) extra.push(`<p><b>Natureza:</b> ${esc(r.orientacao)}.</p>`);
  return `<tr><td><details class="memoria" data-chave="m-${esc(r.chave)}"><summary>${esc(r.grandeza)}${r.variante ? `<small>${esc(r.variante)}</small>` : ''}</summary>${extra.join('')}<p class="id">${r.regraId}</p></details></td><td class="num">${esc(exigido(r))}</td><td>${campoEfetivo(r)}</td><td>${selo(r.conformidade)}</td><td class="fonte">${r.refs.slice(0, 2).map(linkRef).join('<br>')}${r.tabela ? `<br><a href="#consulta?tabela=${esc(r.tabela)}">Tabela ${esc(r.tabela)}</a>` : ''}<small>p. ${r.pagina ?? '?'}</small></td></tr>`;
}

export function contagem(lista) { const n = {}; for (const r of lista) n[r.conformidade] = (n[r.conformidade] ?? 0) + 1; return n; }
export function barra(n) {
  const ks = Object.keys(ESTADOS).filter((k) => n[k]); const t = ks.reduce((a, k) => a + n[k], 0) || 1;
  return `<div class="barra" role="img" aria-label="${ks.map((k) => `${n[k]} ${ESTADOS[k].texto}`).join(', ')}">${ks.map((k) => `<span class="${ESTADOS[k].cor}" style="flex:${n[k] / t}" title="${esc(ESTADOS[k].texto)}: ${n[k]}"></span>`).join('')}</div>`;
}

/** Moldura do desenho com controles. O SVG entra em `dentro`. */
export function molduraDesenho(dentro, ui, { comparar = false, alto = false } = {}) {
  const modo = comparar ? ui.modoComp : ui.modo;
  const b = (a, t, x = '') => `<button type="button" data-acao="${a}" ${x}>${t}</button>`;
  return `<section class="desenho${alto ? ' alto' : ''}" aria-label="Representação gráfica"><div class="ferramentas">
    <div class="segmento" role="group" aria-label="Dimensões desenhadas">${b('modo-efetiva', 'Dimensões efetivas', `aria-pressed="${modo === 'efetiva'}"`)}${b('modo-norma', 'Mínimos da norma', `aria-pressed="${modo === 'norma'}"`)}</div>
    ${comparar ? `<div class="segmento" role="group" aria-label="Forma de comparação">${b('disp-sobrepor', 'Sobrepostos', `aria-pressed="${ui.disp === 'sobrepor'}"`)}${b('disp-lado', 'Separados', `aria-pressed="${ui.disp === 'lado'}"`)}</div>` : ''}
    <details class="camadas" data-chave="camadas"><summary>Camadas</summary><div>${Object.entries(CAMADAS).map(([k, t]) => `<label><input type="checkbox" data-camada-on="${k}"${ui.camadas[k] !== false ? ' checked' : ''}> ${esc(t)}</label>`).join('')}</div></details>
    <div class="segmento zoom" role="group" aria-label="Zoom">${b('zoom-menos', '−', 'aria-label="Afastar"')}${b('zoom-mais', '+', 'aria-label="Aproximar"')}${b('zoom-tudo', 'Ver tudo')}</div></div>
    <div class="tela">${dentro}<div class="escala" data-escala></div></div></section>`;
}
export const legenda = () => `<ul class="legenda">${[['pista', 'Pista'], ['taxi', 'Pista de táxi'], ['patio', 'Pátio'], ['acostamento', 'Acostamento'], ['stopway', 'Stopway'], ['faixa', 'Faixa de pista ou táxi'], ['preparada', 'Faixa preparada ou nivelada'], ['resa', 'RESA'], ['clearway', 'Clearway'], ['afetado', 'Afetado pela mudança']].map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join('')}</ul>`;
export function faltasDesenho(g, cfg) {
  const nome = (id) => [...cfg.pistas, ...cfg.taxis, ...cfg.patios].find((x) => x.id === id)?.nome ?? 'Aeródromo';
  return `<details class="grupo" data-chave="faltas"${g.faltas.length ? ' open' : ''}><summary>Não representado no desenho<span class="nota">${g.faltas.length}</span></summary>${g.faltas.length ? `<ul class="lista">${g.faltas.map((f) => `<li><b>${esc(nome(f.inst))}</b>: ${esc(f.nome)} (${esc(f.motivo)}).</li>`).join('')}</ul>` : '<p class="vazio">Todos os componentes configurados foram desenhados.</p>'}<p class="nota">Elementos esquemáticos têm escala ou posição aproximada. Passe o cursor sobre cada um para ver a origem da dimensão.</p></details>`;
}

// Siglas e termos com explicação ao passar o cursor
let termos = [];
export function carregarSiglas(defs) { termos = defs.siglas.filter((s) => s.sigla.length > 2 || ['CAT'].includes(s.sigla)).map((s) => [s.sigla, s.significado]).sort((a, b) => b[0].length - a[0].length); termos.push(['Clearway', 'Zona desimpedida'], ['Stopway', 'Zona de parada']); }
export function siglas(t) {
  if (!termos.length) return esc(t);
  const re = new RegExp(`(?<![\\wÀ-ú-])(${termos.map(([s]) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')})(?![\\wÀ-ú])`, 'g');
  return esc(t).replace(re, (m) => { const d = termos.find(([s]) => s === m); return d ? `<abbr title="${esc(d[1])}">${m}</abbr>` : m; });
}
