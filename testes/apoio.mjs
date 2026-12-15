// Carrega a base e oferece atalhos para montar configurações e ler resultados.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarMotor } from '../js/motor/avaliador.js';
import { analisar } from '../js/motor/conformidade.js';
import { exemplo, novo } from '../js/estado.js';

export const ler = (n) => JSON.parse(readFileSync(new URL(`../dados/${n}.json`, import.meta.url), 'utf8'));
export const base = { norma: ler('norma'), abc: ler('requisitos-abc'), defg: ler('requisitos-defg'), tabelas: ler('tabelas-rbac154'), definicoes: ler('definicoes'), apendices: ler('apendices') };
export const motor = criarMotor(base);
export const HOJE = '2026-12-15';

const COMP = { 1: 700, 2: 1000, 3: 1500, 4: 2000 }, ENV = { A: 10, B: 20, C: 30, D: 45, E: 60, F: 70 }, OMG = { '<4,5': 4, '4,5-6': 5, '6-9': 7, '9-15': 12 };
export const aeronave = (n, l, o = '6-9', x = {}) => novo('aeronaves', 'v1', { modelo: `${n}${l}`, comprimentoBasicoM: COMP[n], envergaduraM: ENV[l], omgwsM: OMG[o], baseRodasM: 14, comprimentoM: 30, alturaM: 10, motores: 2, olhoRodaM: 4, ...x });

/** cfg('4E', { omg, aer, ad, pista, taxi, patio }): exemplo alterado. */
export function cfg(codigo, { omg, aer, ad, pista, taxi, patio } = {}) {
  const c = exemplo();
  if (codigo) c.aeronaves = [aeronave(codigo[0], codigo[1], omg, aer)];
  Object.assign(c.aerodromo, ad); Object.assign(c.pistas[0], pista); Object.assign(c.taxis[0], taxi); Object.assign(c.patios[0], patio);
  return c;
}
export const res = (c, regra, variante, inst) => {
  const r = motor.avaliar(c).resultados.filter((x) => x.regraId === regra && (!inst || x.instancia === inst) && (!variante || variante.test(x.variante ?? '')));
  assert.ok(r.length, `sem resultado para ${regra} ${variante ?? ''}`); return r[0];
};
export const vale = (c, regra, esperado, variante) => { const r = res(c, regra, variante); assert.equal(r.estado, 'calculado', `${regra}: ${r.estado} (${r.faltam})`); assert.deepEqual(r.valor, esperado, regra); };
export const estado = (c, regra, esperado, variante) => assert.equal(res(c, regra, variante).estado, esperado, regra);
export const situacao = (c, regra, variante, hoje = HOJE) => analisar(motor, c, motor.avaliar(c), hoje).find((x) => x.regraId === regra && (!variante || variante.test(x.variante ?? '')));
export { assert };
