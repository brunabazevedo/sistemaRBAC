// Geometria em planta, em metros. Função pura: configuração + resultados do motor -> formas, cotas e lista do que não dá para desenhar.
// Eixo x: ao longo da Pista 1, a partir da extremidade da cabeceira 1. Eixo y: positivo para baixo (lado da táxi e do pátio).
// Dimensões vêm da configuração ou do motor. O que a norma e a configuração não definem (posição de ligações, por exemplo) é marcado como esquemático.

export const CAMADAS = { areas: 'Faixas e áreas de segurança', pavimento: 'Pavimentos', sinalizacao: 'Sinalização horizontal', luzes: 'Luzes e auxílios', placas: 'Sinalização vertical', aeronaves: 'Aeronaves', cotas: 'Cotas' };

const primeiro = (v) => (Array.isArray(v) ? v[0] : v);

export function geometria(motor, cfg, avaliacao, modo = 'efetiva') {
  const formas = [], cotas = [], faltas = [];
  const porRegra = new Map();
  for (const r of avaliacao.resultados) { const k = `${r.instancia}|${r.regraId}`; if (!porRegra.has(k)) porRegra.set(k, []); porRegra.get(k).push(r); }
  const regra = new Map(motor.regras.map((r) => [r.id, r]));

  const achar = (inst, rid, filtro) => (porRegra.get(`${inst}|${rid}`) ?? []).find((r) => !filtro || filtro.test(r.variante ?? ''));
  const req = (inst, rid, filtro) => { const r = achar(inst, rid, filtro); const v = r?.estado === 'calculado' ? primeiro(r.valor) : null; return typeof v === 'number' ? v : null; };
  const base = (rid, i = 0) => regra.get(rid).casos[i].valor; // constante do texto, independe da configuração
  const exigido = (inst, rid, filtro) => achar(inst, rid, filtro)?.estado === 'calculado';
  const mostra = (inst, rid, instalado, filtro) => (modo === 'norma' ? exigido(inst, rid, filtro) : instalado === true || (instalado == null && exigido(inst, rid, filtro)));

  /** Dimensão a desenhar e de onde ela veio. */
  function dim(inst, nome, efetivo, rid, filtro) {
    const q = req(inst, rid, filtro);
    if (modo === 'norma') { if (q != null) return { v: q, origem: 'mínimo normativo' }; if (efetivo != null) return { v: efetivo, origem: 'valor efetivo (sem mínimo calculado)' }; }
    else { if (efetivo != null) return { v: efetivo, origem: 'valor efetivo' }; if (q != null) return { v: q, origem: 'mínimo normativo (valor efetivo não informado)' }; }
    const r = achar(inst, rid, filtro);
    if (r && r.estado !== 'nao_aplicavel') faltas.push({ inst, nome, motivo: r.estado === 'nao_especificada' ? 'combinação não especificada na norma' : r.estado === 'avaliacao' ? 'exige avaliação técnica' : 'dados insuficientes' });
    return null;
  }
  const falta = (inst, nome, motivo) => faltas.push({ inst, nome, motivo });
  const add = (f) => { formas.push({ regras: [], ...f, id: `f${formas.length}` }); };
  const ret = (inst, nome, classe, camada, regras, x0, y0, x1, y1, x = {}) => add({ tipo: 'ret', inst, nome, classe, camada, regras, x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), ...x });
  const luz = (inst, nome, cor, regras, pontos, x = {}) => { if (pontos.length) add({ tipo: 'luzes', inst, nome, classe: 'luz-' + cor, camada: 'luzes', regras, pontos, ...x }); };
  const cota = (inst, x1, y1, x2, y2, texto, rid, baixo) => cotas.push({ inst, x1, y1, x2, y2, texto, regras: rid ? [rid] : [], baixo });
  const m = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' m';

  let oy = 0; const pistas = new Map();
  cfg.pistas.forEach((p, i) => {
    const id = p.id; const c = avaliacao.contextos[id];
    if (i > 0) {
      const d = dim(id, 'Distância entre pistas paralelas', p.distanciaParalelaM, c.instrumento ? 'R-012' : 'R-011');
      const y0 = oy; oy -= d?.v ?? 400;
      if (!d) falta(id, 'Posição da pista', 'posição relativa às outras pistas não definida: desenhada paralela, a 400 m, só como esquema');
      else if (p.paralelaSimultanea) cota(id, -130, y0, -130, oy, `${m(d.v)} entre eixos`, c.instrumento ? 'R-012' : 'R-011');
    }
    const lado = i === 0 ? 1 : -1; pistas.set(id, { oy, lado });
    if (p.comprimentoM == null || p.comprimentoM <= 0) { falta(id, 'Pista e áreas associadas', 'comprimento físico não informado (a norma não o define pelo código)'); return; }
    const L = p.comprimentoM, Y = (y) => oy + y;
    const larg = dim(id, 'Largura da pista', p.larguraM, 'R-009');
    const d1 = p.desloc1M ?? 0, d2 = p.desloc2M ?? 0, s1 = p.stopway1M ?? 0, s2 = p.stopway2M ?? 0;
    const cab = [[p.cab1 || '1', (d) => d1 + d, d1, s1, 1], [p.cab2 || '2', (d) => L - d2 - d, d2, s2, -1]];
    const rotCab = (n) => new RegExp(`^cabeceira ${String(n).replace(/[^\w]/g, '.')}`);

    // Áreas
    const ext = dim(id, 'Extensão da faixa de pista', p.faixaExtensaoM, 'R-021'); const semi = dim(id, 'Semilargura da faixa de pista', p.faixaSemilarguraM, 'R-022');
    const x0 = ext ? -s1 - ext.v : null, x1 = ext ? L + s2 + ext.v : null;
    for (const [n, d, sinal, ini, campo] of [[1, p.clearway1M, -1, 0, 'stopway1M'], [2, p.clearway2M, 1, L, 'stopway2M']]) if (d > 0) {
      const w = dim(id, 'Semilargura da clearway', p.clearwaySemilarguraM, 'R-033');
      if (w) { ret(id, `Clearway além da cabeceira ${cab[n - 1][0]}`, 'clearway', 'areas', ['R-032', 'R-033'], ini, Y(-w.v), ini + sinal * d, Y(w.v), { origem: w.origem }); cota(id, ini, Y(-w.v - 45), ini + sinal * d, Y(-w.v - 45), `clearway ${m(d)}`, 'R-032'); }
    }
    if (ext && semi) {
      ret(id, 'Faixa de pista', 'faixa', 'areas', ['R-021', 'R-022', 'R-023', 'R-024', 'R-025'], x0, Y(-semi.v), x1, Y(semi.v), { origem: semi.origem });
      cota(id, L * 0.14, Y(0), L * 0.14, Y(-semi.v), `faixa ${m(semi.v)}`, 'R-022'); cota(id, L + s2, Y(semi.v * 0.8), x1, Y(semi.v * 0.8), m(ext.v), 'R-021', true);
      const prep = dim(id, 'Faixa preparada', p.faixaPreparadaM, 'R-026');
      if (prep) { ret(id, 'Faixa preparada (área nivelada)', 'preparada', 'areas', ['R-026', 'R-027', 'R-028'], x0, Y(-prep.v), x1, Y(prep.v), { origem: prep.origem }); cota(id, L * 0.3, Y(0), L * 0.3, Y(-prep.v), `preparada ${m(prep.v)}`, 'R-026'); }
      const rw = dim(id, 'Largura da RESA', p.resaLarguraM, 'R-030');
      [[p.resa1M, x0, -1, 0], [p.resa2M, x1, 1, 1]].forEach(([e, x, sn, k]) => {
        const rc = dim(id, `Comprimento da RESA ${cab[k][0]}`, e, 'R-029');
        if (rc && rw && rc.v > 0) { ret(id, `RESA da cabeceira ${cab[k][0]}`, 'resa', 'areas', ['R-029', 'R-030', 'R-031'], x, Y(-rw.v / 2), x + sn * rc.v, Y(rw.v / 2), { origem: rc.origem });
          cota(id, x, Y(rw.v / 2 + 14), x + sn * rc.v, Y(rw.v / 2 + 14), `RESA ${m(rc.v)}`, 'R-029', true); cota(id, x + sn * rc.v * 0.75, Y(-rw.v / 2), x + sn * rc.v * 0.75, Y(rw.v / 2), m(rw.v), 'R-030'); }
      });
    }
    if (!larg) { falta(id, 'Pista e sinalização', 'largura da pista não determinada'); return; }
    const W = larg.v, h = W / 2;

    // Pavimento
    const sw = s1 || s2 ? dim(id, 'Largura da stopway', p.stopwayLarguraM, 'R-034') : null;
    if (sw) for (const [s, ini, sn, k] of [[s1, 0, -1, 0], [s2, L, 1, 1]]) if (s > 0) { ret(id, `Stopway além da cabeceira ${cab[k][0]}`, 'stopway', 'pavimento', ['R-034'], ini, Y(-sw.v / 2), ini + sn * s, Y(sw.v / 2), { origem: sw.origem }); cota(id, ini, Y(sw.v / 2 + 10), ini + sn * s, Y(sw.v / 2 + 10), `stopway ${m(s)}`, 'R-034', true); }
    const total = req(id, 'R-015'); const ac = modo === 'norma' ? (exigido(id, 'R-014') && total != null ? Math.max(0, (total - W) / 2) : 0) : p.acostamentoM ?? (exigido(id, 'R-014') && total != null ? Math.max(0, (total - W) / 2) : 0);
    if (ac > 0) { ret(id, 'Acostamento da pista', 'acostamento', 'pavimento', ['R-014', 'R-015', 'R-016'], 0, Y(-h - ac), L, Y(h + ac), { origem: modo === 'norma' ? 'mínimo normativo' : p.acostamentoM != null ? 'valor efetivo' : 'mínimo normativo' }); }
    ret(id, 'Pista de pouso e decolagem', p.pavimentada === false ? 'pista terra' : 'pista', 'pavimento', ['R-009', 'R-010'], 0, Y(-h), L, Y(h), { origem: larg.origem });
    const yc = -Math.max(h + ac, semi?.v ?? 0) - 20; cota(id, 0, Y(yc), L, Y(yc), `${p.nome}: ${m(L)}`); cota(id, L * 0.42, Y(-h), L * 0.42, Y(h), m(W), 'R-009');
    if (p.areaDeGiro || exigido(id, 'R-018')) ret(id, 'Área de giro', 'pista', 'pavimento', ['R-018', 'R-019', 'R-020'], L - W * 1.6, Y(-lado * h), L, Y(-lado * (h + W * 0.7)), { esquematico: true, origem: 'esquemático: a norma define o afastamento das rodas, não o contorno' });
    if (p.areaAnteriorPavimentada && p.comprimentoAreaAnteriorM > 0) ret(id, 'Área pavimentada anterior à cabeceira', 'stopway', 'pavimento', ['R-267', 'R-268'].filter((x) => regra.has(x)), 0, Y(-h), -p.comprimentoAreaAnteriorM, Y(h), { esquematico: true, origem: 'desenhada na cabeceira 1 só como esquema' });

    // Sinalização horizontal
    const sin = (nome, regras, x0_, y0_, x1_, y1_, x = {}) => ret(id, nome, 'branca', 'sinalizacao', regras, x0_, Y(y0_), x1_, Y(y1_), x);
    let fimCab = 0;
    for (const [n, X, d, , dir] of cab) {
      let a = 0;
      if (mostra(id, 'R-066', p.temCabeceiraHorizontal)) {
        const q = req(id, 'R-068'), lim = req(id, 'R-069'), g = req(id, 'R-067'), co = req(id, 'R-070'), wf = req(id, 'R-071');
        if (q != null && lim != null && g != null && co != null && wf != null) {
          const w = Math.min(wf, lim / q); // até o limite lateral, com vão central dobrado
          for (let k = 0; k < q / 2; k++) for (const s of [1, -1]) sin(`Sinalização de cabeceira ${n}`, ['R-066', 'R-067', 'R-068', 'R-069', 'R-070', 'R-071'], X(g), s * (w + 2 * w * k), X(g + co), s * (2 * w + 2 * w * k));
          a = g + co;
        } else falta(id, `Sinalização de cabeceira ${n}`, achar(id, 'R-068')?.estado === 'nao_especificada' ? 'a Tabela D-1 não traz esta largura de pista' : 'dados insuficientes');
      }
      if (mostra(id, 'R-061', p.temDesignacao)) { add({ tipo: 'texto', inst: id, nome: `Designação ${n}`, classe: 'designacao', camada: 'sinalizacao', regras: ['R-061'], x: X(a + 24), y: Y(0), t: String(n), tam: Math.min(18, W * 0.5), rot: dir === 1 ? 90 : -90, esquematico: true, origem: 'posição e tamanho esquemáticos' }); a += 40; }
      fimCab = Math.max(fimCab, a);
      if (d > 0) {
        if (exigido(id, 'R-073')) sin('Faixa transversal de cabeceira', ['R-073', 'R-074'], X(0), -h, X(req(id, 'R-074') ?? 1.8), h);
        if (exigido(id, 'R-075')) for (let z = 15; z < d - 5; z += 30) for (const s of [-0.5, 0, 0.5]) add({ tipo: 'poli', inst: id, nome: 'Setas antes da cabeceira recuada', classe: 'branca', camada: 'sinalizacao', regras: ['R-075'], esquematico: true, origem: 'quantidade e posição esquemáticas', pontos: [[X(-z), Y(s * W * 0.6 - 2)], [X(-z + 10), Y(s * W * 0.6)], [X(-z), Y(s * W * 0.6 + 2)]] });
      }
      let pv = null, inter = null;
      if (mostra(id, 'R-076', p.temPontoVisada)) {
        const f = (t) => req(id, 'R-077', new RegExp(rotCab(n).source + '.*' + t)); const ini = f('distância'), ex = f('extensão'), wv = f('largura'); inter = f('espaçamento');
        if ([ini, ex, wv, inter].every((v) => v != null)) { pv = ini; const dentro = Math.min(inter, W - 2 * wv); if (dentro > 0) for (const s of [1, -1]) sin(`Ponto de visada ${n}`, ['R-076', 'R-077'], X(ini), s * dentro / 2, X(ini + ex), s * (dentro / 2 + wv)); inter = dentro; }
      }
      if (mostra(id, 'R-078', p.temZonaToque)) {
        const np = req(id, 'R-079', /dois/), pas = req(id, 'R-083'), cz = req(id, 'R-080'), wz = req(id, 'R-081'), lim = req(id, 'R-084');
        if (np != null && pas && cz && wz) { const meia = (inter ?? Math.min(18, W - 2 * wz)) / 2; for (let k = 1; k <= np; k++) { const z = pas * k; if (pv != null && lim != null && Math.abs(z - pv) < lim) continue; for (const s of [1, -1]) sin(`Zona de toque ${n}`, ['R-078', 'R-079', 'R-080', 'R-081', 'R-083', 'R-084'], X(z), s * meia, X(z + cz), s * (meia + wz)); } }
      }
      // Luzes de cabeceira, barra lateral e fim de pista
      const fileira = (x, n_, larg_) => Array.from({ length: n_ }, (_, k) => [x, Y(-larg_ / 2 + (larg_ * k) / (n_ - 1))]);
      if (mostra(id, 'R-168', p.luzesDeCabeceira)) { const iv = req(id, 'R-171'); luz(id, `Luzes de cabeceira ${n}`, 'verde', ['R-168', 'R-169', 'R-170', 'R-171'], fileira(X(-(req(id, 'R-169') ?? 0)), iv ? Math.floor(W / iv) + 1 : 6, W)); }
      if (exigido(id, 'R-175')) luz(id, `Luzes de fim de pista, extremidade ${n}`, 'vermelha', ['R-175', 'R-176', 'R-177'], fileira(dir === 1 ? -(req(id, 'R-176') ?? 0) : L + (req(id, 'R-176') ?? 0), 6, W * 0.8));
      if (mostra(id, 'R-172', p.temBarraLateral)) luz(id, `Barra lateral de cabeceira ${n}`, 'verde', ['R-172', 'R-173', 'R-174'], [1, -1].flatMap((s) => [0, 2.5, 5, 7.5, 10].map((k) => [X(0), Y(s * (h + k))])), { esquematico: true });
      if (mostra(id, 'R-183', p.temLuzZonaToque)) { const e = Math.min(base('R-184') ?? 900, (L - d1 - d2) / 2), pz = req(id, 'R-185'); if (pz) { const pts = []; for (let z = pz; z <= e; z += pz) for (const s of [1, -1]) for (const k of [0, 1.5, 3]) pts.push([X(z), Y(s * (9 + k))]); luz(id, `Luzes de zona de toque ${n}`, 'branca', ['R-183', 'R-184', 'R-185', 'R-186', 'R-187'], pts); } }
      // Sistema de luzes de aproximação
      const tipo = modo === 'norma' ? (exigido(id, 'R-125') ? { nao_precisao: 'simples', precisao_cat1: 'cat1', precisao_cat2: 'cat2_3', precisao_cat3: 'cat2_3' }[p.tipoPista] : null) : p.alsTipo === 'nenhum' ? null : p.alsTipo;
      if (tipo && !p.somenteDecolagem) {
        const [R, alc, pas, barras] = { simples: [['R-125', 'R-126', 'R-127', 'R-128', 'R-129', 'R-130'], base('R-126'), primeiro(base('R-130')), [[primeiro(base('R-128')), 30]]],
          cat1: [['R-125', 'R-132', 'R-133', 'R-134', 'R-135', 'R-136', 'R-137', 'R-138'], base('R-132'), base('R-135'), [[300, primeiro(base('R-133'))]]],
          cat2_3: [['R-125', 'R-139', 'R-140', 'R-141', 'R-142', 'R-143', 'R-144', 'R-145'], base('R-139'), base('R-142'), [[150, 30], [300, 2 * base('R-145')]]] }[tipo];
        const pts = []; for (let z = pas; z <= alc + 1e-9; z += pas) for (const k of tipo === 'simples' ? [0] : [-2, 0, 2]) pts.push([X(-z), Y(k)]);
        for (const [z, e] of barras) for (let k = -e / 2; k <= e / 2; k += 3) pts.push([X(-z), Y(k)]);
        luz(id, `Luzes de aproximação ${n} (${{ simples: 'simples', cat1: 'Categoria I', cat2_3: 'Categorias II e III' }[tipo]})`, 'branca', R, pts);
        if (tipo === 'cat2_3') { const lat = []; for (let z = base('R-143'); z <= base('R-140'); z += base('R-143')) for (const s of [1, -1]) for (const k of [0, 1.5, 3]) lat.push([X(-z), Y(s * (9 + k))]); luz(id, `Fileiras laterais de aproximação ${n}`, 'vermelha', ['R-140', 'R-143', 'R-144'], lat); }
      }
      // Indicador de rampa: só PAPI e APAPI têm afastamento calculado; a posição longitudinal é esquemática
      if (modo === 'efetiva' ? ['PAPI', 'APAPI'].includes(p.rampaTipo) : exigido(id, 'R-151') && ['PAPI', 'APAPI'].includes(p.rampaTipo)) {
        const af = req(id, 'R-156'), es = req(id, 'R-157'); const nu = p.rampaTipo === 'PAPI' ? 4 : 2;
        if (af != null && es != null) for (let k = 0; k < nu; k++) { const y = -dir * (h + af + k * es); ret(id, `${p.rampaTipo} ${n}`, 'papi', 'luzes', ['R-151', 'R-153', 'R-154', 'R-155', 'R-156', 'R-157'], X((pv ?? 300) - 2), Y(y - 1.5), X((pv ?? 300) + 2), Y(y + 1.5), { esquematico: true, origem: 'afastamento normativo; distância à cabeceira esquemática' }); }
      }
    }
    if (['T-VASIS', 'AT-VASIS'].includes(p.rampaTipo)) falta(id, p.rampaTipo, 'não desenhado: a disposição das unidades está em figura da norma');
    if (mostra(id, 'R-062', p.temEixoHorizontal)) { const ci = req(id, 'R-063'), f = req(id, 'R-064'), w = req(id, 'R-065'); if (ci && f && w) for (let x = d1 + fimCab + 12; x + f <= L - d2 - fimCab - 12; x += ci) sin('Eixo da pista', ['R-062', 'R-063', 'R-064', 'R-065'], x, -w / 2, x + f, w / 2); }
    if (mostra(id, 'R-085', p.temBordaHorizontal)) { const w = req(id, 'R-087') ?? req(id, 'R-086'); if (w) for (const s of [1, -1]) sin('Borda da pista', ['R-085', 'R-086', 'R-087'], d1, s * h, L - d2, s * (h - w)); }
    if (mostra(id, 'R-163', p.luzesDeBorda)) { const iv = req(id, 'R-165'), af = req(id, 'R-164') ?? 0; if (iv) { const k = Math.ceil(L / iv); luz(id, 'Luzes de borda da pista', 'amarelada', ['R-163', 'R-164', 'R-165', 'R-166', 'R-167'], Array.from({ length: k + 1 }, (_, j) => [1, -1].map((s) => [(L * j) / k, Y(s * (h + af))])).flat()); } }
    if (mostra(id, 'R-179', p.luzesDeEixo)) { const iv = req(id, 'R-181'); if (iv) luz(id, 'Luzes de eixo da pista', 'branca', ['R-179', 'R-180', 'R-181', 'R-182'], Array.from({ length: Math.floor(L / iv) + 1 }, (_, j) => [j * iv, Y(0.6)])); }
    if (exigido(id, 'R-190')) for (const [s, ini, sn] of [[s1, 0, -1], [s2, L, 1]]) if (s > 0) luz(id, 'Luzes da stopway', 'vermelha', ['R-190', 'R-191'], [...Array.from({ length: Math.floor(s / 30) + 1 }, (_, j) => [1, -1].map((k) => [ini + sn * j * 30, Y(k * h)])).flat()], { esquematico: true });
    if (p.interditada) for (const s of [1, -1]) add({ tipo: 'poli', inst: id, nome: 'Sinalização de interdição', classe: 'interdicao', camada: 'sinalizacao', regras: ['R-264', 'R-265', 'R-263'], esquematico: true, origem: 'posição esquemática', pontos: [[L / 2 - 16, Y(-s * h * 0.8 - 2)], [L / 2 + 16, Y(s * h * 0.8 - 2)], [L / 2 + 16, Y(s * h * 0.8 + 2)], [L / 2 - 16, Y(-s * h * 0.8 + 2)]] });
    Object.assign(pistas.get(id), { L, W, h, larg });
  });

  // Pistas de táxi
  const ligadas = new Map(); let baixo = 0;
  for (const t of cfg.taxis) {
    const id = t.id; const pid = pistas.has(t.pistaId) ? t.pistaId : cfg.pistas[0]?.id; const P = pistas.get(pid);
    if (!P?.L) { falta(id, t.nome, 'a pista associada não pôde ser desenhada'); continue; }
    const { oy: py, lado, L, h } = P;
    const W = dim(id, `Largura de ${t.nome}`, t.larguraM, 'R-038'); const D = dim(id, `Separação de ${t.nome}`, t.distEixoPistaM, 'R-039', /^eixo/);
    if (!W || !D) continue;
    const total = req(id, 'R-044'); const ac = modo !== 'norma' && t.acostamentoM != null ? t.acostamentoM : total != null ? Math.max(0, (total - W.v) / 2) : 0;
    const fx = t.tipo === 'acesso_estacionamento' ? null : dim(id, `Faixa de ${t.nome}`, t.faixaSemilarguraM, 'R-045'); const nv = fx ? dim(id, `Área nivelada de ${t.nome}`, t.faixaNiveladaM, 'R-046') : null;
    const yT = py + lado * D.v; const classe = t.pavimentada === false ? 'taxi terra' : 'taxi';
    const trechos = []; // [x0,y0,x1,y1] de eixos retos
    const n = ligadas.get(pid) ?? 0; ligadas.set(pid, n + 1); let esq = true;
    if (t.tipo === 'paralela' || t.tipo == null) { trechos.push([0, yT, L, yT, false], [W.v / 2, py + lado * h, W.v / 2, yT, true], [L - W.v / 2, py + lado * h, L - W.v / 2, yT, true]); }
    else if (t.tipo === 'saida_rapida') { const ang = t.anguloSaida ?? req(id, 'R-042') ?? 30; const dx = (D.v - h) / Math.tan((ang * Math.PI) / 180); const xs = L * 0.6; trechos.push([xs, py + lado * h, Math.min(L, xs + dx), yT, true]); if (t.anguloSaida == null) falta(id, `Ângulo de ${t.nome}`, `não informado: desenhado a ${ang}°`); }
    else if (t.tipo === 'acesso_estacionamento') trechos.push([L * 0.5 + n * 60, yT, L * 0.5 + n * 60, yT + lado * 80, true]);
    else trechos.push([L * (0.3 + 0.1 * n), py + lado * h, L * (0.3 + 0.1 * n), yT, true]);
    const faixaDe = (a, b, larg) => { const dx = b[0] - a[0], dy = b[1] - a[1], c = Math.hypot(dx, dy) || 1; const nx = (-dy / c) * larg, ny = (dx / c) * larg; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; };
    const desenha = (tr, nome, cl, camada, regras, larg, origem) => { for (const [a, b, c, d, e] of tr) add({ tipo: 'poli', inst: id, nome, classe: cl, camada, regras, pontos: faixaDe([a, b], [c, d], larg), esquematico: e, origem: e ? `${origem}; posição da ligação esquemática` : origem }); };
    if (fx) desenha(trechos.filter((x) => !x[4]), `Faixa de ${t.nome}`, 'faixa-taxi', 'areas', ['R-045'], fx.v, fx.origem);
    if (nv) desenha(trechos.filter((x) => !x[4]), `Área nivelada de ${t.nome}`, 'nivelada', 'areas', ['R-046'], nv.v, nv.origem);
    if (ac > 0) desenha(trechos, `Acostamento de ${t.nome}`, 'acostamento', 'pavimento', ['R-044'], W.v / 2 + ac, modo === 'norma' ? 'mínimo normativo' : 'valor efetivo ou mínimo');
    desenha(trechos, t.nome, classe, 'pavimento', ['R-037', 'R-038', 'R-039', 'R-040', 'R-042'], W.v / 2, W.origem);
    if (mostra(id, 'R-088', t.temEixoTaxi)) for (const [a, b, c, d, e] of trechos) add({ tipo: 'linha', inst: id, nome: `Eixo de ${t.nome}`, classe: 'amarela', camada: 'sinalizacao', regras: ['R-088', 'R-089', 'R-090'], pontos: [[a, b], [c, d]], esquematico: e });
    const aoLongo = ([a, b, c, d], iv, off = 0) => { const co = Math.hypot(c - a, d - b), k = Math.max(1, Math.ceil(co / iv)); const nx = -(d - b) / co, ny = (c - a) / co; return Array.from({ length: k + 1 }, (_, j) => [a + ((c - a) * j) / k + nx * off, b + ((d - b) * j) / k + ny * off]); };
    if (mostra(id, 'R-192', t.luzesDeEixo)) { const iv = req(id, 'R-194') ?? base('R-194'); if (typeof iv === 'number') luz(id, `Luzes de eixo de ${t.nome}`, 'verde', ['R-192', 'R-193', 'R-194'], trechos.flatMap((x) => aoLongo(x, iv))); }
    if (mostra(id, 'R-203', t.luzesDeBorda, /pista de táxi/)) { const iv = req(id, 'R-204', /retil/) ?? 60, af = req(id, 'R-205') ?? 0; luz(id, `Luzes de borda de ${t.nome}`, 'azul', ['R-203', 'R-204', 'R-205', 'R-206'], trechos.filter((x) => !x[4]).flatMap((x) => [1, -1].flatMap((s) => aoLongo(x, iv, s * (W.v / 2 + af))))); }
    if (t.tipo === 'paralela' || t.tipo == null) {
      cota(id, L * 0.48, py, L * 0.48, yT, m(D.v), 'R-039'); cota(id, L * 0.56, yT - W.v / 2, L * 0.56, yT + W.v / 2, m(W.v), 'R-038'); if (fx) cota(id, L * 0.64, yT, L * 0.64, yT + lado * fx.v, `faixa ${m(fx.v)}`, 'R-045');
      const c = avaliacao.contextos[id]; aeronave(id, `Aeronave crítica em ${t.nome}`, c, L * 0.72, yT, 90, ['R-037', 'R-039']);
    }
    // Posições de espera nas ligações perpendiculares
    const perp = trechos.filter((x) => x[4] && x[0] === x[2] && t.tipo !== 'acesso_estacionamento');
    if (perp.length && t.somenteSaida !== true) {
      const E = dim(id, `Posição de espera de ${t.nome}`, t.esperaDistM, 'R-047');
      if (E) { if (E.v > D.v) falta(id, `Posição de espera de ${t.nome}`, 'a distância exigida passa do eixo da táxi paralela: posição não desenhada');
        else perp.forEach(([x], k) => {
          add({ tipo: 'linha', inst: id, nome: `Posição de espera de ${t.nome}`, classe: 'espera', camada: 'sinalizacao', regras: ['R-047', 'R-048', 'R-049', 'R-102'], pontos: [[x - W.v / 2, py + lado * E.v], [x + W.v / 2, py + lado * E.v]], origem: E.origem });
          if (k === 0) cota(id, x + W.v / 2 + 12, py, x + W.v / 2 + 12, py + lado * E.v, `espera ${m(E.v)}`, 'R-047');
          if (mostra(id, 'R-210', t.barraDeParada)) { const iv = req(id, 'R-212') ?? base('R-212'); luz(id, `Barra de parada de ${t.nome}`, 'vermelha', ['R-210', 'R-211', 'R-212', 'R-213'], aoLongo([x - W.v / 2, py + lado * E.v, x + W.v / 2, py + lado * E.v], iv)); }
          if (mostra(pid, 'R-242', t.sinalizacaoVerticalInstrucao)) for (const s of [1, -1]) ret(id, `Placa de instrução obrigatória de ${t.nome}`, 'placa', 'placas', ['R-239', 'R-242', 'R-243'], x + s * (W.v / 2 + 11), py + lado * E.v - 1.5, x + s * (W.v / 2 + 15), py + lado * E.v + 1.5, { esquematico: true, origem: 'posição esquemática' });
        }); }
    }
    if (lado === 1) baixo = Math.max(baixo, yT + (req(id, 'R-039', /^D2/) ?? fx?.v ?? W.v));
  }

  // Pátios
  const P1 = [...pistas.values()].find((x) => x.L && x.lado === 1); let xp = null;
  for (const y of cfg.patios) {
    const c = avaliacao.contextos[y.id]; const n = y.posicoes ?? 0; const af = dim(y.id, `Afastamento em ${y.nome}`, y.afastamentoM, 'R-050'); const env = c.envergaduraM, comp = c.comprimentoAeronaveM;
    if (y.larguraM == null || y.profundidadeM == null) { falta(y.id, y.nome, 'largura ou profundidade não informada (a norma não as define)'); continue; }
    if (xp == null) xp = (P1?.L ?? 0) / 2 - cfg.patios.reduce((a, q) => a + (q.larguraM ?? 0) + 40, -40) / 2;
    const topo = Math.max(baixo, P1 ? P1.h + 60 : 0);
    ret(y.id, y.nome, y.pavimentado === false ? 'patio terra' : 'patio', 'pavimento', ['R-050', 'R-051', 'R-110', 'R-220'], xp, topo, xp + y.larguraM, topo + y.profundidadeM, { esquematico: true, origem: 'dimensões informadas; posição esquemática' });
    cota(y.id, xp, topo + y.profundidadeM + 12, xp + y.larguraM, topo + y.profundidadeM + 12, `${y.nome}: ${m(y.larguraM)}`, null, true); cota(y.id, xp + y.larguraM + 10, topo, xp + y.larguraM + 10, topo + y.profundidadeM, m(y.profundidadeM));
    if (n > 0) {
      if (env == null || comp == null || !af) falta(y.id, `Aeronaves em ${y.nome}`, 'envergadura, comprimento ou afastamento não determinado');
      else {
        const usada = n * env + (n + 1) * af.v;
        if (usada > y.larguraM + 1e-9) falta(y.id, `Posições de ${y.nome}`, `${n} posições da aeronave crítica lado a lado ocupam ${m(usada)} e não cabem em ${m(y.larguraM)}: desenhadas só as que cabem`);
        if (comp > y.profundidadeM) falta(y.id, `Posições de ${y.nome}`, `a aeronave crítica (${m(comp)}) é mais longa que a profundidade do pátio`);
        const cabem = Math.max(0, Math.min(n, Math.floor((y.larguraM - af.v + 1e-9) / (env + af.v)))); const sobra = (y.larguraM - cabem * env) / (cabem + 1);
        for (let k = 0; k < cabem; k++) { const cx = xp + sobra + env / 2 + k * (env + sobra); aeronave(y.id, `Posição ${k + 1} de ${y.nome}`, c, cx, topo + y.profundidadeM - comp / 2 - Math.min(af.v, Math.max(0, y.profundidadeM - comp)), y.noseIn === false ? 0 : 180, ['R-050']); add({ tipo: 'linha', inst: y.id, nome: 'Linha de entrada da posição', classe: 'amarela', camada: 'sinalizacao', regras: ['R-110', 'R-111'], pontos: [[cx, topo], [cx, topo + y.profundidadeM - af.v]], esquematico: true }); }
      }
    }
    if (y.temIndicadorParada || y.temAvdgs) falta(y.id, 'Indicadores de parada', 'posição não definida na configuração');
    xp += y.larguraM + 40;
  }

  // Auxílios do aeródromo: existência real, posição esquemática
  if (P1) [['Indicador de direção de vento', cfg.aerodromo.temIndicadorVento, 'R-052', 'biruta', 0.2], ['Farol de aeródromo', cfg.aerodromo.temFarol, 'R-121', 'farol', 0.12]].forEach(([nome, tem, rid, classe, k]) => { if (mostra('ad', rid, tem)) add({ tipo: 'marca', inst: 'ad', nome, classe, camada: 'luzes', regras: [rid], x: P1.L * k, y: baixo + 30, esquematico: true, origem: 'posição esquemática' }); });

  /** Contorno simplificado na escala da envergadura e do comprimento. rot: 0 = nariz para cima. */
  function aeronave(inst, nome, c, cx, cy, rot, regras) {
    const E = c.envergaduraM, C = c.comprimentoAeronaveM;
    if (E == null || C == null) { falta(inst, nome, 'envergadura ou comprimento não informado'); return; }
    const p = [[0, -0.5], [0.035, -0.42], [0.04, -0.12], [0.5, 0.08], [0.5, 0.13], [0.04, 0.08], [0.03, 0.36], [0.18, 0.45], [0.18, 0.5], [0, 0.46]];
    const pts = [...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => { const a = (rot * Math.PI) / 180, X = x * E, Y = y * C; return [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)]; });
    add({ tipo: 'poli', inst, nome: `${nome} (${c.criticas.envergaduraM.aeronave})`, classe: 'aeronave', camada: 'aeronaves', regras, pontos: pts, esquematico: true, origem: 'envergadura e comprimento em escala; contorno esquemático' });
  }

  return { formas, cotas, faltas: [...new Map(faltas.map((f) => [f.inst + f.nome + f.motivo, f])).values()], limites: limites(formas) };
}

export function limites(formas) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  const p = (x, y) => { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; };
  for (const f of formas) { if (f.tipo === 'ret') { p(f.x0, f.y0); p(f.x1, f.y1); } else if (f.pontos) f.pontos.forEach(([x, y]) => p(x, y)); else p(f.x, f.y); }
  return a === Infinity ? { x: 0, y: 0, w: 1000, h: 400 } : { x: a, y: b, w: c - a, h: d - b };
}
