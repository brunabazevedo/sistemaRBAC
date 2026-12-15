// Disposições transitórias: 154.5(d) e 154.601. Só dizem se a instalação existente pode ficar sujeita a regra de transição.

export const MARCO = '2009-05-12';

/** Data da última resolução que incluiu ou alterou o parágrafo; sem alteração, o marco de 154.601(a). */
export function dataDoRequisito(paragrafo, tabela) {
  const ds = [...(paragrafo?.alteracoes ?? []), ...[].concat(tabela?.alteracao ?? [])].map((a) => String(a).match(/de (\d\d)\.(\d\d)\.(\d{4})/)).filter(Boolean).map((m) => `${m[3]}-${m[2]}-${m[1]}`);
  return ds.length ? ds.sort().at(-1) : MARCO;
}
/** 154.601(g): T-VASIS e AT-VASIS cadastrados antes de 16/03/2018 deviam ser substituídos até 1º/01/2020. */
export function vasisVencido(comp, ad, hoje) {
  const data = comp?.dataImplantacao || ad.dataImplantacao;
  return ad.situacao === 'existente' && /VASIS/.test(comp?.rampaTipo ?? '') && !!data && data < '2018-03-16' && (hoje > '2020-01-01' || (ad.hipoteses ?? []).some((h) => h !== 'a1'));
}
export const brData = (iso) => iso.split('-').reverse().join('/');

const LISTA_C = [/^154\.303\(e\)/, /^154\.303\(f\)/, /^154\.305\(a\)\(2\)\(i\)/, /^154\.305\(dd\)\(4\)\((i\)\(A|ii\)\(([A-Z]))\)/];

/**
 * Devolve null (requisito plenamente aplicável) ou { texto, refs, parcial }.
 * ad.situacao: 'projeto' | 'existente'; datas em ISO; ad.hipoteses: ['a1', ...].
 */
export function transicao({ resultado, paragrafo, tabela, ad, comp, hoje }) {
  if (ad.situacao !== 'existente') return null;
  const data = comp?.dataImplantacao || ad.dataImplantacao || null;
  const h = ad.hipoteses ?? [];
  const ref = resultado.refs[0];
  const eResa = resultado.elemento === 'RESA';
  if (!data) return { texto: 'Data de implantação ou cadastro não informada: não é possível saber se vale regra de transição.', refs: ['154.5(d)', '154.601'], semData: true };

  if (eResa && data < MARCO) {
    if (h.includes('a2')) {
      const ni12 = resultado.contexto?.instrumento === false && resultado.contexto?.numeroCodigo <= 2;
      return ni12 ? { texto: 'Processo de certificação: a ANAC poderá estabelecer adequação parcial ou integral da RESA.', refs: ['154.601(e)(2)(i)'] } : null; // (e)(2)(ii): 90 m e 2 × largura, iguais ao requisito
    }
    if (h.some((x) => ['a3', 'a4', 'a5'].includes(x))) return { texto: 'A ANAC poderá estabelecer adequação parcial ou integral da RESA.', refs: ['154.601(e)(1)'] };
    return { texto: 'Pista cadastrada antes de 12/05/2009: a RESA pode ser mantida nas dimensões do cadastro, atendidas as demais condições.', refs: h.includes('a1') ? ['154.601(e)(3)'] : ['154.601(e)(4)'] };
  }
  if (h.length) return null; // enquadrou em hipótese de adequação

  if (/posição de espera de pista/.test(resultado.elemento) && resultado.aba === 'auxilios' && data < '2018-03-16' && hoje > '2020-11-26') return null; // prazo de 154.601(f) vencido
  if (ref.startsWith('154.307(b)') && data < '2018-03-16') return { texto: 'Aeródromo cadastrado antes de 16/03/2018 sem esta sinalização: a instalação é exigida antes de elevar a condição da pista ou nas hipóteses de 154.601(a)(2) a (a)(5).', refs: ['154.601(h)'] };
  if (ref.startsWith('154.207(d)') && data < '2018-03-16') return { texto: 'Auxílios visuais, auxílios-rádio e equipamentos meteorológicos cadastrados antes de 16/03/2018: a adequação ocorre na substituição ou realocação, ou nas hipóteses de 154.601(a). Não vale para outros objetos.', refs: ['154.601(d)'] };
  if (LISTA_C.some((r) => r.test(ref)) && data < '2010-01-01') return { texto: 'Cadastro anterior a 01/01/2010: pode ser mantida a condição cadastrada.', refs: ['154.601(c)'] };

  const d = dataDoRequisito(paragrafo, tabela);
  if (data < d) return { texto: `Instalação de ${brData(data)}, anterior ao requisito (${d === MARCO ? 'marco de 12/05/2009' : 'resolução de ' + brData(d)}): pode ser mantida nas condições do cadastro enquanto não ocorrer hipótese de 154.601(a).`, refs: ['154.601(b)'] };
  return null;
}
