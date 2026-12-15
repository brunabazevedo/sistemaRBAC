// Executa todos os testes, grava documentos/relatorio-validacao.md e atualiza a situação na matriz e na base.
// Uso: npm run validar
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { motor, base } from '../testes/apoio.mjs';
import { CASOS as NORMA } from '../testes/casos-norma.mjs';
import { CASOS as SISTEMA, numerosNoTexto } from '../testes/casos-sistema.mjs';
import { ehTransitoria } from '../js/motor/aplicabilidade.js';
import { naoImplementados } from '../js/motor/conformidade.js';

const arq = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const casos = [...NORMA, ...SISTEMA].map((c) => { try { c.fn(); return { ...c, ok: true }; } catch (e) { return { ...c, ok: false, erro: e.message.split('\n')[0] }; } });
const falhas = casos.filter((c) => !c.ok);

// Situação de cada regra
const testadas = new Set(casos.filter((c) => c.ok).flatMap((c) => c.regras)); const reprovadas = new Set(falhas.flatMap((c) => c.regras));
const FIGURA = new Set(['R-156', 'R-157']); // valores lidos da imagem da Figura D-15
const situacao = new Map(motor.regras.map((r) => {
  const n = numerosNoTexto(r);
  const s = reprovadas.has(r.id) ? 'falhou' : testadas.has(r.id) ? 'testada com caso da norma' : FIGURA.has(r.id) ? 'valor lido de figura, conferir no PDF' : n.total ? 'números conferidos no texto, sem caso próprio' : 'sem caso próprio';
  return [r.id, s];
}));
const conta = (f) => [...situacao.values()].filter(f).length;

// Situação de cada parágrafo
const impl = (p) => (p.regras?.length ? (p.regras.every((id) => ehTransitoria(motor.regras.find((r) => r.id === id))) ? 'implementado como transição' : 'implementado') : p.natureza === 'requisito' && p.tipo !== 'figura' && p.tipo !== 'tabela' ? 'não implementado' : p.tipo === 'tabela' ? 'implementado na tabela' : 'só consulta');
const teste = (p) => { const s = (p.regras ?? []).map((id) => situacao.get(id)); return !s.length ? 'não testado' : s.includes('falhou') ? 'falhou' : s.every((x) => x === 'testada com caso da norma') ? 'testado' : s.some((x) => x === 'testada com caso da norma') ? 'testado em parte' : s.some((x) => x.startsWith('números')) ? 'números conferidos no texto' : 'não testado'; };
const todos = new Map([...base.abc.paragrafos, ...base.defg.paragrafos, ...base.definicoes.definicoes, ...base.apendices.itens].map((p) => [p.ref, p]));

for (const [arquivo, obj, lista] of [['dados/requisitos-abc.json', base.abc, base.abc.paragrafos], ['dados/requisitos-defg.json', base.defg, base.defg.paragrafos], ['dados/definicoes.json', base.definicoes, base.definicoes.definicoes], ['dados/apendices.json', base.apendices, base.apendices.itens]]) {
  for (const p of lista) { p.statusImplementacao = impl(p); p.statusTeste = teste(p); }
  const atual = readFileSync(arq(arquivo), 'utf8'); const rec = atual.match(/^[[{]\r?\n( +)/)?.[1].length ?? 0;
  writeFileSync(arq(arquivo), JSON.stringify(obj, null, rec) + (atual.endsWith('\n') ? '\n' : ''));
}

// Matriz
const M = arq('documentos/matriz-rastreabilidade.csv');
function lerCsv(t) { const L = []; let l = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const k = t[i]; if (q) { if (k === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += k; } else if (k === '"') q = true; else if (k === ';') { l.push(c); c = ''; } else if (k === '\n') { l.push(c.replace(/\r$/, '')); L.push(l); l = []; c = ''; } else c += k; } if (c || l.length) { l.push(c); L.push(l); } return L; }
const linhas = lerCsv(readFileSync(M, 'utf8').replace(/^﻿/, '')); const cab = linhas[0]; const iI = cab.indexOf('Implementação'), iT = cab.indexOf('Teste'); let iV = cab.indexOf('Validação'); if (iV < 0) { iV = cab.length; cab.push('Validação'); }
const tabStatus = new Map(base.tabelas.tabelas.map((t) => [t.id, t.status])); let semPar = 0;
for (const l of linhas.slice(1)) { const p = todos.get(l[0]); if (!p) { semPar++; l[iV] ??= 'pendente de revisão humana'; continue; } l[iI] = p.statusImplementacao; l[iT] = p.statusTeste; const id = p.tipo === 'tabela' && l[0].match(/([A-G]-\d+)/)?.[1]; l[iV] = id && /^validada/.test(tabStatus.get(id) ?? '') ? 'validada pela usuária' : 'pendente de revisão humana'; }
const cel = (s) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
writeFileSync(M, '﻿' + linhas.map((l) => l.map(cel).join(';')).join('\r\n') + '\r\n');

// Relatório
const ni = naoImplementados(motor); const porGrupo = [...new Set(casos.map((c) => c.grupo))]; const sem = motor.regras.filter((r) => situacao.get(r.id) !== 'testada com caso da norma');
const num = { par: [...todos.values()].length, imp: [...todos.values()].filter((p) => p.statusImplementacao.startsWith('implementado')).length, test: [...todos.values()].filter((p) => p.statusTeste === 'testado').length };
const e = (s) => String(s).replace(/\|/g, '\\|');
writeFileSync(arq('documentos/relatorio-validacao.md'), `# Relatório de validação do AeroSim 154

Gerado por \`npm run validar\` em ${new Date().toLocaleDateString('pt-BR')}. Base: RBAC nº 154, Emenda ${base.norma.emenda}, arquivo ${base.norma.nome}, SHA-256 ${base.norma.sha256}.

## Resumo

| Item | Quantidade |
|---|---|
| Testes executados | ${casos.length} |
| Testes aprovados | ${casos.length - falhas.length} |
| Testes com falha | ${falhas.length} |
| Trechos extraídos (parágrafos, notas, figuras, definições e apêndices) | ${num.par} |
| Trechos com regra ou tabela implementada | ${num.imp} |
| Trechos com todas as regras testadas por caso próprio | ${num.test} |
| Regras extraídas | ${motor.regras.length} |
| Regras testadas com valor digitado a partir da norma | ${conta((s) => s === 'testada com caso da norma')} |
| Regras só com números conferidos no texto | ${conta((s) => s.startsWith('números'))} |
| Regras sem caso próprio (em geral, obrigatoriedades) | ${conta((s) => s === 'sem caso próprio')} |
| Regras com valor lido de figura | ${conta((s) => s.startsWith('valor lido'))} |
| Parágrafos com obrigação e sem regra automática | ${ni.length} |

Teste aprovado quer dizer que o programa reproduz o valor lido na norma. Não quer dizer que a leitura foi validada por especialista: a validação humana está registrada na coluna "Validação" da matriz.

## Falhas

${falhas.length ? falhas.map((c) => `- **${c.nome}** (${c.fonte || c.grupo}): ${c.erro}`).join('\n') : 'Nenhuma.'}

## Testes executados

${porGrupo.map((g) => `### ${g}\n\n| Teste | Fonte | Regras | Resultado |\n|---|---|---|---|\n${casos.filter((c) => c.grupo === g).map((c) => `| ${e(c.nome)} | ${e(c.fonte || '—')} | ${c.regras.join(', ') || '—'} | ${c.ok ? 'aprovado' : 'FALHOU'} |`).join('\n')}`).join('\n\n')}

## Regras sem caso de teste próprio

| Regra | Elemento | Requisito | Referência | Situação |
|---|---|---|---|---|
${sem.map((r) => `| ${r.id} | ${e(r.elemento)} | ${e(r.grandeza)} | ${r.ref} | ${situacao.get(r.id)} |`).join('\n')}

## Requisitos não implementados

Parágrafos das Subpartes B a F com obrigação expressa e sem regra automática. Em geral são qualitativos.

${ni.map((p) => `- ${p.ref} (p. ${p.pagina}): ${p.texto.slice(0, 140).replace(/\s+/g, ' ')}${p.texto.length > 140 ? '…' : ''}`).join('\n')}
`);
console.log(`${casos.length - falhas.length} de ${casos.length} testes aprovados. Linhas da matriz sem correspondência: ${semPar}.`);
for (const c of falhas) console.log(`FALHOU ${c.nome}: ${c.erro}`);
process.exitCode = falhas.length ? 1 : 0;
