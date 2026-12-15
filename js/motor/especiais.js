// Regras que dependem de tabela, expressão ou de outra regra. Cada função devolve uma lista de resultados parciais:
// { variante?, estado, valor?, unidade?, operador?, faltam?, memoria?, alertas?, vars? }
import { num, vazio } from './tabelas.js';

const f = (v) => String(v).replace('.', ',');
const ok = (valor, memoria, x = {}) => ({ estado: 'calculado', valor, memoria: [].concat(memoria), ...x });
const falta = (...faltam) => ({ estado: 'insuficiente', faltam });
const semValor = (memoria, x = {}) => ({ estado: 'nao_especificada', memoria: [].concat(memoria), ...x });
const avaliar = (memoria, x = {}) => ({ estado: 'avaliacao', memoria: [].concat(memoria), ...x });
const naoAplica = (memoria) => ({ estado: 'nao_aplicavel', memoria: [].concat(memoria) });
const nulos = (c, ...ks) => ks.filter((k) => c[k] == null);
const pede = (c, ks, fn) => { const n = nulos(c, ...ks); return n.length ? [falta(...n)] : [].concat(fn()); };

/** Só degraus completos (decisão registrada: frações não são proporcionais). */
export function degraus(total, passo) {
  const n = Math.floor(total / passo + 1e-9);
  return { n, resto: +(total - n * passo).toFixed(6) };
}

/** Acréscimos aos 90 m da Tabela C-6: 154.223(b)(2) e (b)(3). */
export function ajusteEspera(c) {
  const r = { total: 0, memoria: [], alertas: [], faltam: [], partes: {} };
  if (c.elevacaoM == null) r.faltam.push('elevacaoM');
  else if (c.elevacaoM > 5000) r.semRegra = true;
  else if (c.elevacaoM > 700) {
    const [base, taxa, ini] = c.elevacaoM <= 2000 ? [0, 1, 700] : c.elevacaoM <= 4000 ? [13, 1.5, 2000] : [43, 2, 4000];
    const d = degraus(c.elevacaoM - ini, 100);
    const v = base + taxa * d.n;
    r.partes.elevacao = v; r.total += v;
    r.memoria.push(`Elevação ${f(c.elevacaoM)} m: ${base ? base + ' m + ' : ''}${f(taxa)} m × ${d.n} trecho(s) completo(s) de 100 m acima de ${ini} m = ${f(v)} m (154.223(b)(2)).`);
    if (d.resto) r.alertas.push(`Restam ${f(d.resto)} m que não completam 100 m: necessita de avaliação técnica, sem cálculo proporcional.`);
  } else r.partes.elevacao = 0;
  if (c.esperaElevM == null || c.cabeceiraElevM == null) r.faltam.push(...nulos(c, 'esperaElevM', 'cabeceiraElevM'));
  else {
    const dz = +(c.esperaElevM - c.cabeceiraElevM).toFixed(6);
    if (dz > 0) {
      const d = degraus(dz, 1); const v = 5 * d.n;
      r.partes.desnivel = v; r.total += v;
      r.memoria.push(`Posição ${f(dz)} m acima da cabeceira: 5 m × ${d.n} metro(s) completo(s) = ${v} m (154.223(b)(3)).`);
      if (d.resto) r.alertas.push(`Restam ${f(d.resto)} m de desnível que não completam 1 m: necessita de avaliação técnica.`);
    } else {
      r.partes.desnivel = 0;
      if (dz < 0) r.alertas.push('Posição abaixo da cabeceira: a nota [a] da Tabela C-6 admite redução condicionada à superfície de transição interna. A redução não é calculada.');
    }
  }
  return r;
}

function paralelasSegregadas(c, base) {
  const p = c.pista;
  if (!p.decalagemM) return ok(base, 'Sem decalagem informada entre as cabeceiras.');
  if (!p.decalagemSentido) return falta('decalagemSentido');
  const d = degraus(p.decalagemM, 150);
  const aprox = p.decalagemSentido === 'aproximando';
  let v = base + (aprox ? -30 : 30) * d.n;
  const m = [`${base} m ${aprox ? '−' : '+'} 30 m × ${d.n} trecho(s) completo(s) de 150 m de decalagem = ${v} m (154.201(e)(3)).`];
  if (aprox && v < 300) { v = 300; m.push('Limitado ao mínimo de 300 m.'); }
  return ok(v, m, { alertas: d.resto ? [`Restam ${f(d.resto)} m de decalagem que não completam 150 m: necessita de avaliação técnica.`] : [] });
}

export const ESPECIAIS = {
  'R-001': (c) => (c.codigoManual ? (c.numeroCodigo == null ? falta('numeroCodigo') : ok(c.numeroCodigo, 'Número do código informado manualmente, sem cálculo pela frota.'))
    : c.numeroCodigo == null ? falta('comprimentoBasicoM') : ok(c.numeroCodigo, `Maior comprimento básico da frota: ${f(c.criticas.comprimentoBasicoM.valor)} m (${c.criticas.comprimentoBasicoM.aeronave}). Tabela A-1.`)),
  'R-002': (c) => (c.codigoManual ? (c.letraCodigo == null ? falta('letraCodigo') : ok(c.letraCodigo, 'Letra do código informada manualmente, sem cálculo pela frota.'))
    : c.letraCodigo == null ? falta('envergaduraM') : c.letraCodigo === 'fora' ? semValor('Envergadura igual ou superior a 80 m: a Tabela A-1 não traz letra.')
      : ok(c.letraCodigo, `Maior envergadura da frota: ${f(c.envergaduraM)} m (${c.criticas.envergaduraM.aeronave}). Tabela A-1.`)),
  'R-009': (c) => {
    if (c.larguraRequeridaM != null) {
      const nota = c.numeroCodigo <= 2 && c.precisao;
      return ok(c.larguraRequeridaM, `Tabela C-1: código ${c.numeroCodigo}, OMGWS ${c.omgws} m.${nota ? ' Nota a: pista de precisão com código 1 ou 2 não pode ter menos de 30 m.' : ''}`);
    }
    if (c.larguraRequeridaMotivo === 'nao_especificada') return semValor(`Tabela C-1 não especifica largura para código ${c.numeroCodigo} com OMGWS ${c.omgws === 'fora' ? 'de 15 m ou mais' : c.omgws + ' m'}.`,
      { alertas: c.numeroCodigo <= 2 && c.precisao ? ['Nota a da Tabela C-1 continua valendo: a largura não deve ser inferior a 30 m.'] : [] });
    const n = nulos(c, 'numeroCodigo', 'omgws'); return falta(...(n.length ? n : ['tipoPista']));
  },
  'R-011': (c, gen) => (c.paralela == null ? falta('paralela') : c.paralela ? gen() : naoAplica('Não há pistas paralelas usadas simultaneamente.')),
  'R-012': (c) => {
    if (c.paralela == null) return falta('paralela');
    if (!c.paralela) return naoAplica('Não há pistas paralelas usadas simultaneamente.');
    if (c.instrumento == null) return falta('tipoPista');
    if (!c.instrumento) return naoAplica('Pista não-instrumento: ver 154.201(e)(1).');
    const op = c.pista.operacaoParalela;
    if (!op) return falta('operacaoParalela');
    if (op === 'operações segregadas') return paralelasSegregadas(c, 760);
    return ok({ 'aproximações independentes': 1035, 'aproximações dependentes': 915, 'decolagens independentes': 760 }[op], `Modo de operação: ${op}.`);
  },
  'R-013': (c) => (c.paralela == null ? falta('paralela') : !c.paralela || c.pista.operacaoParalela !== 'operações segregadas' ? naoAplica('Só para operações paralelas segregadas.')
    : [].concat(paralelasSegregadas(c, 760)).map((r) => (r.estado === 'calculado' ? { ...r, valor: r.valor - 760, operador: 'ajuste', informativo: true } : r))),
  'R-019': (c, g, t) => pede(c, ['omgws'], () => rodas(c, t, 'C-2')),
  'R-100': (c, g, t) => pede(c, ['omgws'], () => rodas(c, t, 'C-2')),
  'R-020': () => avaliar('Depende da posição do motor externo da aeronave mais crítica.'),
  'R-025': (c, gen) => gen(),
  'R-030': (c) => (c.larguraRequeridaM != null ? ok(2 * c.larguraRequeridaM, `2 × ${f(c.larguraRequeridaM)} m (largura requerida, não a existente).`, { operador: 'min', vars: { larguraRequeridaM: c.larguraRequeridaM } })
    : c.larguraRequeridaMotivo === 'nao_especificada' ? semValor('Sem largura de pista especificada na Tabela C-1, não há largura de RESA calculável.', { vars: { larguraRequeridaM: null } }) : falta(...(nulos(c, 'numeroCodigo', 'omgws').concat(c.tipoPista == null ? ['tipoPista'] : [])))),
  'R-031': (c, gen) => { const r = gen(); for (const x of r) if (x.estado === 'calculado') { x.estado = 'transitorio'; x.memoria.push('Só se a ANAC assim estabelecer, nas hipóteses de 154.601(a)(2) a (a)(5).'); } return r; },
  'R-032': (c) => pede(c, ['comprimentoM'], () => c.declaradas.map((d) => ok(d.TORA / 2, `0,5 × TORA de ${d.TORA} m.`, { variante: `decolagem da cabeceira ${d.cabeceira}`, vars: { comprimentoM: c.comprimentoM } }))),
  'R-033': (c, gen, t, res) => {
    if (c.instrumento == null) return falta('tipoPista');
    if (c.instrumento) return ok(75, 'Pista instrumento.');
    const s = res('R-022');
    return s?.estado === 'calculado' ? ok(s.valor, `Metade da largura da faixa de pista: ${f(s.valor)} m (154.207(c)(3)).`, { vars: { tipoPista: c.tipoPista, numeroCodigo: c.numeroCodigo } }) : falta('numeroCodigo');
  },
  'R-034': (c) => (c.larguraPistaM != null ? ok(c.larguraPistaM, `Largura ${c.larguraOrigem} da pista associada.`, { vars: { larguraPistaM: c.larguraPistaM } }) : falta('larguraPistaM')),
  'R-037': (c, g, t) => pede(c, ['omgws'], () => {
    if (c.omgws === 'fora') return semValor('A Tabela C-3 não traz valor para OMGWS de 15 m ou mais.', { vars: { omgws: c.omgws } });
    if (c.omgws !== '6-9') return ok(num(t.porOMGWS('C-3', c.omgws)), `Tabela C-3, OMGWS ${c.omgws} m.`, { vars: { omgws: c.omgws } });
    return [rodas(c, t, 'C-3', 'trechos curvos'), avaliar('A Tabela C-3 só trata de trechos curvos para OMGWS de 6 m a 9 m. Decisão registrada: avaliação técnica.', { variante: 'trechos retilíneos', vars: { omgws: c.omgws } })];
  }),
  'R-038': (c, g, t) => pede(c, ['omgws'], () => (c.omgws === 'fora' ? semValor('A Tabela C-4 não traz valor para OMGWS de 15 m ou mais.', { vars: { omgws: c.omgws } }) : ok(num(t.porOMGWS('C-4', c.omgws)), `Tabela C-4, OMGWS ${c.omgws} m.`, { vars: { omgws: c.omgws } }))),
  'R-039': (c, g, t) => pede(c, ['letraCodigo'], () => {
    const vars = { letraCodigo: c.letraCodigo };
    const s = t.separacaoTaxi(c.letraCodigo, c.numeroCodigo, c.instrumento);
    if (!s) return semValor('A Tabela C-5 não traz valores para envergadura de 80 m ou mais.', { vars });
    const v2 = { ...vars, numeroCodigo: c.numeroCodigo, tipoPista: c.tipoPista };
    const linha = (variante, v, col) => ok(v, `Tabela C-5, letra ${c.letraCodigo}, coluna ${col}.`, { variante, vars });
    const eixo = s.eixoPista === undefined ? falta(...nulos(c, 'numeroCodigo', 'tipoPista'))
      : s.eixoPista == null ? semValor(`Tabela C-5 não especifica a distância para código ${c.numeroCodigo}${c.letraCodigo} em pista ${c.instrumento ? 'instrumento' : 'não-instrumento'}.`, { vars: v2 })
        : ok(s.eixoPista, `Tabela C-5, código ${c.numeroCodigo}${c.letraCodigo}, pista ${c.instrumento ? 'instrumento' : 'não-instrumento'}.`, { vars: v2 });
    const acesso = c.tipoTaxi === 'acesso_estacionamento';
    const fora = (variante, txt) => ({ ...naoAplica(txt), variante });
    return [{ ...eixo, variante: 'eixo da pista de táxi ao eixo da pista' },
      acesso ? fora('D1: entre eixos de pistas de táxi', 'Táxi de acesso ao estacionamento: ver D3.') : linha('D1: entre eixos de pistas de táxi', s.D1, 10),
      acesso ? fora('D2: eixo a objeto', 'Táxi de acesso ao estacionamento: ver D4.') : linha('D2: eixo a objeto', s.D2, 11),
      acesso ? linha('D3: entre eixos de táxis de acesso ao estacionamento', s.D3, 12) : fora('D3: entre eixos de táxis de acesso ao estacionamento', 'Só para táxi de acesso ao estacionamento.'),
      acesso ? linha('D4: táxi de acesso ao estacionamento a objeto', s.D4, 13) : fora('D4: táxi de acesso ao estacionamento a objeto', 'Só para táxi de acesso ao estacionamento.')];
  }),
  'R-043': (c, g, t, res) => { const s = res('R-046'); return s?.estado === 'calculado' ? ok(2 * s.valor, `2 × ${f(s.valor)} m (semilargura nivelada, 154.221(d)), salvo amparo lateral comprovado.`, { operador: 'min', vars: s.vars }) : { ...s, variante: undefined }; },
  'R-045': (c, g, t) => pede(c, ['letraCodigo'], () => { const s = t.separacaoTaxi(c.letraCodigo); return s ? ok(s.D2, `Tabela C-5, letra ${c.letraCodigo}, coluna 11.`, { vars: { letraCodigo: c.letraCodigo } }) : semValor('Sem valor para envergadura de 80 m ou mais.'); }),
  'R-047': (c, g, t) => pede(c, ['numeroCodigo', 'tipoPista'], () => {
    const vars = { numeroCodigo: c.numeroCodigo, tipoPista: c.tipoPista };
    const b = t.espera(c.tipoPista, c.numeroCodigo);
    if (b == null) return semValor('A Tabela C-6 não especifica a distância para esta combinação.', { vars });
    const m = [`Tabela C-6: ${b} m.`]; const alertas = [];
    if (c.precisao) alertas.push('Nota [b]: pode ser preciso aumentar a distância por causa dos auxílios-rádio. Depende de documentos do DECEA não incluídos na base.');
    if (c.precisao && c.numeroCodigo >= 3 && c.numeroCodigo !== 4 && c.esperaElevM < c.cabeceiraElevM) alertas.push('Nota [a]: posição abaixo da cabeceira admite redução condicionada, não calculada.');
    if (!(c.precisao && c.numeroCodigo === 4)) return ok(b, m, { vars, alertas });
    const a = ajusteEspera(c);
    if (a.semRegra) return semValor([...m, 'Elevação acima de 5.000 m: a norma não traz acréscimo.'], { vars });
    if (a.faltam.length) return { ...falta(...a.faltam), memoria: [...m, `Faltam dados para os acréscimos de 154.223(b)(2) e (b)(3). Parcial: ${b + a.total} m.`] };
    if (a.memoria.length) m.push(...a.memoria, `Total: ${f(b + a.total)} m.`);
    return ok(b + a.total, m, { vars: { ...vars, elevacaoM: c.elevacaoM, esperaElevM: c.esperaElevM, cabeceiraElevM: c.cabeceiraElevM }, alertas: [...alertas, ...a.alertas], parcial: a.alertas.some((x) => x.startsWith('Restam')) });
  }),
  'R-048': (c) => ajuste(c, 'elevacao', ['numeroCodigo', 'tipoPista', 'elevacaoM']),
  'R-049': (c) => ajuste(c, 'desnivel', ['numeroCodigo', 'tipoPista', 'esperaElevM', 'cabeceiraElevM']),
  'R-050': (c, g, t) => pede(c, ['letraCodigo'], () => { const v = t.afastamentoPatio(c.letraCodigo); const vars = { letraCodigo: c.letraCodigo }; return v == null ? semValor('Sem valor para envergadura de 80 m ou mais.', { vars }) : ok(v, `Tabela C-7, letra ${c.letraCodigo}.`, { vars, operador: 'min' }); }),
  'R-051': (c, gen) => { const r = gen(); for (const x of r) if (x.estado === 'calculado') { x.estado = 'avaliacao'; x.valor = undefined; x.memoria.push('A norma não dá o valor reduzido.'); } return r; },
  'R-068': (c, g, t) => pede(c, ['larguraPistaM'], () => { const n = t.faixasCabeceira(c.larguraPistaM); const vars = { larguraPistaM: c.larguraPistaM }; return n == null ? semValor(`A Tabela D-1 não traz a largura de ${f(c.larguraPistaM)} m.`, { vars }) : ok(n, `Tabela D-1, largura ${c.larguraOrigem} de ${f(c.larguraPistaM)} m.`, { vars }); }),
  'R-069': (c) => pede(c, ['larguraPistaM'], () => { const a = c.larguraPistaM / 2 - 3; return ok(Math.min(a, 27), `Menor valor entre ${f(a)} m (3 m da borda) e 27 m, medidos do eixo.`, { operador: 'igual', vars: { larguraPistaM: c.larguraPistaM } }); }),
  'R-077': (c, g, t) => pede(c, ['comprimentoM'], () => c.declaradas.flatMap((d) => t.pontoDeVisada(d.LDA).map((l, i) => {
    const r = l.valor.match(/^(\d+(?:,\d+)?)-(\d+(?:,\d+)?)/);
    return ok(r ? [num(r[1]), num(r[2])] : num(l.valor), `Tabela D-2, LDA de ${d.LDA} m.`, { variante: `cabeceira ${d.cabeceira}: ${l.item.toLowerCase()}`, operador: r ? 'intervalo' : i === 0 ? 'min' : 'igual', vars: { comprimentoM: c.comprimentoM },
      alertas: i === 0 && c.rampaTipo && c.rampaTipo !== 'nenhum' ? ['Com indicador visual de rampa, o início deve coincidir com a origem da rampa visual.'] : [] });
  }))),
  'R-079': (c, g, t) => pede(c, ['comprimentoM'], () => [...c.declaradas.map((d) => ok(t.paresZonaToque(d.LDA), `Tabela D-3, LDA de ${d.LDA} m.`, { variante: `cabeceira ${d.cabeceira}, sinalização em um sentido`, vars: { comprimentoM: c.comprimentoM } })),
    ok(t.paresZonaToque(c.entreCabeceirasM), `Tabela D-3, ${c.entreCabeceirasM} m entre cabeceiras.`, { variante: 'sinalização nos dois sentidos', vars: { comprimentoM: c.comprimentoM } })]),
  'R-155': (c, g, t) => pede(c, ['olhoRodaM'], () => { const v = t.desobstrucaoRodas(c.olhoRodaM); const vars = { olhoRodaM: c.olhoRodaM }; return v ? [ok(v.desejada, 'Tabela D-5, coluna 2.', { variante: 'desejada', vars, operador: 'min' }), ok(v.minima, 'Tabela D-5, coluna 3. Só com estudo aeronáutico (nota c).', { variante: 'mínima', vars, operador: 'min' })] : semValor('A Tabela D-5 não traz valor para 14 m ou mais.', { vars }); }),
  'R-158': (c, g, t) => pede(c, ['numeroCodigo', 'tipoPista'], () => {
    const i = (c.instrumento ? 4 : 0) + c.numeroCodigo; const vars = { numeroCodigo: c.numeroCodigo, tipoPista: c.tipoPista }; const tv = /VASIS/.test(c.rampaTipo);
    return t.linhas('D-6').filter((l) => !/^Rampa/.test(l[0]) || (tv ? /a\)/ : c.rampaTipo === 'PAPI' ? /b\)/ : /c\)/).test(l[0])).map((l) => {
      const variante = l[0].replace(/\s*\[\w\]/, '').replace(/^Rampa \w\) /, 'Rampa, ').toLowerCase();
      if (vazio(l[i]) || l[i] === '[c]') return semValor('Tabela D-6 sem valor para esta combinação.', { variante, vars });
      let v = l[i].replace(/\s*\[\w\]/, '');
      if (tv && /\[a\]/.test(l[i])) v = '150 m'; if (tv && /\[b\]/.test(l[i])) v = '15000 m';
      return ok(v, `Tabela D-6, pista ${c.instrumento ? 'instrumento' : 'não-instrumento'}, código ${c.numeroCodigo}.`, { variante, vars, unidade: '' });
    });
  }),
  'R-166': (c) => pede(c, ['comprimentoM'], () => ok(+Math.min(600, c.comprimentoM / 3).toFixed(1), `Menor valor entre 600 m e um terço de ${c.comprimentoM} m.`, { vars: { comprimentoM: c.comprimentoM } })),
  'R-182': (c) => pede(c, ['comprimentoM'], () => { const L = c.comprimentoM; return ok(L < 1800 ? `alternado do ponto médio utilizável para pouso até ${L - 300} m; vermelho até ${L} m` : `branco até ${L - 900} m; alternado até ${L - 300} m; vermelho até ${L} m`, `Distâncias medidas do início da pista de ${L} m.`, { unidade: '', vars: { comprimentoM: L } }); }),
  'R-184': (c) => pede(c, ['comprimentoM'], () => ok(900, c.comprimentoM < 1800 ? `Pista com menos de 1.800 m: pode ser encurtada para não passar do ponto médio (${f(c.comprimentoM / 2)} m).` : 'Desde a cabeceira.', { vars: { comprimentoM: c.comprimentoM } })),
  'R-196': (c, g, t) => t.linhas('D-7').map((l) => ok(num(l[1]), 'Tabela D-7 (introduzida por NOTA, informativa).', { variante: 'raio ' + l[0] })),
  'R-239': (c, g, t) => pede(c, ['numeroCodigo'], () => placa(c, t, 'D-8', ['', 'Legenda', 'altura mínima da face (mm)', 'altura máxima instalada (mm)', 'distância à borda da pista de táxi (m)', 'distância à borda da pista (m)'])),
  'R-244': () => avaliar('Inscrições e símbolos conforme o caso: ver Tabela D-9 na consulta normativa.'),
  'R-252': (c, g, t) => pede(c, ['numeroCodigo'], () => placa(c, t, 'D-10', ['', 'Legenda', 'altura mínima da face (mm)', 'altura máxima instalada (mm)', 'distância à borda da pista (m)'])),
  'R-265': (c, g, t) => t.linhas('E-1').map((l) => ok(num(l[1]), 'Tabela E-1.', { variante: `${l[0]} luzes por ramo` })),
  'R-272': (c, g, t) => {
    if (c.tipoPista == null) return falta('tipoPista');
    const nome = { nao_instrumento: 'Não-instrumento', nao_precisao: 'Aproximação de Não-Precisão', precisao_cat1: 'Aproximação de Precisão CAT I', precisao_cat2: 'Aproximação de Precisão CAT II/III', precisao_cat3: 'Aproximação de Precisão CAT II/III' }[c.tipoPista];
    const grupo = (n, pre, vars) => t.linhas('F-1').filter((l) => l[0].startsWith(n)).map((l) => {
      const variante = pre + l[1].replace(/\s*\[[^\]]+\]/, '').toLowerCase(); const s = num(l[2]);
      const alertas = []; if (/\[[^\]]*a/.test(l[1])) alertas.push('Nota a: só quando essencial para a segurança da operação de voo.');
      if (/\[[^\]]*d/.test(l[1])) alertas.push('Nota d: 1 segundo quando a aproximação for sobre terreno perigoso ou escarpado.'); if (/\[c\]/.test(l[2])) alertas.push('Nota c: 1 segundo quando não existirem luzes de eixo de pista.');
      return /^Ver/.test(l[2]) ? avaliar(`Tabela F-1 remete a 154.501(a)(4) e (b)(1)(iv): tempo tão curto quanto possível.`, { variante, vars }) : ok(s, `Tabela F-1, ${n}.`, { variante, unidade: 's', vars, alertas });
    });
    const dec = c.usoParaDecolagem === false ? [] : c.usoParaDecolagem == null || c.rvrM == null ? [{ ...falta(...nulos(c, 'usoParaDecolagem', 'rvrM')), variante: 'decolagem com RVR inferior a 800 m' }] : c.rvrM < 800 ? grupo('Pista destinada', 'decolagem com RVR inferior a 800 m: ', { rvrM: c.rvrM, usoParaDecolagem: true }) : [];
    return [...grupo(nome, '', { tipoPista: c.tipoPista }), ...dec];
  },
  'R-290': (c, g, t) => pede(c, ['numeroCodigo'], () => { const [a, b, d] = c.numeroCodigo <= 2 ? [300, 300, 200] : [400, 400, 300]; const m = 'Apêndice D, D.1.'; const vars = { numeroCodigo: c.numeroCodigo }; return [ok(a, m, { variante: 'instrução obrigatória', vars }), ok(b, m, { variante: 'saída de pista e pista livre', vars }), ok(d, m, { variante: 'demais informações', vars })]; }),
};

function rodas(c, t, id, variante) {
  const vars = { omgws: c.omgws };
  if (c.omgws === 'fora') return semValor(`A Tabela ${id} não traz valor para OMGWS de 15 m ou mais.`, { vars });
  if (c.omgws === '6-9') {
    if (c.baseRodasM == null) return { ...falta('baseRodasM'), variante };
    const v = c.baseRodasM < 18 ? 3 : 4;
    return ok(v, `Tabela ${id}: base de rodas de ${f(c.baseRodasM)} m, ${v === 3 ? 'inferior' : 'igual ou superior'} a 18 m.`, { variante, operador: 'min', vars: { ...vars, baseRodasM: c.baseRodasM } });
  }
  return ok(num(t.porOMGWS(id, c.omgws)), `Tabela ${id}, OMGWS ${c.omgws} m.`, { variante, operador: 'min', vars });
}

function ajuste(c, parte, precisa) {
  const n = nulos(c, 'numeroCodigo', 'tipoPista');
  if (n.length) return falta(...n);
  if (!(c.precisao && c.numeroCodigo === 4)) return naoAplica('Só para pista de precisão com número de código 4.');
  const n2 = nulos(c, ...precisa); if (n2.length) return falta(...n2);
  if (parte === 'elevacao' && c.elevacaoM > 5000) return semValor('A norma não traz acréscimo acima de 5.000 m.', { vars: { elevacaoM: c.elevacaoM } });
  const a = ajusteEspera(c); const v = a.partes[parte];
  return ok(v, v ? a.memoria.filter((m) => m.includes(parte === 'elevacao' ? '(b)(2)' : '(b)(3)')) : 'Sem acréscimo.', { operador: 'ajuste', unidade: 'm', informativo: true, vars: Object.fromEntries(precisa.map((k) => [k, c[k]])) });
}

function placa(c, t, id, nomes) {
  const vars = { numeroCodigo: c.numeroCodigo };
  return t.linhas(id).filter((l) => l[0] === (c.numeroCodigo <= 2 ? '1 ou 2' : '3 ou 4')).flatMap((l) => nomes.slice(2).map((nome, k) => {
    const s = l[k + 2]; const r = s.match(/^(\d+(?:,\d+)?)\s*[-–]\s*(\d+(?:,\d+)?)/);
    const m = nome.match(/^(.*) \((m+)\)$/);
    return ok(r ? [num(r[1]), num(r[2])] : num(s), `Tabela ${id}, código ${l[0]}.`, { variante: `legenda de ${l[1]} mm: ${m[1]}`, unidade: m[2], operador: r ? 'intervalo' : /máxima/.test(nome) ? 'max' : 'min', vars });
  }));
}
