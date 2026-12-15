// Consulta às tabelas da norma. Nunca interpola: fora das faixas impressas, devolve null ("não especificado").

export const num = (s) => {
  const m = String(s ?? '').match(/-?\d+(?:\.\d{3})*(?:,\d+)?/);
  return m ? Number(m[0].replace(/\.(?=\d{3})/g, '').replace(',', '.')) : null;
};
export const vazio = (s) => s == null || /^\s*[-–]\s*$/.test(String(s));

export const classeOMGWS = (v) =>
  v == null ? null : v < 4.5 ? '<4,5' : v < 6 ? '4,5-6' : v < 9 ? '6-9' : v < 15 ? '9-15' : 'fora';
const COL_OMGWS = { '<4,5': 1, '4,5-6': 2, '6-9': 3, '9-15': 4 };

/** Lê faixas como "maior ou igual a 800 m e menor que 1200 m", "800 m até 1200 m exclusive", "2400 m ou maior". */
export function naFaixa(texto, v) {
  const n = [...String(texto).matchAll(/\d+(?:\.\d{3})*(?:,\d+)?/g)].map((m) => num(m[0]));
  const t = String(texto).toLowerCase();
  if (n.length === 2) return v >= n[0] && (/exclusi|eclusi|menor que/.test(t) ? v < n[1] : v <= n[1]);
  if (/^menor que|^até,? .*(exclusi)/.test(t)) return v < n[0];
  if (/^até/.test(t)) return v <= n[0];
  return v >= n[0];
}

export function criarTabelas(lista) {
  const T = Object.fromEntries(lista.map((t) => [t.id, t]));
  const L = (id) => T[id].linhas;
  const porFaixa = (id, v) => L(id).find((l) => naFaixa(l[0], v)) ?? null;
  return {
    T,
    numeroCodigo: (cb) => (cb == null ? null : Number(L('A-1a').find((l) => naFaixa(l[1], cb))[0])),
    letraCodigo: (env) => {
      if (env == null) return null;
      const l = L('A-1b').find((x) => naFaixa(x[1], env));
      return l ? l[0] : 'fora'; // envergadura >= 80 m: a tabela não traz letra
    },
    larguraPista: (n, cls) => {
      const c = COL_OMGWS[cls];
      const l = L('C-1').find((x) => x[0].startsWith(String(n)));
      return !c || vazio(l[c]) ? null : num(l[c]);
    },
    porOMGWS: (id, cls) => { // C-2, C-3, C-4: texto da célula
      const c = COL_OMGWS[cls];
      return c ? L(id)[0][c] : null;
    },
    separacaoTaxi: (letra, n, instrumento) => {
      const l = L('C-5').find((x) => x[0] === letra);
      if (!l) return null;
      const g = (i) => (vazio(l[i]) ? null : num(l[i]));
      return { eixoPista: n == null || instrumento == null ? undefined : g((instrumento ? 0 : 4) + n), D1: g(9), D2: g(10), D3: g(11), D4: g(12) };
    },
    espera: (tipo, n) => {
      const i = { nao_instrumento: 0, nao_precisao: 1, precisao_cat1: 2, precisao_cat2: 3, precisao_cat3: 3 }[tipo];
      const c = L('C-6')[i][n];
      return vazio(c) ? null : num(c);
    },
    afastamentoPatio: (letra) => { const l = L('C-7').find((x) => x[0] === letra); return l ? num(l[1]) : null; },
    faixasCabeceira: (larg) => { const l = L('D-1').find((x) => num(x[0]) === larg); return l ? num(l[1]) : null; },
    pontoDeVisada: (lda) => {
      const c = 1 + T['D-2'].colunas.slice(1).findIndex((h) => naFaixa(h.replace(/\(\d\)$/, ''), lda));
      return L('D-2').map((l) => ({ item: l[0].replace(/\s*\[\w\]/, ''), valor: l[c] }));
    },
    paresZonaToque: (d) => num(porFaixa('D-3', d)[1]),
    desobstrucaoRodas: (h) => { const l = porFaixa('D-5', h); return l && { desejada: num(l[1]), minima: num(l[2]) }; },
    linhas: L,
  };
}
