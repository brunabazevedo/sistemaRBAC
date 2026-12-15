import test from 'node:test';
import { CASOS } from './casos-sistema.mjs';

for (const c of CASOS) test(`[${c.grupo}] ${c.nome}${c.fonte ? ' (' + c.fonte + ')' : ''}`, c.fn);
