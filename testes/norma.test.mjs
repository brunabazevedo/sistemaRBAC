import test from 'node:test';
import { CASOS } from './casos-norma.mjs';

for (const c of CASOS) test(`[${c.grupo}] ${c.nome}${c.fonte ? ' (' + c.fonte + ')' : ''}`, c.fn);
