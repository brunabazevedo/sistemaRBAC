// Inicialização, estado da tela e eventos.
import { criarMotor } from './motor/avaliador.js';
import { analisar } from './motor/conformidade.js';
import { comparar } from './motor/cenarios.js';
import { configVazia, exemplo, normalizar, inconsistencias, lerLocal, salvarLocal, novo, novoId, FICTICIAS, VERSAO } from './estado.js';
import { definicao } from './campos.js';
import { geometria, interagir, unir } from './visual/desenho.js';
import { PAGINAS, MENU } from './ui/paginas.js';
import { carregarSiglas } from './ui/componentes.js';
import { esc } from './ui/html.js';
import { csvResultados, csvComparacao, jsonCompleto, htmlRelatorio } from './exportacao/relatorio.js';
import { documentosExternos } from './dependencias.js';

const $ = (s, r = document) => r.querySelector(s);
const ui = { modo: 'efetiva', modoComp: 'norma', disp: 'sobrepor', camadas: {}, estado: '', verNA: false, categoria: 'mudou', parametro: '', consulta: 'texto', busca: '', secao: '', selecao: null, pista: null, todas: false };
let estado, motor, base, paragrafos, porRef, cobertura, controle; const vistas = {}; const abertos = new Map();

// Resultados em cache pela configuração
const cache = new Map();
function memo(nome, chave, fn) { const c = cache.get(nome); if (c?.chave === chave) return c.v; const v = fn(); cache.set(nome, { chave, v }); return v; }
const J = JSON.stringify;
const avaliar = (s) => memo('av' + s, J(estado[s]), () => { const avaliacao = motor.avaliar(estado[s]); return { avaliacao, analise: analisar(motor, estado[s], avaliacao) }; });
const comparacao = () => memo('cmp', J([estado.A, estado.B]), () => comparar(motor, estado.A, estado.B));
const naComp = () => rota().pagina === 'comparacao'; const modoAtual = () => (naComp() ? ui.modoComp : ui.modo);
const trocarModo = (m) => { ui[naComp() ? 'modoComp' : 'modo'] = m; ui.selecao = null; };
const geo = (s, modo = modoAtual()) => memo('geo' + s + modo, J(estado[s]), () => geometria(motor, estado[s], avaliar(s).avaliacao, modo));
function destaque() { const k = comparacao(); const so = ui.parametro && k.parametros.find((d) => d.caminho === ui.parametro)?.afetados; return new Set((so || k.linhas.filter((l) => l.categoria !== 'inalterado').map((l) => l.chave)).map((c) => c.split('|').slice(0, 2).join('|'))); }
const relatorio = () => htmlRelatorio({ estado, analiseA: avaliar('A').analise, analiseB: avaliar('B').analise, comparacao: comparacao(), norma: base.norma, geoA: geo('A', 'efetiva'), geoB: geo('B', 'efetiva'), motor, destaque: destaque() });

const rota = () => { const [p, q] = location.hash.slice(1).split('?'); return { pagina: PAGINAS[p] ? p : 'visao', params: new URLSearchParams(q ?? '') }; };

function contexto() {
  const s = estado.ativo; const { pagina, params } = rota();
  return { pagina, params, ui, estado, ativo: s, cfg: estado[s], ...avaliar(s), motor, base, paragrafos, porRef, cobertura, comparacao, destaque, relatorio, get geo() { return geo(s); }, get geoA() { return geo('A'); }, get geoB() { return geo('B'); } };
}

function render({ topo = false } = {}) {
  const x = contexto(); const foco = document.activeElement?.id; const sel = document.activeElement?.selectionStart; const y = scrollY;
  const main = $('#conteudo');
  main.innerHTML = PAGINAS[x.pagina](x);
  main.dataset.pagina = x.pagina;
  for (const d of main.querySelectorAll('details[data-chave]')) if (abertos.has(d.dataset.chave)) d.open = abertos.get(d.dataset.chave);
  document.querySelectorAll('#menu a').forEach((a) => { if (a.hash === '#' + x.pagina) { a.setAttribute('aria-current', 'page'); if (topo) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current'); });
  document.querySelectorAll('[data-cenario]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cenario === estado.ativo)));
  document.title = `${MENU.find(([k]) => k === x.pagina)[1]} | AeroSim 154`;
  const inc = inconsistencias(x.cfg); const av = $('#inconsistencias'); av.hidden = !inc.length; av.innerHTML = inc.length ? `<b>Confira os dados do Cenário ${estado.ativo}:</b><ul>${inc.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
  const tela = $('.tela', main); controle = null;
  if (tela) {
    const comp = x.pagina === 'comparacao'; const chave = x.pagina + (comp ? ui.disp : estado.ativo);
    const limites = comp ? unir(x.geoA.limites, x.geoB.limites) : x.geo.limites; const lk = J(limites);
    const g = vistas[chave]; const vistaInicial = g && g.lk === lk && g.larg === tela.clientWidth ? g.v : undefined;
    controle = interagir(tela, { limites, vistaInicial, aoMover: (v) => { vistas[chave] = { v, lk, larg: tela.clientWidth }; }, aoSelecionar: (id) => { if (comp) return; ui.selecao = id; render(); if (id && innerWidth < 1200) $('.selecao')?.scrollIntoView({ block: 'nearest' }); } });
    if (ui.selecao) tela.querySelector(`[data-f="${ui.selecao}"]`)?.classList.add('selecionado');
  }
  if (topo) { scrollTo(0, 0); } else { if (foco) { const e = document.getElementById(foco); if (e) { e.focus({ preventScroll: true }); if (sel != null && e.type !== 'number') try { e.setSelectionRange(sel, sel); } catch { /* campo sem seleção */ } } } scrollTo(0, y); }
}

let tAviso;
function avisar(t, erro = false) { const a = $('#aviso-acao'); a.textContent = t; a.className = erro ? 'erro' : ''; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, 6000); }

/** Aplica uma mudança no cenário ativo. Enquanto B for igual a A, B acompanha A. */
function mudar(fn, s = estado.ativo) {
  const juntos = s === 'A' && J(estado.A) === J(estado.B);
  const antes = J(estado[s]); const c = structuredClone(estado[s]); fn(c);
  if (J(c) === antes) return;
  estado[s] = c; if (juntos) estado.B = structuredClone(c);
  ui.selecao = null;
  if (!salvarLocal(estado) && !mudar.avisou) { mudar.avisou = true; avisar('O navegador não permitiu guardar os dados. Use "Salvar" para baixar a configuração.', true); }
}

function alvo(cfg, dono) { const [g, id] = dono.split('.'); return g === 'aerodromo' ? cfg.aerodromo : cfg[g].find((c) => c.id === id); }

function campoMudou(el) {
  const ps = el.dataset.campo.split('.'); const nome = ps.pop(); const dono = ps.join('.'); const d = definicao(ps[0], nome); let v = el.value;
  if (d.tipo === 'numero') {
    if (el.validity.badInput) { avisar(`${d.rotulo}: digite um número.`, true); return; }
    if (v !== '' && !d.negativo && Number(v) < 0) { avisar(`${d.rotulo}: use zero ou um valor positivo.`, true); render(); return; }
    if (v !== '' && d.inteiro && !Number.isInteger(Number(v))) { avisar(`${d.rotulo}: use um número inteiro.`, true); render(); return; }
    v = v === '' ? null : Number(v);
  } else if (d.tipo === 'sn') v = v === '' ? null : v === 'true';
  else if (d.tipo === 'lista') v = v === '' ? null : d.opcoes.find((o) => String(o[0]) === v)[0];
  else if (d.tipo === 'multi' || d.tipo === 'aeronaves') v = [...document.querySelectorAll(`[data-campo="${el.dataset.campo}"]:checked`)].map((c) => c.value);
  else if (d.tipo === 'texto') v = v.trim(); else v = v || null;
  mudar((c) => { alvo(c, dono)[nome] = v; }); render();
}

const outros = () => [estado[estado.ativo === 'A' ? 'B' : 'A']];
const SIM = {
  '4A': (c) => Object.assign(c.aerodromo, { codigoModo: 'manual', numeroManual: 4, letraManual: 'A' }),
  '4C': (c) => Object.assign(c.aerodromo, { codigoModo: 'manual', numeroManual: 4, letraManual: 'C' }),
  cat1: (c) => c.pistas.forEach((p) => { p.tipoPista = 'precisao_cat1'; }),
  incluir: (c) => c.aeronaves.push(novo('aeronaves', novoId(c, 'aeronaves'), FICTICIAS['4E'])),
  trocar: (c) => { const v = c.aeronaves[0]; if (!v) return SIM.incluir(c); trocar(c, v.id, FICTICIAS['4E']); },
  diurno: (c) => { c.aerodromo.usoNoturno = false; },
};
function trocar(c, id, dados) {
  const nid = novoId(c, 'aeronaves', [estado.A]); const i = c.aeronaves.findIndex((a) => a.id === id); if (i < 0) return;
  const raiz = estado.A.aeronaves.some((a) => a.id === id) ? id : c.aeronaves[i].substitui;
  c.aeronaves[i] = novo('aeronaves', nid, { ...dados, ...(raiz ? { substitui: raiz } : {}) });
  for (const g of ['pistas', 'taxis', 'patios']) c[g].forEach((x) => { x.aeronavesIds = (x.aeronavesIds ?? []).map((a) => (a === id ? nid : a)); });
}

function baixar(nome, texto, tipo) { const u = URL.createObjectURL(new Blob([texto], { type: tipo })); const a = document.createElement('a'); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
const trocarTudo = (A, B = structuredClone(A)) => { estado = { A, B, ativo: 'A' }; ui.selecao = ui.pista = null; ui.parametro = ''; salvarLocal(estado); render({ topo: true }); };
const rotulos = { pistas: 'Pista', taxis: 'Pista de táxi', patios: 'Pátio' };

const ACOES = {
  'modo-efetiva': () => trocarModo('efetiva'), 'modo-norma': () => trocarModo('norma'),
  'disp-sobrepor': () => { ui.disp = 'sobrepor'; }, 'disp-lado': () => { ui.disp = 'lado'; },
  'zoom-mais': () => { controle?.mais(); return false; }, 'zoom-menos': () => { controle?.menos(); return false; }, 'zoom-tudo': () => { controle?.tudo(); return false; },
  'limpar-selecao': () => { ui.selecao = null; },
  'aeronave-nova': () => mudar((c) => c.aeronaves.push(novo('aeronaves', novoId(c, 'aeronaves', outros()), { modelo: 'Nova aeronave' }))),
  'aeronave-remover': (b) => mudar((c) => { c.aeronaves = c.aeronaves.filter((a) => a.id !== b.dataset.id); for (const g of ['pistas', 'taxis', 'patios']) c[g].forEach((x) => { x.aeronavesIds = (x.aeronavesIds ?? []).filter((a) => a !== b.dataset.id); }); }),
  'aeronave-substituir': (b) => mudar((c) => trocar(c, b.dataset.id, { modelo: 'Aeronave substituta' })),
  'comp-novo': (b) => mudar((c) => { const g = b.dataset.grupo; const n = c[g].length + 1; c[g].push(novo(g, novoId(c, g, outros()), { nome: `${rotulos[g]} ${n}`, ...(g === 'pistas' ? { cab1: '', cab2: '' } : g === 'taxis' ? { pistaId: c.pistas[0]?.id ?? null } : {}) })); }),
  'comp-remover': (b) => mudar((c) => { const g = b.dataset.grupo, id = b.dataset.id; c[g] = c[g].filter((q) => q.id !== id); if (g === 'pistas') c.taxis.forEach((t) => { if (t.pistaId === id) t.pistaId = null; }); for (const k of Object.keys(c.verificacoes)) if (k.startsWith(id + '|')) delete c.verificacoes[k]; }),
  'copiar-ab': () => { estado.B = structuredClone(estado.A); ui.parametro = ''; salvarLocal(estado); avisar('Cenário B refeito como cópia do Cenário A.'); },
  'ativar-b': () => { estado.ativo = 'B'; salvarLocal(estado); location.hash = '#visao'; avisar('Você está editando o Cenário B.'); return false; },
  sim: (b) => { estado.B = structuredClone(estado.A); mudar(SIM[b.dataset.v], 'B'); ui.parametro = ''; ui.categoria = 'mudou'; ui.todas = false; },
  categoria: (b) => { ui.categoria = b.dataset.v; ui.todas = false; }, parametro: (b) => { ui.parametro = ui.parametro === b.dataset.v ? '' : b.dataset.v; },
  estado: (b) => { ui.estado = ui.estado === b.dataset.v ? '' : b.dataset.v; },
  consulta: (b) => { ui.consulta = b.dataset.v; ui.todas = false; if (rota().params.size) { location.hash = '#consulta'; return false; } }, 'limpar-ref': () => { if (rota().params.get('tabela')) ui.consulta = 'tabelas'; location.hash = '#consulta'; return false; },
  todas: () => { ui.todas = true; },
  imprimir: () => { $('#impressao').innerHTML = relatorio(); $('#impressao').querySelectorAll('svg').forEach((s) => { const w = s.viewBox.baseVal.width; s.style.setProperty('--u', w / 1000); s.querySelectorAll('.cota').forEach((c) => c.classList.toggle('curta', +c.dataset.l / (w / 1000) < +c.dataset.min)); }); print(); return false; },
  'csv-resultados': () => { baixar(`aerosim154-resultados-${estado.ativo}.csv`, csvResultados(avaliar(estado.ativo).analise, base.norma), 'text/csv;charset=utf-8'); return false; },
  'csv-comparacao': () => { baixar('aerosim154-comparacao.csv', csvComparacao(comparacao(), base.norma), 'text/csv;charset=utf-8'); return false; },
  'json-resultados': () => { baixar('aerosim154-resultados.json', jsonCompleto({ estado, analiseA: avaliar('A').analise, analiseB: avaliar('B').analise, comparacao: comparacao(), norma: base.norma }), 'application/json'); return false; },
  salvar: () => { baixar('aerosim154-cenarios.json', J({ aplicativo: 'AeroSim 154', versao: VERSAO, A: estado.A, B: estado.B }), 'application/json'); return false; },
  abrir: () => { $('#arquivo').click(); return false; },
  exemplo: () => { if (confirm('Carregar o exemplo substitui os dois cenários atuais. Continuar?')) trocarTudo(exemplo()); return false; },
  vazio: () => { if (confirm('Começar do zero apaga os dois cenários atuais. Continuar?')) trocarTudo(configVazia()); return false; },
};

function eventos() {
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cenario]'); if (c) { estado.ativo = c.dataset.cenario; ui.selecao = null; salvarLocal(estado); render(); return; }
    const b = e.target.closest('[data-acao]'); if (b && ACOES[b.dataset.acao]?.(b) !== false) render();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'arquivo') { abrirArquivo(el); return; }
    if (el.dataset.campo) campoMudou(el);
    else if (el.dataset.efetivo) { const t = el.value.trim(); const milhar = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t); const n = Number((milhar ? t.replace(/\./g, '') : t).replace(',', '.')); mudar((c) => { if (t === '') delete c.verificacoes[el.dataset.efetivo]; else c.verificacoes[el.dataset.efetivo] = Number.isNaN(n) ? t : n; }); render(); }
    else if (el.dataset.camadaOn) { ui.camadas[el.dataset.camadaOn] = el.checked; render(); }
    else if (el.dataset.uiAcao === 'aeronave-ficticia' && el.value) { mudar((c) => c.aeronaves.push(novo('aeronaves', novoId(c, 'aeronaves', outros()), FICTICIAS[el.value]))); render(); }
    else if (el.dataset.ui && el.dataset.ui !== 'busca') { ui[el.dataset.ui] = el.type === 'checkbox' ? el.checked : el.value; ui.todas = false; render(); }
  });
  let t; document.addEventListener('input', (e) => { if (e.target.dataset.ui !== 'busca') return; ui.busca = e.target.value; ui.todas = false; clearTimeout(t); t = setTimeout(() => { if (rota().params.size) { history.replaceState(null, '', '#consulta'); } render(); }, 250); });
  document.addEventListener('toggle', (e) => { const k = e.target.dataset?.chave; if (k && e.target.isConnected) abertos.set(k, e.target.open); }, true);
  addEventListener('hashchange', () => { ui.todas = false; render({ topo: true }); });
  let r, larg = innerWidth; addEventListener('resize', () => { if (innerWidth === larg) return; larg = innerWidth; clearTimeout(r); r = setTimeout(() => render(), 150); });
}

async function abrirArquivo(el) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  try { const x = JSON.parse(await f.text()); trocarTudo(normalizar(x.A ?? x), x.B ? normalizar(x.B) : undefined); avisar(`Arquivo ${f.name} aberto.`); }
  catch (e) { avisar(e instanceof SyntaxError ? 'Não foi possível ler o arquivo: ele não é um JSON válido.' : e.message, true); }
}

async function iniciar() {
  $('#menu').innerHTML = MENU.map(([k, t]) => `<a href="#${k}">${t}</a>`).join('');
  try {
    const ler = async (n) => { const r = await fetch(`dados/${n}.json`); if (!r.ok) throw new Error(`${n}.json (${r.status})`); return r.json(); };
    const [norma, abc, defg, tabelas, definicoes, apendices] = await Promise.all(['norma', 'requisitos-abc', 'requisitos-defg', 'tabelas-rbac154', 'definicoes', 'apendices'].map(ler));
    base = { norma, abc, defg, tabelas, definicoes, apendices };
    motor = criarMotor(base);
  } catch (e) { $('#conteudo').innerHTML = `<div class="bloco"><h1>A base normativa não foi carregada</h1><p>Abra o sistema por um servidor local (<code>npm start</code>), não pelo arquivo direto. Detalhe: ${esc(e.message)}.</p></div>`; return; }
  carregarSiglas(base.definicoes);
  const corpo = [...base.abc.paragrafos, ...base.defg.paragrafos]; const jaTem = new Set(corpo.map((p) => p.ref));
  paragrafos = [...corpo, ...base.definicoes.definicoes.filter((d) => !jaTem.has(d.ref)), ...base.apendices.itens]; porRef = new Map(paragrafos.map((p) => [p.ref, p]));
  cobertura = { trechos: corpo.length, externos: documentosExternos(paragrafos) };
  $('#versao').textContent = `RBAC nº 154, Emenda ${base.norma.emenda}`;
  const salvo = lerLocal(); const A = salvo?.A ?? exemplo(); estado = salvo ?? { A, B: structuredClone(A), ativo: 'A' };
  eventos(); render({ topo: true });
}
iniciar();
