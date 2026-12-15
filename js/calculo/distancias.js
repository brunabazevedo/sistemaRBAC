// Distâncias declaradas calculadas pela geometria, conforme Apêndice G, G.3(b) a (f).
// São o maior valor declarável (G.3(g), NOTA); a declaração oficial pode ser menor.

const n0 = (v) => v ?? 0;

/** Uma entrada por sentido. Sentido 1: operação que começa na cabeceira 1. */
export function distanciasDeclaradas(p) {
  const L = p.comprimentoM;
  if (L == null) return null;
  const um = (desloc, stopway, clearway, nome) => ({
    cabeceira: nome,
    TORA: Math.round(L),
    TODA: Math.round(L + n0(clearway)),
    ASDA: Math.round(L + n0(stopway)),
    LDA: Math.round(L - n0(desloc)),
  });
  return [
    um(p.desloc1M, p.stopway2M, p.clearway2M, p.cab1 || '1'),
    um(p.desloc2M, p.stopway1M, p.clearway1M, p.cab2 || '2'),
  ];
}

export const entreCabeceiras = (p) => (p.comprimentoM == null ? null : p.comprimentoM - n0(p.desloc1M) - n0(p.desloc2M));
