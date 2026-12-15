# sistemaRBAC
Ferramenta educativa da área de Engenharia de Transportes: Aplicabilidade dos conceitos previstos no RBAC n. 154

## AeroSim 154

Sistema web que calcula os requisitos de projeto de um aeródromo a partir do código de referência, da frota e do tipo de operação, desenha a planta em escala e compara dois cenários.

> **Ferramenta acadêmica e não oficial.** Os resultados são preliminares. Não substituem projeto, estudo aeronáutico, avaliação de pavimento, certificação ou decisão da ANAC.

**Base normativa:** RBAC nº 154, Emenda nº 09 (Resolução nº 802, de 18.05.2026), lida exclusivamente do arquivo `documentos/RBAC154EMD09-Retificado.pdf`. O documento não informa a data de vigência da emenda. A versão aparece no cabeçalho do sistema e em todos os relatórios.

## Instalação

É preciso ter o [Node.js](https://nodejs.org) 20 ou mais recente. O projeto não tem dependências, então não há `npm install`.

## Execução

```
npm start
```

Abra `http://localhost:5154`. Para usar outra porta: `npm start -- 8080`.

Abrir o `index.html` direto do disco não funciona, porque o navegador bloqueia a leitura da base normativa fora de um servidor.

### Vercel

O site é estático. O arquivo `vercel.json` já define que não há instalação nem compilação e que a raiz do repositório é a pasta publicada. Basta importar o repositório na Vercel e manter as opções sugeridas.

## Utilização

1. **Comece pelo exemplo.** O sistema abre com um aeródromo hipotético 3C. O botão **Novo** começa do zero.
2. **Preencha os dados** nas páginas de aeródromo, aeronaves, pistas, táxis e pátios. Campo vazio significa "não informado" e nunca é tratado como zero.
3. **Veja a planta** na Visão geral. Ela pode mostrar as dimensões efetivas ou os mínimos da norma. Clique em um elemento para ver os requisitos dele.
4. **Compare cenários.** O Cenário B acompanha o A até ser alterado. Em Comparação de cenários há simulações prontas, entre elas substituir uma aeronave e incluir outra na frota.
5. **Leia a conformidade.** Cada requisito mostra o valor exigido, o efetivo, a situação, a memória de cálculo, o parágrafo e a página do PDF.
6. **Exporte** em Relatórios: CSV, JSON ou impressão em PDF.

Os dados ficam no navegador. Use **Salvar** e **Abrir** para guardar a configuração em arquivo ou levá-la a outro computador. Nada é enviado a servidores.

As aeronaves prontas são fictícias. Para uma aeronave real, use os dados do fabricante.

### Situações possíveis de um requisito

| Situação | Significado |
|---|---|
| Atende ao requisito | O valor efetivo cumpre o exigido |
| Não atende ao requisito | O valor efetivo não cumpre o exigido |
| Sujeito a condição ou disposição transitória | Depende de prazo ou condição da norma, como os da seção 154.601 |
| Necessita de avaliação técnica específica | A norma exige julgamento ou estudo |
| Combinação não especificada na norma | A tabela não traz valor para o caso |
| Dados insuficientes | Falta informar algum dado |
| Não aplicável | A condição do requisito não ocorre |
| Requisito ainda não implementado ou validado | Há obrigação no texto sem regra automática |

O sistema não declara conformidade total enquanto houver pendências.

## Metodologia

- **Extração.** Parágrafos, tabelas, notas, definições e apêndices foram extraídos do PDF para arquivos JSON, com referência e página. O cálculo lê esses arquivos e não usa inteligência artificial.
- **Tabelas.** Não há interpolação. Célula sem valor vira "combinação não especificada".
- **Frota.** Cada parâmetro crítico é definido pela aeronave mais exigente para ele. Assim, o número, a letra e a bitola externa (OMGWS) podem vir de aeronaves diferentes. Se faltar um dado em qualquer aeronave, o parâmetro crítico fica indeterminado.
- **Notas e apêndices.** NOTAS são mostradas como informação e os apêndices de orientação, como orientação. Nenhum deles vira requisito obrigatório por decisão do sistema.

### Decisões de interpretação

| Item | Decisão adotada |
|---|---|
| 154.305(gg) | RVR de 350 m |
| 154.305(x)(1)(ii) | O "ou" vale ao pé da letra |
| 154.309(e)(1)(i) | Sinalizador de eixo exigido com código 1 ou 2 e sem luzes de borda nem de eixo de táxi |
| Acréscimos por degrau (elevação, por exemplo) | Só degraus completos são calculados. O restante é indicado para avaliação técnica |
| Tabela C-3, trechos retilíneos com OMGWS de 6 m a menos de 9 m | Necessita de avaliação técnica |

A página Metodologia e limitações, no próprio sistema, traz a lista completa.

## Estrutura

```
index.html            página única
css/                  aparência e folha de impressão
js/app.js             inicialização e eventos
js/campos.js          definição dos campos dos formulários
js/estado.js          cenários, exemplo e gravação local
js/motor/             regras, tabelas, conformidade, transição e comparação
js/calculo/           distâncias e geometria da planta
js/visual/            desenho SVG, zoom e seleção
js/ui/                páginas e componentes
js/exportacao/        CSV, JSON e relatório
dados/                base normativa em JSON
documentos/           PDF da norma, conferências, matriz e relatório de validação
scripts/              servidor local e validação
testes/               casos da norma e do sistema
```

## Testes e validação

```
npm test          executa os testes
npm run validar   executa os testes e atualiza o relatório e a matriz
```

- `documentos/relatorio-validacao.md`: testes executados, falhas e requisitos ainda sem validação.
- `documentos/matriz-rastreabilidade.csv`: cada trecho da norma com a situação de extração, implementação, teste e validação.

Teste aprovado indica que o programa reproduz o valor lido na norma. Não indica que a leitura foi validada por especialista.

## Limitações

- Parte das obrigações do texto não tem regra automática, em geral por serem qualitativas. Elas aparecem como "ainda não implementado" e na matriz.
- A maioria das tabelas aguarda validação humana.
- Os valores de R-156 e R-157 (posição das unidades PAPI e APAPI) foram lidos da Figura D-15 e devem ser conferidos no PDF.
- A norma cita documentos que não fazem parte da base, como outros regulamentos e manuais. Eles são listados como dependência, sem valores presumidos.
- A planta é esquemática: usa pistas retas e não representa relevo, edificações nem traçados reais.
- O sistema não calcula o comprimento de pista necessário, a resistência do pavimento nem superfícies limitadoras de obstáculos fora do RBAC nº 154.