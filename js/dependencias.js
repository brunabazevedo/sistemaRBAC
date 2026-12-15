// Documentos citados pela norma e não fornecidos: o conteúdo deles não entra no cálculo.
const DOCS = [
  ['Anexo 14 à Convenção de Chicago', /\bAnexo 14\b/], ['Anexo 10 à Convenção de Chicago', /\bAnexo 10\b/], ['RBAC nº 01', /\bRBAC n[º°o] ?01\b/], ['RBAC nº 11', /\bRBAC n[º°o] ?11\b/],
  ['IS nº 154.111-001', /\bIS n[º°o] ?154\.111-001\b/], ['Normas e publicações do DECEA', /\bDECEA\b/], ['AIP-Brasil', /\bAIP\b/],
];
export function documentosExternos(paragrafos) {
  return DOCS.map(([doc, re]) => ({ doc, refs: paragrafos.filter((p) => re.test(p.texto)).map((p) => p.ref) })).filter((d) => d.refs.length);
}
