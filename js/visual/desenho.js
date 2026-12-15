// Desenho SVG da geometria, com zoom, deslocamento e seleção. Uma unidade do SVG = 1 metro.
import { geometria, CAMADAS } from '../calculo/geometria.js';
import { esc } from '../ui/html.js';

const r2 = (v) => Math.round(v * 100) / 100;
const pts = (p) => p.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ');

function forma(f, destaque, fantasma) {
  const af = !fantasma && destaque && f.regras.some((r) => destaque.has(`${f.inst}|${r}`));
  const cl = `fm ${fantasma ? 'fantasma' : f.classe}${af ? ' afetado' : ''}`;
  const at = fantasma ? `class="${cl}"` : `class="${cl}" data-f="${f.id}"`;
  const t = fantasma ? '' : `<title>${esc(f.nome)}${f.origem ? '\n' + esc(f.origem) : ''}${f.esquematico ? '\nElemento esquemático' : ''}</title>`;
  if (f.tipo === 'ret') return `<rect ${at} x="${r2(f.x0)}" y="${r2(f.y0)}" width="${r2(f.x1 - f.x0)}" height="${r2(f.y1 - f.y0)}">${t}</rect>`;
  if (f.tipo === 'poli') return `<polygon ${at} points="${pts(f.pontos)}">${t}</polygon>`;
  if (f.tipo === 'linha') return `<polyline ${at} points="${pts(f.pontos)}">${t}</polyline>`;
  if (f.tipo === 'luzes') return `<path ${at} d="${f.pontos.map(([x, y]) => `M${r2(x)} ${r2(y)}h0`).join('')}">${t}</path>`;
  if (f.tipo === 'texto') return `<text ${at} transform="translate(${r2(f.x)} ${r2(f.y)}) rotate(${f.rot})" font-size="${r2(f.tam)}" dy="0.35em">${esc(f.t)}${t}</text>`;
  if (f.tipo === 'marca') return `<path ${at} d="M${r2(f.x)} ${r2(f.y)}h0">${t}</path>`;
  return '';
}

function cotaSvg(c) {
  const v = Math.abs(c.x1 - c.x2) < 1e-6; const L = Math.hypot(c.x2 - c.x1, c.y2 - c.y1);
  const mx = (c.x1 + c.x2) / 2, my = (c.y1 + c.y2) / 2;
  return `<g class="cota" data-l="${r2(L)}" data-min="${v ? 18 : Math.round(c.texto.length * 6.6)}"><line x1="${r2(c.x1)}" y1="${r2(c.y1)}" x2="${r2(c.x2)}" y2="${r2(c.y2)}"/><path d="M${r2(c.x1)} ${r2(c.y1)}h0M${r2(c.x2)} ${r2(c.y2)}h0"/><text x="${r2(mx)}" y="${r2(my)}" ${v ? 'dx="0.4em" dy="0.35em"' : `dy="${c.baixo ? 1.15 : -0.35}em" text-anchor="middle"`}>${esc(c.texto)}</text></g>`;
}

/** SVG completo em texto. Usado na tela e no relatório. */
export function svg(g, { camadas, destaque, fantasma, rotulo = 'Planta do aeródromo', vista } = {}) {
  const on = (k) => !camadas || camadas[k] !== false;
  const v = vista ?? enquadrar(g.limites);
  const corpo = Object.keys(CAMADAS).filter((k) => k !== 'cotas' && on(k)).map((k) => `<g data-camada="${k}">${g.formas.filter((f) => f.camada === k).map((f) => forma(f, destaque)).join('')}</g>`).join('');
  const assin = (f) => JSON.stringify([f.classe, f.x0, f.y0, f.x1, f.y1, f.pontos]); const iguais = new Set(fantasma ? g.formas.map(assin) : []);
  const sombra = fantasma ? `<g>${fantasma.formas.filter((f) => ['areas', 'pavimento'].includes(f.camada) && on(f.camada) && !iguais.has(assin(f))).map((f) => forma(f, null, true)).join('')}</g>` : '';
  return `<svg class="planta" role="img" aria-label="${esc(rotulo)}" viewBox="${[v.x, v.y, v.w, v.h].map(r2).join(' ')}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${corpo}${sombra}${on('cotas') ? `<g data-camada="cotas">${g.cotas.map(cotaSvg).join('')}</g>` : ''}</svg>`;
}

export function enquadrar(l, razao = null) {
  const m = Math.max(40, l.w * 0.055); let { x, y, w, h } = { x: l.x - m, y: l.y - m, w: l.w + 2 * m, h: l.h + 2 * m };
  if (razao) { if (w / h < razao) { const n = h * razao; x -= (n - w) / 2; w = n; } else { const n = w / razao; y -= (n - h) / 2; h = n; } }
  return { x, y, w, h };
}
export const unir = (a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };

/** Liga zoom, deslocamento e seleção a um ou mais SVGs, todos na mesma escala. */
export function interagir(caixa, { limites, aoSelecionar, vistaInicial, aoMover }) {
  const svgs = [...caixa.querySelectorAll('svg.planta')]; if (!svgs.length) return null;
  if (!caixa.querySelector('.par')) svgs[0].style.height = `${Math.round(Math.min(Math.max(300, caixa.clientWidth * ((limites.h * 1.15) / limites.w) + 80), Math.max(320, innerHeight * 0.6)))}px`;
  const razao = () => { const r = svgs[0].getBoundingClientRect(); return r.width && r.height ? r.width / r.height : 2; };
  let v = vistaInicial ?? enquadrar(limites, razao());
  const aplicar = () => {
    const larg = svgs[0].getBoundingClientRect().width || 800; const u = v.w / larg;
    for (const s of svgs) {
      s.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`); s.style.setProperty('--u', u);
      s.querySelectorAll('.cota').forEach((c) => c.classList.toggle('curta', +c.dataset.l / u < +c.dataset.min));
    }
    const esc_ = caixa.querySelector('[data-escala]');
    if (esc_) { const alvo = 110 * u; const p = 10 ** Math.floor(Math.log10(alvo)); const n = [1, 2, 5, 10].map((k) => k * p).filter((k) => k <= alvo * 1.3).at(-1); esc_.style.width = n / u + 'px'; esc_.textContent = n.toLocaleString('pt-BR') + ' m'; }
    aoMover?.(v);
  };
  const zoom = (f, cx = v.x + v.w / 2, cy = v.y + v.h / 2) => { const w = Math.min(Math.max(v.w * f, 30), limites.w * 8 + 500), k = w / v.w; v = { x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k, w, h: v.h * k }; aplicar(); };
  for (const s of svgs) {
    const ponto = (e) => { const r = s.getBoundingClientRect(); return [v.x + ((e.clientX - r.left) / r.width) * v.w, v.y + ((e.clientY - r.top) / r.height) * v.h]; };
    s.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, ...ponto(e)); }, { passive: false });
    const dedos = new Map(); let moveu = 0;
    s.addEventListener('pointerdown', (e) => { if (!dedos.size) moveu = 0; dedos.set(e.pointerId, [e.clientX, e.clientY]); });
    s.addEventListener('pointermove', (e) => {
      const a = dedos.get(e.pointerId); if (!a) return;
      const u = v.w / s.getBoundingClientRect().width;
      if (dedos.size === 1) { const dx = e.clientX - a[0], dy = e.clientY - a[1]; moveu += Math.abs(dx) + Math.abs(dy); if (moveu > 4) { if (!s.hasPointerCapture(e.pointerId)) s.setPointerCapture(e.pointerId); v = { ...v, x: v.x - dx * u, y: v.y - dy * u }; aplicar(); } }
      else { const o = [...dedos].find(([k]) => k !== e.pointerId)[1]; const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); moveu = 99; if (d0 && d1) zoom(d0 / d1, ...ponto({ clientX: (e.clientX + o[0]) / 2, clientY: (e.clientY + o[1]) / 2 })); }
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
    });
    const fim = (e) => dedos.delete(e.pointerId); s.addEventListener('pointerup', fim); s.addEventListener('pointercancel', fim); s.addEventListener('pointerleave', fim);
    s.addEventListener('click', (e) => { if (moveu > 4) return; const f = e.target.closest('[data-f]'); aoSelecionar?.(f?.dataset.f ?? null, s); });
  }
  aplicar();
  return { mais: () => zoom(1 / 1.4), menos: () => zoom(1.4), tudo: () => { v = enquadrar(limites, razao()); aplicar(); } };
}

export { geometria, CAMADAS };
