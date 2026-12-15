# Conferência das regras das Subpartes A, B e C

Gerado de `dados/requisitos-abc.json`. Operadores: min = não inferior a; max = não superior a; ajuste = soma ou redução sobre outra regra. Observações são da transcrição, não da norma.

## R-001 · Código de referência: número do código

154.13(e), p. 5 · igual · Tabela A-1a

Depende de: maior comprimento básico de pista da frota

## R-002 · Código de referência: letra do código

154.13(f), p. 5 · igual · Tabela A-1b

Depende de: maior envergadura da frota

## R-003 · Dados do aeródromo: acurácia da elevação do aeródromo

154.105(a), p. 18 · max · m

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 0,5 | 154.105(a) |

## R-004 · Dados do aeródromo: acurácia das elevações de cabeceira, fim de pista e pontos intermediários

154.105(b), p. 18 · max · m

| Condição | Valor | Parágrafo |
|---|---|---|
| tipo de pista: não-precisão; aviação civil internacional: sim | 0,5 | 154.105(b) |

## R-005 · Dados do aeródromo: acurácia das elevações de cabeceira, fim de pista e zona de toque

154.105(c), p. 18 · max · m

| Condição | Valor | Parágrafo |
|---|---|---|
| tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III | 0,25 | 154.105(c) |

## R-006 · Pavimento: método de divulgação da resistência

154.111(b), p. 20 · igual

| Condição | Valor | Parágrafo |
|---|---|---|
| peso de rampa (kg): >5700 | ACR-PCR | 154.111(b)(1) |
| peso de rampa (kg): <=5700 | peso máximo permitido da aeronave e a pressão máxima permitida dos pneus | 154.111(b)(2) |

Depende de: peso de rampa

## R-007 · Ponto de teste de altímetro: desvio em relação à elevação média do ponto

154.113(c), p. 20 · max · m

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 3 | 154.113(c) |

## R-008 · Pista de pouso e decolagem: área limpa e nivelada entre a área fora de serviço e a cabeceira recuada

154.201(b)(2), p. 21 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| cabeceira deslocada por pista fora de serviço: sim | 60 | 154.201(b)(2) |

Depende de: RESA

## R-009 · Pista de pouso e decolagem: largura da pista

154.201(d), p. 21 · min · m · Tabela C-1

Depende de: número do código, OMGWS

- *Observação:* Células "-": combinação não especificada na norma (decisão da usuária).

## R-010 · Pista de pouso e decolagem: largura da pista (nota a da Tabela C-1)

154.201(d), p. 21 · min · m · Tabela C-1

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 1, 2; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III | 30 | 154.201(d) |

Regra: aplicar o maior entre o valor da tabela e 30 m

Depende de: número do código, tipo de pista

- *Observação:* Onde a tabela traz "-", o resultado é "combinação não especificada", exibindo também este mínimo da nota (decisão da usuária).

## R-011 · Pista de pouso e decolagem: distância entre eixos de pistas não-instrumento paralelas simultâneas

154.201(e)(1), p. 22 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4; tipo de pista: não-instrumento | 210 | 154.201(e)(1)(i) |
| número do código: 2; tipo de pista: não-instrumento | 150 | 154.201(e)(1)(ii) |
| número do código: 1; tipo de pista: não-instrumento | 120 | 154.201(e)(1)(iii) |

- *Observação:* Usa o maior número de código entre as duas pistas.

## R-012 · Pista de pouso e decolagem: distância entre eixos de pistas instrumento paralelas simultâneas

154.201(e)(2), p. 22 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III; operação paralela: aproximações independentes | 1035 | 154.201(e)(2)(i) |
| tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III; operação paralela: aproximações dependentes | 915 | 154.201(e)(2)(ii) |
| tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III; operação paralela: decolagens independentes | 760 | 154.201(e)(2)(iii) |
| tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III; operação paralela: operações segregadas | 760 | 154.201(e)(2)(iv) |

Depende de: modo de operação paralela

- *Observação:* 154.201(e)(4) admite outras combinações conforme norma do DECEA.

## R-013 · Pista de pouso e decolagem: ajuste por decalagem em operações paralelas segregadas

154.201(e)(3), p. 22 · ajuste · m · exceção/condicional

| Condição | Valor | Parágrafo |
|---|---|---|
| decalagem: aproximando-se da aeronave em pouso | -30 | 154.201(e)(3)(i) |
| decalagem: afastando-se da aeronave em pouso | 30 | 154.201(e)(3)(ii) |

Regra: 30 m para cada 150 m de decalagem; redução limitada a um mínimo de 300 m

Depende de: 154.201(e)(2)(iv)

- *Observação:* Frações de 150 m: não tratar como proporcional (decisão da usuária). Interpretação da transcrição: só trechos completos de 150 m são ajustados; havendo fração restante, sinalizar necessidade de avaliação técnica.

## R-014 · Acostamento de pista: obrigatoriedade

154.203(a)(1), p. 23 · aplicavel

| Condição | Valor | Parágrafo |
|---|---|---|
| letra do código: D, E, F | deve haver acostamento | 154.203(a)(1) |

Depende de: letra do código

## R-015 · Acostamento de pista: largura total da pista com acostamentos

154.203(b), p. 23 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| letra do código: D, E; OMGWS (m): 9-15 | 60 | 154.203(b)(1) |
| letra do código: F; OMGWS (m): 9-15; motores: 2 ou 3 | 60 | 154.203(b)(2) |
| letra do código: F; OMGWS (m): 9-15; motores: 4 ou mais | 75 | 154.203(b)(3) |

Depende de: letra do código, OMGWS, número de motores

- *Observação:* Letras D, E ou F com OMGWS menor que 9 m: acostamento exigido, mas sem largura especificada.

## R-016 · Acostamento de pista: distância do eixo até a qual o acostamento deve suportar a aeronave

154.203(d)(1), p. 23 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 30 | 154.203(d)(1) |

## R-017 · Acostamento de pista: largura total pavimentada de pista e acostamento

154.203(e)(2), p. 24 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| letra do código: F | 60 | 154.203(e)(2) |

Depende de: letra do código

## R-018 · Área de giro: obrigatoriedade

154.205(a)(1), p. 24 · aplicavel

| Condição | Valor | Parágrafo |
|---|---|---|
| letra do código: D, E, F; cabeceira servida por pista de táxi ou área de giro de táxi: não | deve haver área de giro | 154.205(a)(1) |

Depende de: letra do código, configuração das pistas de táxi

## R-019 · Área de giro: afastamento entre rodas e borda

154.205(a)(5), p. 25 · min · m · Tabela C-2

Depende de: OMGWS, base de rodas

## R-020 · Área de giro: largura do acostamento

154.205(e)(2), p. 26 · relacao

Regra: cobrir o motor externo da aeronave mais crítica e superar o acostamento da pista associada

Depende de: posição do motor externo, largura do acostamento da pista

## R-021 · Faixa de pista: comprimento da faixa além da pista ou zona de parada

154.207(b)(1), p. 27 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 2, 3, 4 | 60 | 154.207(b)(1)(i) |
| número do código: 1; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 60 | 154.207(b)(1)(ii) |
| número do código: 1; tipo de pista: não-instrumento | 30 | 154.207(b)(1)(iii) |

Depende de: número do código, tipo de pista, stopway

## R-022 · Faixa de pista: semilargura da faixa a partir do eixo

154.207(c), p. 27 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III | 140 | 154.207(c)(1)(i) |
| número do código: 1, 2; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III | 70 | 154.207(c)(1)(ii) |
| número do código: 3, 4; tipo de pista: não-precisão | 140 | 154.207(c)(2)(i) |
| número do código: 1, 2; tipo de pista: não-precisão | 70 | 154.207(c)(2)(ii) |
| número do código: 4; tipo de pista: não-instrumento | 75 | 154.207(c)(3)(i) |
| número do código: 3; tipo de pista: não-instrumento | 55 | 154.207(c)(3)(ii) |
| número do código: 2; tipo de pista: não-instrumento | 40 | 154.207(c)(3)(iii) |
| número do código: 1; tipo de pista: não-instrumento | 30 | 154.207(c)(3)(iv) |

Depende de: número do código, tipo de pista

## R-023 · Faixa de pista: distância do eixo sem objetos fixos (exceto auxílios visuais frangíveis)

154.207(d)(2), p. 28 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 1; tipo de pista: não-instrumento | 30 | 154.207(d)(2)(i) |
| número do código: 2; tipo de pista: não-instrumento | 40 | 154.207(d)(2)(ii) |
| número do código: 1, 2; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 45 | 154.207(d)(2)(iii) |
| número do código: 3, 4; letra do código: A, B, C, D, E | 60 | 154.207(d)(2)(iv) |
| tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III; letra do código: F | 70 | 154.207(d)(2)(v) |

Depende de: número do código, letra do código, tipo de pista

- *Observação:* Letra F com código 3 ou 4 em pista não-instrumento ou de não-precisão: excluída do item (iv) e não coberta pelo (v). Combinação não especificada.
- *Observação:* Letra F em aproximação de precisão com código 1 ou 2 atende a (iii), 45 m, e (v), 70 m, ao mesmo tempo: adotar 70 m, o mais restritivo, citando os dois itens (decisão da usuária).

## R-024 · Faixa de pista: distância do eixo até a qual objeto fixo não pode ultrapassar a cota do eixo

154.207(d)(4)(i), p. 28 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 1, 2; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 62,5 | 154.207(d)(4)(i)(A) |
| número do código: 3, 4; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 100 | 154.207(d)(4)(i)(B) |

Depende de: número do código, tipo de pista

- *Observação:* Aplica-se após a faixa preparada.

## R-025 · Faixa de pista: rampa ascendente transversal que objetos fixos não podem ultrapassar

154.207(d)(4), p. 28 · max · %

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 5 | 154.207(d)(4)(ii) |
| tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 5 | 154.207(d)(4)(iii) |

Depende de: cota do objeto, distância ao eixo, 154.207(e)

- *Observação:* (ii) parte do término da faixa preparada; (iii) parte da cota do eixo, após as distâncias de (i).

## R-026 · Faixa de pista: semilargura da área nivelada (faixa preparada)

154.207(e), p. 29 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 75 | 154.207(e)(1)(i) |
| número do código: 1, 2; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 40 | 154.207(e)(1)(ii) |
| número do código: 4; tipo de pista: não-instrumento | 75 | 154.207(e)(2)(i) |
| número do código: 3; tipo de pista: não-instrumento | 55 | 154.207(e)(2)(ii) |
| número do código: 2; tipo de pista: não-instrumento | 40 | 154.207(e)(2)(iii) |
| número do código: 1; tipo de pista: não-instrumento | 30 | 154.207(e)(2)(iv) |

Depende de: número do código, tipo de pista

## R-027 · Faixa de pista: extensão antes do início da pista preparada contra erosão

154.207(e)(4), p. 29 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 30 | 154.207(e)(4) |

## R-028 · Faixa de pista: semilargura da faixa preparada quanto à resistência

154.207(g), p. 30 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 75 | 154.207(g)(1)(i) |
| número do código: 1, 2; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 40 | 154.207(g)(1)(ii) |
| número do código: 4; tipo de pista: não-instrumento | 75 | 154.207(g)(3)(i) |
| número do código: 3; tipo de pista: não-instrumento | 55 | 154.207(g)(3)(ii) |
| número do código: 2; tipo de pista: não-instrumento | 40 | 154.207(g)(3)(iii) |
| número do código: 1; tipo de pista: não-instrumento | 30 | 154.207(g)(3)(iv) |

Depende de: número do código, tipo de pista

## R-029 · RESA: comprimento a partir do final da faixa de pista

154.209(b)(1), p. 30 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4 | 90 | 154.209(b)(1) |
| número do código: 1, 2; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 90 | 154.209(b)(1) |

Depende de: número do código, tipo de pista

- *Observação:* Pista não-instrumento com código 1 ou 2: 154.209(a)(1) exige RESA, mas o parágrafo (b)(1) não dá comprimento. Combinação não especificada.

## R-030 · RESA: largura

154.209(b)(2), p. 31 · relacao · m

Regra: largura da RESA >= 2 x largura de pista requerida para a aeronave crítica

Depende de: 154.201(d), Tabela C-1, 154.201(d), nota a

- *Observação:* Usa a largura REQUERIDA, não a existente. Se a C-1 não especifica a largura, a RESA também fica sem valor calculável.

## R-031 · RESA: dimensões que a ANAC poderá exigir (hipóteses de 154.601(a)(2) a (a)(5))

154.209(b)(4), p. 31 · min · m · exceção/condicional

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 1, 2; tipo de pista: não-instrumento | 30 | 154.209(b)(4)(i) |
| número do código: 1, 2; tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 120 | 154.209(b)(4)(ii) |
| número do código: 3, 4 | 240 | 154.209(b)(4)(iii) |

Regra: valores são comprimentos; largura >= largura da faixa preparada na cabeceira

Depende de: 154.601, 154.207(e)

- *Observação:* Depende de decisão da ANAC; não é exigência automática.

## R-032 · Clearway: comprimento

154.211(b), p. 32 · max · m

Regra: comprimento <= 0,5 x TORA

Depende de: TORA

## R-033 · Clearway: semilargura a partir do prolongamento do eixo

154.211(c)(1), p. 32 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| tipo de pista: não-precisão, precisão Cat. I, precisão Cat. II, precisão Cat. III | 75 | 154.211(c)(1)(i) |
| tipo de pista: não-instrumento | metade da largura da faixa de pista | 154.211(c)(1)(ii) |

Depende de: tipo de pista, 154.207(c)

## R-034 · Stopway: largura

154.213(a), p. 33 · igual · m

Regra: largura da stopway = largura da pista associada

Depende de: largura da pista

## R-035 · Área de rádio-altímetro: extensão antes da cabeceira

154.215(b), p. 33 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 300 | 154.215(b) |

## R-036 · Área de rádio-altímetro: distância lateral ao prolongamento do eixo

154.215(c), p. 33 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 60 | 154.215(c) |
| estudo aeronáutico favorável: sim | 30 | 154.215(c) |

- *Observação:* 30 m só com circunstâncias especiais e estudo aeronáutico.

## R-037 · Pista de táxi: afastamento entre a roda externa e a borda

154.217(a)(3), p. 34 · min · m · Tabela C-3

Depende de: OMGWS, base de rodas

- *Observação:* OMGWS de 6 m a 9 m em trecho retilíneo: necessita de avaliação técnica específica (decisão da usuária).

## R-038 · Pista de táxi: largura de trechos retilíneos

154.217(b)(1), p. 34 · min · m · Tabela C-4

Depende de: OMGWS

## R-039 · Pista de táxi: distâncias de separação

154.217(e)(1), p. 37 · min · m · Tabela C-5

Depende de: letra do código, número do código, tipo de pista

- *Observação:* A NOTA 3 admite distâncias menores citando 154.5(c) e 154.5(c)-I; o parágrafo 154.5(c)-I não existe no arquivo.

## R-040 · Pista de táxi de saída rápida: raio da curva de saída

154.217(i)(1), p. 38 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4 | 550 | 154.217(i)(1)(i) |
| número do código: 1, 2 | 275 | 154.217(i)(1)(ii) |

Depende de: número do código

## R-041 · Pista de táxi de saída rápida: velocidade de saída em pista molhada

154.217(i)(1)-I, p. 38 · projeto · km/h

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 3, 4 | 93 | 154.217(i)(1)-I(i) |
| número do código: 1, 2 | 65 | 154.217(i)(1)-I(ii) |

Depende de: número do código

## R-042 · Pista de táxi de saída rápida: ângulo de interseção com a pista

154.217(i)(4), p. 39 · intervalo · graus

| Condição | Valor | Parágrafo |
|---|---|---|
| sempre | 25 a 45 | 154.217(i)(4) |

- *Observação:* Preferencialmente 30º.

## R-043 · Ponte em pista de táxi: largura capaz de suportar aeronaves

154.217(j)(1), p. 39 · relacao · m

Regra: largura da ponte >= largura da área nivelada da faixa de pista de táxi, salvo amparo lateral comprovado

Depende de: 154.221(d)

## R-044 · Acostamento de pista de táxi: largura total da pista de táxi com acostamentos, trecho retilíneo

154.219(a), p. 39 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| letra do código: F | 44 | 154.219(a)(1) |
| letra do código: E | 38 | 154.219(a)(2) |
| letra do código: D | 34 | 154.219(a)(3) |
| letra do código: C | 25 | 154.219(a)(4) |

Depende de: letra do código

## R-045 · Faixa de pista de táxi: semilargura da faixa a partir do eixo

154.221(b), p. 40 · min · m · Tabela C-5

Regra: coluna 11 (D2)

Depende de: letra do código

## R-046 · Faixa de pista de táxi: semilargura da área nivelada a partir do eixo

154.221(d), p. 40 · min · m

| Condição | Valor | Parágrafo |
|---|---|---|
| OMGWS (m): <4,5 | 10,25 | 154.221(d)(1) |
| OMGWS (m): 4,5-6 | 11 | 154.221(d)(2) |
| OMGWS (m): 6-9 | 12,50 | 154.221(d)(3) |
| OMGWS (m): 9-15; letra do código: D | 17 | 154.221(d)(4) |
| OMGWS (m): 9-15; letra do código: E | 19 | 154.221(d)(5) |
| OMGWS (m): 9-15; letra do código: F | 22 | 154.221(d)(6) |

Depende de: OMGWS, letra do código

- *Observação:* OMGWS de 9 m a 15 m com letra A, B ou C: combinação não especificada.

## R-047 · Posição de espera: distância ao eixo da pista

154.223(b)(1), p. 41 · min · m · Tabela C-6

Depende de: número do código, tipo de pista, áreas críticas ILS/MLS, superfície de transição interna

## R-048 · Posição de espera: acréscimo aos 90 m por elevação do aeródromo

154.223(b)(2), p. 42 · ajuste · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 4; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III; elevação (m): 700-2000 | 1 metro para cada 100 m | 154.223(b)(2)(i) |
| número do código: 4; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III; elevação (m): 2000-4000 | 13 m, mais 1,5 m para cada 100 m | 154.223(b)(2)(ii) |
| número do código: 4; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III; elevação (m): 4000-5000 | 43 m, mais 2 m para cada 100 m | 154.223(b)(2)(iii) |

Depende de: 154.223(b)(1), Tabela C-6, elevação

- *Observação:* Frações de 100 m: não tratar como proporcional (decisão da usuária). Interpretação da transcrição: só trechos completos de 100 m são somados; havendo fração restante, sinalizar necessidade de avaliação técnica.
- *Observação:* Não há regra acima de 5.000 m.

## R-049 · Posição de espera: acréscimo por posição acima da cabeceira

154.223(b)(3), p. 42 · ajuste · m

| Condição | Valor | Parágrafo |
|---|---|---|
| número do código: 4; tipo de pista: precisão Cat. I, precisão Cat. II, precisão Cat. III | 5 | 154.223(b)(3) |

Regra: 5 m para cada metro acima da cabeceira

Depende de: elevação da posição de espera, elevação da cabeceira

## R-050 · Pátio: afastamento entre aeronave e objetos

154.225(e)(1), p. 44 · min · m · Tabela C-7

Depende de: letra do código

## R-051 · Pátio: redução do afastamento em posição nose in

154.225(e)(2), p. 45 · permissao · exceção/condicional

| Condição | Valor | Parágrafo |
|---|---|---|
| letra do código: D, E, F; posição nose in: sim | podem ser reduzidos | 154.225(e)(2) |

Depende de: letra do código

- *Observação:* A norma não dá o valor reduzido: necessita de avaliação técnica específica.
