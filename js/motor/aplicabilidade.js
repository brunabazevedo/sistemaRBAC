// Onde cada elemento da norma se aplica: aba, escopo e condição de existência.
// quando(ctx) devolve true, false ou null (não dá para saber). exige: regras cuja obrigatoriedade torna o elemento aplicável.

const tem = (k) => (c) => c[k] ?? null;
const eh = (k, ...v) => (c) => (c[k] == null ? null : v.includes(c[k]));
const nao = (k) => (c) => (c[k] == null ? null : !c[k]);
const sempre = () => true;
const P = (aba, quando = sempre, x = {}) => ({ aba, escopo: 'pista', quando, ...x });
const T = (aba, quando = sempre, x = {}) => ({ aba, escopo: 'taxi', quando, ...x });
const Y = (aba, quando = sempre, x = {}) => ({ aba, escopo: 'patio', quando, ...x });
const A = (aba, quando = sempre, x = {}) => ({ aba, escopo: 'aerodromo', quando, ...x });
const dep = (id, instalado) => ({ exige: [id], instalado });
const X = 'auxilios';

export const ELEMENTOS = {
  'Código de referência': P('geral'),
  'Dados do aeródromo': P('geral'),
  'Pavimento': A('geral'),
  'Ponto de teste de altímetro': A('geral', tem('temPontoAltimetro')),
  'Pista de pouso e decolagem': P('pista'),
  'Acostamento de pista': P('pista'),
  'Área de giro': P('pista', null, dep('R-018', 'areaDeGiro')),
  'Faixa de pista': P('pista'),
  'RESA': P('pista'),
  'Clearway': P('pista', tem('clearway')),
  'Stopway': P('pista', tem('stopway')),
  'Área de rádio-altímetro': P('pista', tem('radioAltimetro')),
  'Pista de táxi': T('taxi'),
  'Pista de táxi de saída rápida': T('taxi', eh('tipoTaxi', 'saida_rapida')),
  'Ponte em pista de táxi': T('taxi', tem('temPonte')),
  'Acostamento de pista de táxi': T('taxi'),
  'Faixa de pista de táxi': T('taxi', (c) => (c.tipoTaxi == null ? null : c.tipoTaxi !== 'acesso_estacionamento')),
  'Posição de espera': T('taxi'),
  'Pátio': Y('patio'),
  'Indicador de direção de vento': A(X),
  'Indicador de direção de vento: iluminação': A(X),
  'Área de sinalização': A(X, tem('temAreaSinalizacao')),
  'Sinalização horizontal de designação de pista': P(X),
  'Sinalização horizontal de eixo de pista': P(X, null, dep('R-062')),
  'Sinalização horizontal de cabeceira': P(X, null, dep('R-066')),
  'Faixa transversal de cabeceira': P(X, null, dep('R-073')),
  'Setas antes da cabeceira recuada': P(X),
  'Sinalização horizontal de ponto de visada': P(X, null, dep('R-076', 'temPontoVisada')),
  'Sinalização horizontal de zona de toque': P(X, null, dep('R-078', 'temZonaToque')),
  'Sinalização horizontal de borda de pista': P(X, null, dep('R-085', 'temBordaHorizontal')),
  'Sinalização horizontal de eixo de pista de táxi': T(X, null, dep('R-088', 'temEixoTaxi')),
  'Sinalização horizontal melhorada de eixo de pista de táxi': T(X, tem('temEixoMelhorado')),
  'Sinalização horizontal da área de giro': P(X, null, dep('R-096')),
  'Sinalização horizontal de posição de espera de pista': T(X),
  'Sinalização de ponto de teste de VOR': A(X, tem('temPontoVor')),
  'Sinalização horizontal de posição de estacionamento': Y(X, null, dep('R-110')),
  'Linha de segurança de pátio': Y(X, tem('pavimentada')),
  'Sinalização horizontal de posição de espera em via de serviço': P(X),
  'Sinalização horizontal de instrução obrigatória': T(X, null, dep('R-114', 'temInstrucaoHorizontal')),
  'Sinalização horizontal de informação': T(X, tem('temInformacaoHorizontal')),
  'Luzes elevadas de aproximação': P(X, (c) => (c.alsTipo == null ? null : c.alsTipo !== 'nenhum')),
  'Farol de aeródromo': A(X, null, dep('R-121', 'temFarol')),
  'Farol de identificação': A(X, null, dep('R-124', 'temFarolIdentificacao')),
  'Sistema de luzes de aproximação': P(X),
  'Sistema de luzes de aproximação simples': P(X, eh('alsTipo', 'simples')),
  'Sistema de luzes de aproximação de precisão Categoria I': P(X, (c) => (c.tipoPista === 'precisao_cat1' ? true : c.tipoPista == null ? null : false)),
  'Sistema de luzes de aproximação de precisão Categorias II e III': P(X, eh('tipoPista', 'precisao_cat2', 'precisao_cat3')),
  'Sistema visual indicador de rampa de aproximação': P(X),
  'T-VASIS e AT-VASIS': P(X, eh('rampaTipo', 'T-VASIS', 'AT-VASIS')),
  'T-VASIS, AT-VASIS, PAPI e APAPI': P(X, (c) => (c.rampaTipo == null ? null : c.rampaTipo !== 'nenhum')),
  'PAPI e APAPI': P(X, eh('rampaTipo', 'PAPI', 'APAPI')),
  'Superfície de proteção contra obstáculos': P(X, (c) => (c.rampaTipo == null ? null : c.rampaTipo !== 'nenhum')),
  'Luzes de identificação de cabeceira': P(X, null, dep('R-160', 'temLuzIdentCabeceira')),
  'Luzes de borda de pista': P(X, null, dep('R-163', 'luzesDeBorda')),
  'Luzes de cabeceira': P(X, null, dep('R-168', 'luzesDeCabeceira')),
  'Luzes de barra lateral de cabeceira': P(X, null, dep('R-172', 'temBarraLateral')),
  'Luzes de fim de pista': P(X, null, dep('R-175')),
  'Luzes de eixo de pista': P(X, null, dep('R-179', 'luzesDeEixoDePista')),
  'Luzes de zona de toque': P(X, null, dep('R-183', 'temLuzZonaToque')),
  'Luzes de zona de toque simples': P(X, tem('temLuzToqueSimples')),
  'Luzes indicadoras de pista de táxi de saída rápida (RETILs)': T(X, null, dep('R-188', 'temRetil')),
  'Luzes de zona de parada (stopway)': P(X, null, dep('R-190')),
  'Luzes de eixo de pista de táxi': T(X, null, dep('R-192', 'luzesDeEixoDeTaxi')),
  'Luzes de eixo em pista de táxi de saída rápida': T(X, eh('tipoTaxi', 'saida_rapida'), dep('R-192', 'luzesDeEixoDeTaxi')),
  'Luzes de eixo em outras pistas de táxi de saída': T(X, eh('tipoTaxi', 'saida'), dep('R-192', 'luzesDeEixoDeTaxi')),
  'Luzes de eixo de táxi em pista de pouso e decolagem': P(X, tem('pistaUsadaComoTaxi')),
  'Luzes de borda de pista de táxi': T(X, null, dep('R-203', 'luzesDeBordaDeTaxi')),
  'Luzes da área de giro': P(X, null, dep('R-207', 'temLuzAreaGiro')),
  'Barra de parada': T(X, null, dep('R-210', 'barraDeParada')),
  'Luzes de posição intermediária de espera': T(X, null, dep('R-214')),
  'Luzes de proteção de pista, Configuração A': T(X),
  'Luzes de proteção de pista, Configuração B': T(X, eh('protecaoTipo', 'B')),
  'Luzes de proteção de pista': T(X, eh('protecaoTipo', 'A', 'B'), dep('R-217')),
  'Iluminação de pátio': Y(X, null, dep('R-220')),
  'Indicador de posição de parada': Y(X, tem('temIndicadorParada')),
  'A-VDGS': Y(X, tem('temAvdgs')),
  'Luzes de orientação de manobras de estacionamento': Y(X, tem('temLuzManobra')),
  'Luz de posição de espera em via de serviço': P(X, null, dep('R-230')),
  'Barra de entrada proibida': T(X, null, dep('R-232')),
  'Luzes de situação da pista, REL': P(X, tem('temRel')),
  'Luzes de situação da pista, THL': P(X, tem('temThl')),
  'Luzes de situação da pista': P(X, (c) => (c.temRel || c.temThl ? true : c.temRel === false && c.temThl === false ? false : null)),
  'Sinalização vertical': P(X),
  'Sinalização vertical: iluminação': P(X),
  'Sinalização vertical: retrorrefletiva e/ou iluminada': P(X),
  'Sinalização vertical de mensagem variável': P(X, tem('temMensagemVariavel')),
  'Sinalização vertical de instrução obrigatória': P(X, null, dep('R-242', 'sinalizacaoVerticalInstrucao')),
  'Sinalização vertical de informação': T(X, tem('temInformacaoVertical')),
  'Sinalização vertical de saída de pista': T(X, tem('temInformacaoVertical')),
  'Sinalização vertical de interseção de decolagem': T(X, tem('temIntersecaoDecolagem')),
  'Sinalização de identificação de aeródromo': A(X, tem('temIdentificacao')),
  'Sinalização vertical de posição de espera em via de serviço': P(X, null, dep('R-249')),
  'RDRS (distância remanescente de pista)': P(X, tem('rdrsInstalada')),
  'Baliza de borda de pista não pavimentada': P(X, nao('pavimentada')),
  'Baliza de borda de pista de táxi': T(X, null, dep('R-255')),
  'Sinalizador de eixo de pista de táxi': T(X, null, dep('R-257', 'sinalizadoresDeEixo')),
  'Baliza de contorno': A(X, tem('temBalizaContorno')),
  'Luzes indicadoras na entrada de área interditada': P('restrito', tem('interditada')),
  'Sinalização horizontal de interdição de pista': P('restrito', tem('interditada')),
  'Luzes de pista interditada': P('restrito', tem('interditada')),
  'Sinalização de faixa lateral de pista de táxi': T('restrito', tem('temFaixaLateral')),
  'Sinalização em V antes da cabeceira': P('restrito', null, dep('R-267')),
  'Luz indicadora de área fora de serviço': A('restrito', tem('temAreaForaServico')),
  'Sinalização vertical de área fora de serviço': P('restrito', tem('temAreaForaServico')),
  'Sinalizador de área fora de serviço': A('restrito', tem('temAreaForaServico')),
  'Sinalização horizontal de área fora de serviço': A('restrito', tem('temAreaForaServico')),
  'Fonte secundária de energia': P('eletrico'),
  'Iluminação de emergência (pista não-instrumento)': P('eletrico', (c) => (c.tipoPista == null || c.pistaPrincipal == null ? null : c.tipoPista === 'nao_instrumento' && c.pistaPrincipal)),
  'Sistema elétrico à prova de indicação inadequada por falha': P('eletrico'),
  'Sinalização vertical (Apêndice D)': P(X),
  'Vento de través': A('geral'),
  'Cabeceira recuada': P('pista', (c) => (c.cabeceiraDeslocada == null ? null : c.cabeceiraDeslocada !== false)),
  'RETILs': T(X, null, dep('R-188', 'temRetil')),
  'RDRS': P(X, tem('rdrsInstalada')),
};
// "Disposições transitórias" não são requisitos avaliados isoladamente: ver transicao.js
export const ehTransitoria = (regra) => regra.elemento.startsWith('Disposições transitórias');

/** Condições que distinguem partes de um mesmo requisito (viram linhas separadas), em vez de dados do aeródromo. */
export const SELETORES = new Set(['funcao', 'linha', 'trecho', 'plano', 'dimensao', 'cor', 'alturaLegendaMm', 'tipoSinalizador', 'padraoD5', 'sistema',
  'tipoBaliza', 'area', 'tipoFarol', 'anguloVertical', 'comprimentoBasicoM', 'baixaFrenagemFrequente', 'posicoesDeEspera', 'raioCurvaM', 'condicao',
  'qualidadeDeServicoDemonstrada', 'estudoAeronautico', 'semLuzesExternas', 'condicoesMeteorologicasAdequadas', 'extensao420Possivel', 'eixoEm']);

/** Seletores que a configuração permite descartar. */
export const FILTROS = {
  sistema: (v, c) => {
    if (v === 'simples') return c.alsTipo == null ? null : c.alsTipo === 'simples';
    if (v === 'REL') return c.temRel ?? null;
    if (v === 'THL') return c.temThl ?? null;
    return c.rampaTipo == null ? null : v.split('/').includes(c.rampaTipo);
  },
};

/** Quando nenhum caso se encaixa: true = a norma não especifica a combinação; false = o requisito não se aplica. */
export const SEM_VALOR = {
  'R-015': (c) => ['D', 'E', 'F'].includes(c.letraCodigo),
  'R-023': () => true,
  'R-029': () => true,
  'R-046': () => true,
  'R-048': (c) => c.precisao && c.numeroCodigo === 4 && c.elevacaoM > 5000,
};

export const ABAS = { geral: 'Dados gerais', pista: 'Pistas de pouso e decolagem', taxi: 'Pistas de táxi', patio: 'Pátios', auxilios: 'Auxílios visuais', restrito: 'Áreas de uso restrito', eletrico: 'Sistemas elétricos' };

export const ROTULOS = {
  tipoPista: 'tipo de pista', numeroCodigo: 'número do código', letraCodigo: 'letra do código', omgws: 'classe de OMGWS (m)', motores: 'número de motores',
  rvrM: 'RVR (m)', larguraPistaM: 'largura da pista (m)', usoNoturno: 'uso noturno', densidadeTrafego: 'densidade de tráfego', elevacaoM: 'elevação do aeródromo (m)',
  pavimentada: 'pavimentado', cabeceiraDeslocada: 'cabeceira deslocada', stopway: 'zona de parada', pesoRampaKg: 'peso de rampa (kg)', aviacaoInternacional: 'aviação civil internacional',
  cabeceiraDeslocadaPorPistaForaDeServico: 'deslocamento por pista fora de serviço', cabeceiraServidaPorTaxiOuAreaDeGiroDeTaxi: 'cabeceiras servidas por táxi ou área de giro de táxi',
  noseIn: 'posição nose in', extremidadePerpendicular: 'extremidade perpendicular ao eixo', faltaDeContraste: 'falta de contraste na borda', pistaUsadaComoTaxi: 'pista usada na circulação de táxi',
  eixoTaxiCoincidente: 'eixo de táxi coincidente com o da pista', areaDeGiro: 'área de giro', pistaDeDecolagem: 'pista somente de decolagem', acessoDeViaDeServicoAPista: 'via de serviço com acesso à pista',
  sinalizacaoVerticalInstrucao: 'sinalização vertical de instrução', operacionalmenteNecessario: 'reforço horizontal operacionalmente necessário', taxiSomenteSaida: 'táxi só de saída',
  condicaoFarol: 'condição para farol', identificavelPorOutrosMeios: 'identificável do ar por outros meios', condicaoRampa: 'condição de 154.305(j)(1)(i)', contrasteNecessario: 'maior contraste da cabeceira necessário',
  outrosAuxiliosDeAproximacao: 'outros auxílios luminosos de aproximação', luzesDeBorda: 'luzes de borda de pista', luzesDeCabeceira: 'luzes de cabeceira', usoParaDecolagem: 'pista usada para decolagem',
  taxiSaidaRapida: 'táxi de saída rápida', sistemaAvancadoDeSuperficie: 'sistema avançado de controle de superfície', luzesDeEixoDePista: 'luzes de eixo de pista', luzesDeEixoDeTaxi: 'luzes de eixo de táxi',
  luzesDeBordaDeTaxi: 'luzes de borda de táxi', posicaoIntermediaria: 'posição intermediária de espera', complementoLuminosoNecessario: 'complemento luminoso necessário', barraDeParada: 'barra de parada',
  viaDeServicoServePista: 'via de serviço com acesso à pista', rdrsInstalada: 'RDRS instalada', sinalizadoresDeEixo: 'sinalizadores de eixo de táxi', melhorarOrientacao: 'necessidade de melhorar a orientação',
  interceptadaPorPistaDeUsoNoturno: 'interceptada por pista de uso noturno', areaAnteriorPavimentada: 'área anterior à cabeceira pavimentada', comprimentoAreaAnteriorM: 'comprimento da área anterior (m)',
  adequadaParaAeronaves: 'área anterior adequada para aeronaves', pistaPrincipal: 'pista principal', designacaoEntreFaixas: 'designação entre as faixas',
  funcao: 'função', linha: 'linha', trecho: 'trecho', plano: 'plano', dimensao: 'dimensão', cor: 'cor', alturaLegendaMm: 'altura da legenda (mm)', tipoSinalizador: 'tipo', padraoD5: 'padrão da Figura D-5',
  sistema: 'sistema', tipoBaliza: 'tipo de baliza', area: 'área', tipoFarol: 'farol', anguloVertical: 'ângulo vertical', comprimentoBasicoM: 'comprimento básico (m)', baixaFrenagemFrequente: 'baixa frenagem frequente',
  posicoesDeEspera: 'posições de espera na interseção', raioCurvaM: 'raio da curva (m)', condicao: 'condição', qualidadeDeServicoDemonstrada: 'alternativa: qualidade de serviço demonstrada',
  estudoAeronautico: 'alternativa: estudo aeronáutico', semLuzesExternas: 'alternativa: aeródromo sem luzes externas', condicoesMeteorologicasAdequadas: 'alternativa: condições meteorológicas adequadas',
  extensao420Possivel: 'extensão de 420 m possível', eixoEm: 'eixo formado por',
  omgwsM: 'OMGWS (m)', baseRodasM: 'base de rodas (m)', comprimentoM: 'comprimento da pista (m)', larguraRequeridaM: 'largura requerida (m)', esperaElevM: 'elevação da posição de espera (m)', cabeceiraElevM: 'elevação da cabeceira (m)',
  alsTipo: 'sistema de luzes de aproximação', rampaTipo: 'indicador de rampa instalado', olhoRodaM: 'altura olho-roda (m)', envergaduraM: 'envergadura (m)', decalagemM: 'decalagem entre pistas (m)', decalagemSentido: 'sentido da decalagem',
  operacaoParalela: 'modo de operação paralela', paralela: 'pistas paralelas simultâneas', tipoTaxi: 'tipo de pista de táxi', protecaoTipo: 'luzes de proteção de pista', radioAltimetro: 'área de rádio-altímetro', clearway: 'zona desimpedida',
  interditada: 'área interditada', anguloPapi: 'ângulos da Figura D-16',
};
