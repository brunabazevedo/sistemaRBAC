// Transforma a configuração em variáveis do motor. null = não informado (nunca vira zero).
import { classeOMGWS } from './tabelas.js';
import { distanciasDeclaradas, entreCabeceiras } from '../calculo/distancias.js';

export const ou3 = (...v) => (v.includes(true) ? true : v.every((x) => x === false) ? false : null);
export const e3 = (...v) => (v.includes(false) ? false : v.every((x) => x === true) ? true : null);
export const INSTRUMENTO = ['nao_precisao', 'precisao_cat1', 'precisao_cat2', 'precisao_cat3'];
export const PRECISAO = INSTRUMENTO.slice(1);

/** Aeronave crítica para uma característica. Se alguma aeronave não tem o dado, o máximo é desconhecido. */
export function critica(frota, campo) {
  if (!frota.length) return { valor: null, aeronave: null, faltam: [] };
  const faltam = frota.filter((a) => a[campo] == null);
  if (faltam.length) return { valor: null, aeronave: null, faltam: faltam.map((a) => a.modelo) };
  const a = frota.reduce((m, x) => (x[campo] > m[campo] ? x : m));
  return { valor: a[campo], aeronave: a.modelo, faltam: [] };
}

export function densidade(ad) {
  if (ad.densidadeTrafego) return ad.densidadeTrafego;
  const { movPistaHora: p, movTotalHora: t } = ad;
  // 154.15(a)(35): cada classe é satisfeita por um critério OU pelo outro; adota-se a classe mais alta indicada.
  if (p == null && t == null) return null;
  const cp = p == null ? -1 : p <= 15 ? 0 : p < 26 ? 1 : 2;
  const ct = t == null ? -1 : t < 20 ? 0 : t <= 35 ? 1 : 2;
  return ['baixa', 'media', 'alta'][Math.max(cp, ct)];
}

function frotaDe(cfg, comp) {
  const ids = comp?.aeronavesIds;
  return ids?.length ? cfg.aeronaves.filter((a) => ids.includes(a.id)) : cfg.aeronaves;
}

function geometriaCritica(cfg, comp, tab) {
  const f = frotaDe(cfg, comp);
  const g = {};
  for (const k of ['comprimentoBasicoM', 'envergaduraM', 'omgwsM', 'baseRodasM', 'comprimentoM', 'alturaM', 'pesoRampaKg', 'motores', 'olhoRodaM']) g[k] = critica(f, k);
  const manual = cfg.aerodromo.codigoModo === 'manual';
  const omg = manual && cfg.aerodromo.omgwsManualM != null ? cfg.aerodromo.omgwsManualM : g.omgwsM.valor;
  return {
    criticas: g,
    codigoManual: manual,
    numeroCodigo: manual ? cfg.aerodromo.numeroManual : tab.numeroCodigo(g.comprimentoBasicoM.valor),
    letraCodigo: manual ? cfg.aerodromo.letraManual : tab.letraCodigo(g.envergaduraM.valor),
    omgwsM: omg,
    omgws: classeOMGWS(omg),
    baseRodasM: g.baseRodasM.valor,
    envergaduraM: g.envergaduraM.valor,
    comprimentoAeronaveM: g.comprimentoM.valor,
    motores: g.motores.valor == null ? null : g.motores.valor >= 4 ? '4 ou mais' : g.motores.valor >= 2 ? '2 ou 3' : 'fora',
    pesoRampaKg: g.pesoRampaKg.valor,
    olhoRodaM: g.olhoRodaM.valor,
  };
}

function comuns(cfg) {
  const a = cfg.aerodromo;
  return {
    usoNoturno: a.usoNoturno, aviacaoInternacional: a.aviacaoInternacional, elevacaoM: a.elevacaoM,
    densidadeTrafego: densidade(a), sistemaAvancadoDeSuperficie: a.sistemaAvancado,
    condicaoFarol: a.condicaoFarol, identificavelPorOutrosMeios: a.identificavelPorOutrosMeios,
    acessoDeViaDeServicoAPista: a.viaDeServicoServePista, viaDeServicoServePista: a.viaDeServicoServePista,
    ...Object.fromEntries(Object.entries(a).filter(([k]) => k.startsWith('tem'))),
  };
}

export function contextoPista(cfg, p, tab) {
  const g = geometriaCritica(cfg, p, tab);
  const inst = p.tipoPista == null ? null : INSTRUMENTO.includes(p.tipoPista);
  const prec = p.tipoPista == null ? null : PRECISAO.includes(p.tipoPista);
  // Largura requerida: Tabela C-1 e nota a
  let req = null, reqMotivo = null;
  if (g.numeroCodigo == null || g.omgws == null) reqMotivo = 'faltam';
  else {
    req = tab.larguraPista(g.numeroCodigo, g.omgws);
    if (req == null) reqMotivo = 'nao_especificada';
    else if (g.numeroCodigo <= 2) { if (prec == null) { if (req < 30) { req = null; reqMotivo = 'faltam'; } } else if (prec) req = Math.max(req, 30); }
  }
  const dd = distanciasDeclaradas(p);
  const d1 = p.desloc1M, d2 = p.desloc2M;
  const desloc = d1 > 0 || d2 > 0 ? (p.deslocPermanente === true ? 'permanente' : p.deslocPermanente === false ? 'temporaria' : true) : d1 === 0 && d2 === 0 ? false : null;
  const borda = ou3(p.luzesDeBorda, ou3(cfg.aerodromo.usoNoturno, prec));
  const larg = p.larguraM ?? req;
  const eixo = ou3(p.luzesDeEixo, e3(p.tipoPista == null ? null : ['precisao_cat2', 'precisao_cat3'].includes(p.tipoPista)),
    e3(p.tipoPista == null ? null : p.tipoPista === 'precisao_cat1', larg == null ? null : larg > 45),
    e3(p.usoParaDecolagem, p.rvrM == null ? null : p.rvrM < 400));
  return {
    ...comuns(cfg), ...g, pista: p, instrumento: inst, precisao: prec, tipoPista: p.tipoPista,
    larguraRequeridaM: req, larguraRequeridaMotivo: reqMotivo, larguraPistaM: larg, larguraOrigem: p.larguraM != null ? 'efetiva' : req != null ? 'requerida' : null,
    comprimentoM: p.comprimentoM, declaradas: dd, entreCabeceirasM: entreCabeceiras(p),
    pavimentada: p.pavimentada, rvrM: p.rvrM, usoParaDecolagem: p.usoParaDecolagem, pistaPrincipal: p.principal,
    cabeceiraDeslocada: desloc, cabeceiraDeslocadaPorPistaForaDeServico: desloc === false ? false : p.deslocForaServico,
    extremidadePerpendicular: p.extremidadePerpendicular, faltaDeContraste: p.faltaDeContraste, contrasteNecessario: p.contrasteNecessario,
    stopway: ou3(p.stopway1M == null ? null : p.stopway1M > 0, p.stopway2M == null ? null : p.stopway2M > 0),
    clearway: ou3(p.clearway1M == null ? null : p.clearway1M > 0, p.clearway2M == null ? null : p.clearway2M > 0),
    cabeceiraServidaPorTaxiOuAreaDeGiroDeTaxi: p.cabeceirasServidas, areaDeGiro: p.areaDeGiro, radioAltimetro: p.radioAltimetro,
    pistaDeDecolagem: p.somenteDecolagem, paralela: p.paralelaSimultanea,
    pistaUsadaComoTaxi: p.usadaComoTaxi, eixoTaxiCoincidente: p.eixoTaxiCoincidente,
    designacaoEntreFaixas: p.designacaoEntreFaixas, condicaoRampa: p.condicaoRampa, outrosAuxiliosDeAproximacao: p.outrosAuxiliosDeAproximacao,
    alsTipo: p.alsTipo, rampaTipo: p.rampaTipo, luzesDeBorda: borda, luzesDeEixoDePista: eixo, luzesDeCabeceira: p.luzesDeCabeceira,
    luzesDeEixoDeTaxi: p.luzesDeEixoDeTaxi, rdrsInstalada: p.temRdrs, sinalizacaoVerticalInstrucao: p.sinalizacaoVerticalInstrucao,
    areaAnteriorPavimentada: p.areaAnteriorPavimentada, comprimentoAreaAnteriorM: p.comprimentoAreaAnteriorM, adequadaParaAeronaves: p.areaAnteriorAdequada,
    interditada: p.interditada, interceptadaPorPistaDeUsoNoturno: p.interceptadaNoturna,
    ...Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith('tem'))),
  };
}

export function contextoTaxi(cfg, t, tab) {
  const p = cfg.pistas.find((x) => x.id === t.pistaId) ?? cfg.pistas[0];
  const cp = p ? contextoPista(cfg, p, tab) : comuns(cfg);
  const g = geometriaCritica(cfg, t, tab);
  return {
    ...cp, ...g, numeroCodigo: cp.numeroCodigo ?? null, criticasPista: cp.criticas, // o número do código nas Tabelas C-5 e C-6 é o da pista
    taxi: t, tipoTaxi: t.tipo, pavimentada: t.pavimentada, temPonte: t.temPonte,
    taxiSomenteSaida: t.somenteSaida, taxiSaidaRapida: t.tipo == null ? null : t.tipo === 'saida_rapida',
    luzesDeEixoDeTaxi: t.luzesDeEixo, luzesDeBordaDeTaxi: t.luzesDeBorda, barraDeParada: t.barraDeParada,
    posicaoIntermediaria: t.posicaoIntermediaria, complementoLuminosoNecessario: t.complementoLuminoso, protecaoTipo: t.protecaoTipo,
    sinalizadoresDeEixo: t.sinalizadoresDeEixo, melhorarOrientacao: t.melhorarOrientacao,
    sinalizacaoVerticalInstrucao: t.sinalizacaoVerticalInstrucao, operacionalmenteNecessario: t.sinalizacaoHorizontalNecessaria,
    esperaElevM: t.esperaElevM, cabeceiraElevM: p?.elevCabeceiraM ?? null, interditada: t.interditada, interceptadaPorPistaDeUsoNoturno: t.interceptadaNoturna,
    ...Object.fromEntries(Object.entries(t).filter(([k]) => k.startsWith('tem'))),
  };
}

export function contextoPatio(cfg, y, tab) {
  return {
    ...comuns(cfg), ...geometriaCritica(cfg, y, tab), patio: y, pavimentada: y.pavimentado, noseIn: y.noseIn,
    ...Object.fromEntries(Object.entries(y).filter(([k]) => k.startsWith('tem'))),
  };
}

export function contextoAerodromo(cfg, tab) {
  const principal = cfg.pistas.find((p) => p.principal) ?? cfg.pistas[0];
  return { ...comuns(cfg), ...geometriaCritica(cfg, null, tab), tipoPista: principal?.tipoPista ?? null, pavimentada: principal?.pavimentada ?? null };
}
