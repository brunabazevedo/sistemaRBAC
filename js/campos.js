// Campos de configuração. Geram o formulário, os rótulos da comparação e o relatório.
// tipo: numero | texto | sn (sim/não/não informado) | lista | data | multi | aeronaves | pista
const TP = [['nao_instrumento', 'Não-instrumento (visual)'], ['nao_precisao', 'Instrumento: aproximação de não-precisão'], ['precisao_cat1', 'Instrumento: precisão Categoria I'], ['precisao_cat2', 'Instrumento: precisão Categoria II'], ['precisao_cat3', 'Instrumento: precisão Categoria III']];
const n = (campo, rotulo, un, ajuda, x = {}) => ({ campo, rotulo, tipo: 'numero', un, ajuda, ...x });
const s = (campo, rotulo, ajuda, x = {}) => ({ campo, rotulo, tipo: 'sn', ajuda, ...x });
const l = (campo, rotulo, opcoes, ajuda, x = {}) => ({ campo, rotulo, tipo: 'lista', opcoes: opcoes.map((o) => (Array.isArray(o) ? o : [o, o])), ajuda, ...x });

export const CAMPOS = {
  aerodromo: [
    ['Identificação e situação', [
      { campo: 'nome', rotulo: 'Nome do aeródromo', tipo: 'texto' },
      l('situacao', 'Situação', [['projeto', 'Projeto novo'], ['existente', 'Instalação existente']], 'Só instalações existentes podem usar regras de transição (154.5(d)).'),
      { campo: 'dataImplantacao', rotulo: 'Data de implantação ou cadastro', tipo: 'data', ajuda: 'Define quais disposições transitórias podem valer (154.601). Cada componente pode ter data própria.', quando: (a) => a.situacao === 'existente' },
      { campo: 'hipoteses', rotulo: 'Hipóteses de adequação que já ocorreram (154.601(a))', tipo: 'multi', quando: (a) => a.situacao === 'existente', opcoes: [['a1', '(1) substituição ou melhoria para operação mais exigente ou nova aeronave crítica'], ['a2', '(2) prazo em certificação operacional'], ['a3', '(3) prazo em contrato de concessão'], ['a4', '(4) prazo em programa de adequação'], ['a5', '(5) elevado risco operacional identificado']] },
    ]],
    ['Código de referência', [
      l('codigoModo', 'Origem do código', [['frota', 'Calculado pela frota (154.13)'], ['manual', 'Informado manualmente']], 'O código não define o comprimento da pista nem a resistência do pavimento (154.13(e), NOTA).'),
      l('numeroManual', 'Número do código', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], null, { quando: (a) => a.codigoModo === 'manual', numerico: true }),
      l('letraManual', 'Letra do código', ['A', 'B', 'C', 'D', 'E', 'F'], null, { quando: (a) => a.codigoModo === 'manual' }),
      n('omgwsManualM', 'OMGWS para o código manual', 'm', 'Largura exterior entre as rodas do trem principal. Vazio: usa a frota.', { quando: (a) => a.codigoModo === 'manual' }),
    ]],
    ['Operação', [
      s('usoNoturno', 'Operação noturna'), s('aviacaoInternacional', 'Usado pela aviação civil internacional'),
      l('densidadeTrafego', 'Densidade de tráfego', [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']], 'Vazio: calculada pelos movimentos na hora-pico (154.15(a)(35)).'),
      n('movPistaHora', 'Movimentos médios na hora-pico, por pista', 'mov', 'Usado se a densidade não for informada.'), n('movTotalHora', 'Movimentos médios na hora-pico, total', 'mov'),
      s('sistemaAvancado', 'Sistema avançado de controle e orientação de movimentos de superfície'), s('viaDeServicoServePista', 'Via de serviço com acesso à pista'),
    ]],
    ['Condições físicas e ambientais', [
      n('elevacaoM', 'Elevação do aeródromo', 'm', 'Acima de 700 m aumenta a distância da posição de espera em pista de precisão código 4 (154.223(b)(2)).', { negativo: true }),
      n('temperaturaRefC', 'Temperatura de referência', '°C', 'Registro (154.107). Não altera os requisitos implementados.', { negativo: true }),
      s('temPontoAltimetro', 'Ponto de teste de altímetro'),
    ]],
    ['Auxílios do aeródromo', [
      s('temIndicadorVento', 'Indicador de direção de vento'), s('temAreaSinalizacao', 'Área de sinalização'),
      l('condicaoFarol', 'Condição que exige farol', [['nenhuma', 'Nenhuma das condições'], 'navegação visual predominante', 'visibilidades reduzidas frequentes', 'aeródromo difícil de localizar do ar'], '154.305(d)(1)(i).'),
      s('temFarol', 'Farol de aeródromo'), s('identificavelPorOutrosMeios', 'Facilmente identificável do ar por outros meios'), s('temFarolIdentificacao', 'Farol de identificação'),
      s('temPontoVor', 'Ponto de teste de VOR'), s('temIdentificacao', 'Sinalização de identificação de aeródromo'), s('temBalizaContorno', 'Balizas de contorno'), s('temAreaForaServico', 'Área fora de serviço'),
    ]],
  ],
  aeronave: [
    ['Dados da aeronave', [
      { campo: 'modelo', rotulo: 'Modelo', tipo: 'texto' },
      n('comprimentoBasicoM', 'Comprimento básico de pista', 'm', 'Define o número do código. Obtenha no manual de voo.'), n('envergaduraM', 'Envergadura', 'm', 'Define a letra do código.'),
      n('omgwsM', 'OMGWS', 'm', 'Largura exterior entre as rodas do trem de pouso principal. Define larguras de pista e de táxi.'), n('baseRodasM', 'Base de rodas', 'm', 'Distância entre o trem de nariz e o principal.'),
      n('comprimentoM', 'Comprimento total', 'm'), n('alturaM', 'Altura', 'm'), n('motores', 'Número de motores', '', 'Afeta o acostamento na letra F.', { inteiro: true }),
      n('olhoRodaM', 'Altura olho-roda na aproximação', 'm', 'Usada na Tabela D-5 (PAPI e APAPI).'), n('pesoRampaKg', 'Peso máximo de rampa', 'kg'),
      { campo: 'acr', rotulo: 'ACR', tipo: 'texto', ajuda: 'Registro. O sistema não avalia capacidade de suporte.' }, n('pressaoPneusMPa', 'Pressão dos pneus', 'MPa'), { campo: 'desempenho', rotulo: 'Notas de desempenho', tipo: 'texto' },
    ]],
  ],
  pista: [
    ['Identificação e operação', [
      { campo: 'nome', rotulo: 'Nome', tipo: 'texto' }, { campo: 'cab1', rotulo: 'Designação da cabeceira 1', tipo: 'texto' }, { campo: 'cab2', rotulo: 'Designação da cabeceira 2', tipo: 'texto' },
      l('tipoPista', 'Tipo de pista', TP, '154.15(a)(68).'), { campo: 'aeronavesIds', rotulo: 'Aeronaves atendidas', tipo: 'aeronaves', ajuda: 'Nenhuma marcada: toda a frota.' },
      s('principal', 'Pista principal'), s('usoParaDecolagem', 'Usada para decolagem'), s('somenteDecolagem', 'Somente decolagem'),
      n('rvrM', 'Menor RVR de operação', 'm', 'Alcance visual da pista. Vários auxílios visuais e sistemas elétricos dependem dele.'),
      { campo: 'dataImplantacao', rotulo: 'Data de implantação ou cadastro', tipo: 'data', quando: (p, c) => c.aerodromo.situacao === 'existente' },
    ]],
    ['Dimensões da pista', [
      n('comprimentoM', 'Comprimento físico', 'm', 'Dado de projeto: o sistema não o calcula pelo código.'), n('larguraM', 'Largura efetiva', 'm', 'Vazio: os cálculos usam a largura requerida.'), n('acostamentoM', 'Acostamento, cada lado', 'm'), s('pavimentada', 'Pavimentada'),
      n('declLong', 'Declividade longitudinal', '%', 'Registro. Os critérios de 154.201(f) são qualitativos.', { negativo: true }), n('declTransv', 'Declividade transversal', '%', 'Registro.', { negativo: true }),
      { campo: 'pcr', rotulo: 'PCR', tipo: 'texto', ajuda: 'Registro. O sistema não avalia capacidade de suporte.' },
      n('desloc1M', 'Deslocamento da cabeceira 1', 'm', '0 = cabeceira na extremidade.'), n('desloc2M', 'Deslocamento da cabeceira 2', 'm'),
      s('deslocPermanente', 'Deslocamento permanente', null, { quando: (p) => p.desloc1M > 0 || p.desloc2M > 0 }), s('deslocForaServico', 'Deslocada por pista fora de serviço', null, { quando: (p) => p.desloc1M > 0 || p.desloc2M > 0 }),
      n('elevCabeceiraM', 'Elevação da cabeceira', 'm', 'Comparada à da posição de espera (154.223(b)(3)).', { negativo: true }), s('extremidadePerpendicular', 'Extremidade perpendicular ao eixo'), s('faltaDeContraste', 'Falta de contraste entre borda e terreno'),
    ]],
    ['Faixa, RESA e áreas de extremidade', [
      n('faixaExtensaoM', 'Faixa: extensão além da pista ou stopway', 'm'), n('faixaSemilarguraM', 'Faixa: semilargura', 'm', 'Do eixo até o limite da faixa.'), n('faixaPreparadaM', 'Faixa preparada: semilargura', 'm'),
      n('resa1M', 'RESA da cabeceira 1: comprimento', 'm'), n('resa2M', 'RESA da cabeceira 2: comprimento', 'm'), n('resaLarguraM', 'RESA: largura', 'm'),
      n('stopway1M', 'Stopway além da cabeceira 1', 'm', 'Zona de parada. 0 = não há.'), n('stopway2M', 'Stopway além da cabeceira 2', 'm'), n('stopwayLarguraM', 'Stopway: largura', 'm', null, { quando: (p) => p.stopway1M > 0 || p.stopway2M > 0 }),
      n('clearway1M', 'Clearway além da cabeceira 1', 'm', 'Zona desimpedida. 0 = não há.'), n('clearway2M', 'Clearway além da cabeceira 2', 'm'), n('clearwaySemilarguraM', 'Clearway: semilargura', 'm', null, { quando: (p) => p.clearway1M > 0 || p.clearway2M > 0 }),
      s('cabeceirasServidas', 'Cabeceiras servidas por táxi ou por área de giro de táxi'), s('areaDeGiro', 'Área de giro na pista'), s('radioAltimetro', 'Área de operação de rádio-altímetro'),
    ]],
    ['Pistas paralelas', [
      s('paralelaSimultanea', 'Há outra pista paralela em uso simultâneo'), n('distanciaParalelaM', 'Distância entre eixos', 'm', null, { quando: (p) => p.paralelaSimultanea === true }),
      l('operacaoParalela', 'Modo de operação (pista instrumento)', ['aproximações independentes', 'aproximações dependentes', 'decolagens independentes', 'operações segregadas'], null, { quando: (p) => p.paralelaSimultanea === true }),
      n('decalagemM', 'Decalagem entre cabeceiras', 'm', 'Só trechos completos de 150 m são calculados.', { quando: (p) => p.operacaoParalela === 'operações segregadas' }),
      l('decalagemSentido', 'Sentido da decalagem', [['aproximando', 'Pista de chegada decalada para perto da aeronave em pouso'], ['afastando', 'Pista de chegada decalada para longe da aeronave em pouso']], null, { quando: (p) => p.operacaoParalela === 'operações segregadas' && p.decalagemM > 0 }),
    ]],
    ['Sinalização horizontal existente', [
      s('temDesignacao', 'Designação de pista'), s('temEixoHorizontal', 'Eixo'), s('temCabeceiraHorizontal', 'Cabeceira'), s('temPontoVisada', 'Ponto de visada'), s('temZonaToque', 'Zona de toque'), s('temBordaHorizontal', 'Borda'),
      s('designacaoEntreFaixas', 'Designação colocada entre as faixas de cabeceira'), s('usadaComoTaxi', 'Pista usada na circulação padrão de táxi'), s('eixoTaxiCoincidente', 'Eixo de táxi coincide com o da pista', null, { quando: (p) => p.usadaComoTaxi === true }),
    ]],
    ['Luzes e sinalização vertical existentes', [
      l('alsTipo', 'Sistema de luzes de aproximação', [['nenhum', 'Nenhum'], ['simples', 'Simples'], ['cat1', 'Precisão Categoria I'], ['cat2_3', 'Precisão Categorias II e III']]), l('rampaTipo', 'Indicador visual de rampa', [['nenhum', 'Nenhum'], 'PAPI', 'APAPI', 'T-VASIS', 'AT-VASIS']),
      s('condicaoRampa', 'Ocorre condição de 154.305(j)(1)(i)', 'Por exemplo: uso por turbojatos, dificuldade de julgar a aproximação ou turbulência.'), s('luzesDeBorda', 'Luzes de borda'), s('luzesDeCabeceira', 'Luzes de cabeceira'), s('temBarraLateral', 'Luzes de barra lateral de cabeceira'),
      s('luzesDeEixo', 'Luzes de eixo de pista'), s('temLuzZonaToque', 'Luzes de zona de toque'), s('temLuzToqueSimples', 'Luzes de zona de toque simples'), s('contrasteNecessario', 'Maior contraste da cabeceira é necessário'), s('outrosAuxiliosDeAproximacao', 'É possível ter outros auxílios luminosos de aproximação'), s('temLuzIdentCabeceira', 'Luzes de identificação de cabeceira'),
      s('luzesDeEixoDeTaxi', 'Luzes de eixo de táxi sobre a pista'), s('temLuzAreaGiro', 'Luzes da área de giro'), s('temRel', 'REL'), s('temThl', 'THL'), s('temRdrs', 'RDRS (distância remanescente)'), s('sinalizacaoVerticalInstrucao', 'Sinalização vertical de instrução obrigatória'), s('temMensagemVariavel', 'Sinalização vertical de mensagem variável'),
    ]],
    ['Áreas de uso restrito', [
      s('interditada', 'Pista total ou parcialmente interditada'), s('interceptadaNoturna', 'Trecho interditado cruzado por pista de uso noturno', null, { quando: (p) => p.interditada === true }), s('temAreaForaServico', 'Área fora de serviço com sinalização vertical'),
      s('areaAnteriorPavimentada', 'Área anterior à cabeceira pavimentada'), n('comprimentoAreaAnteriorM', 'Comprimento da área anterior', 'm', null, { quando: (p) => p.areaAnteriorPavimentada === true }), s('areaAnteriorAdequada', 'Área anterior adequada ao uso normal por aeronaves', null, { quando: (p) => p.areaAnteriorPavimentada === true }),
    ]],
  ],
  taxi: [
    ['Identificação', [
      { campo: 'nome', rotulo: 'Nome', tipo: 'texto' }, { campo: 'pistaId', rotulo: 'Pista associada', tipo: 'pista' },
      l('tipo', 'Tipo', [['paralela', 'Paralela à pista'], ['saida', 'Saída comum'], ['saida_rapida', 'Saída rápida'], ['acesso_estacionamento', 'Acesso ao estacionamento']]),
      { campo: 'aeronavesIds', rotulo: 'Aeronaves atendidas', tipo: 'aeronaves', ajuda: 'Nenhuma marcada: toda a frota.' }, s('pavimentada', 'Pavimentada'), s('somenteSaida', 'Usada só como saída da pista'),
      { campo: 'dataImplantacao', rotulo: 'Data de implantação ou cadastro', tipo: 'data', quando: (p, c) => c.aerodromo.situacao === 'existente' },
    ]],
    ['Dimensões e separações', [
      n('larguraM', 'Largura efetiva', 'm'), n('acostamentoM', 'Acostamento, cada lado', 'm'), n('faixaSemilarguraM', 'Faixa: semilargura', 'm'), n('faixaNiveladaM', 'Área nivelada: semilargura', 'm'),
      n('distEixoPistaM', 'Eixo da táxi ao eixo da pista', 'm'), n('distOutraTaxiM', 'Eixo a eixo de outra táxi', 'm'), n('distObjetoM', 'Eixo ao objeto mais próximo', 'm'),
      n('raioSaidaM', 'Raio da curva de saída', 'm', null, { quando: (t) => t.tipo === 'saida_rapida' }), n('anguloSaida', 'Ângulo de interseção', 'graus', null, { quando: (t) => t.tipo === 'saida_rapida' }), s('temPonte', 'Passa por ponte'),
      n('esperaDistM', 'Posição de espera ao eixo da pista', 'm'), n('esperaElevM', 'Elevação da posição de espera', 'm', null, { negativo: true }), s('posicaoIntermediaria', 'Posição intermediária de espera'),
    ]],
    ['Sinalização e luzes existentes', [
      s('temEixoTaxi', 'Sinalização horizontal de eixo'), s('temEixoMelhorado', 'Sinalização melhorada de eixo'), s('sinalizacaoVerticalInstrucao', 'Sinalização vertical de instrução obrigatória'), s('sinalizacaoHorizontalNecessaria', 'Reforço horizontal operacionalmente necessário'), s('temInstrucaoHorizontal', 'Sinalização horizontal de instrução'),
      s('temInformacaoHorizontal', 'Sinalização horizontal de informação'), s('temInformacaoVertical', 'Sinalização vertical de informação'), s('temIntersecaoDecolagem', 'Placa de interseção de decolagem'), s('luzesDeEixo', 'Luzes de eixo'), s('luzesDeBorda', 'Luzes de borda'),
      s('barraDeParada', 'Barra de parada'), s('complementoLuminoso', 'Posição intermediária precisa de luzes para controle', null, { quando: (t) => t.posicaoIntermediaria === true }), l('protecaoTipo', 'Luzes de proteção de pista', [['nenhuma', 'Nenhuma'], ['A', 'Configuração A'], ['B', 'Configuração B']]),
      s('temRetil', 'RETILs', null, { quando: (t) => t.tipo === 'saida_rapida' }), s('sinalizadoresDeEixo', 'Sinalizadores de eixo'), s('melhorarOrientacao', 'É preciso melhorar a orientação da sinalização horizontal'), s('temFaixaLateral', 'Sinalização de faixa lateral'),
    ]],
  ],
  patio: [
    ['Pátio e posições', [
      { campo: 'nome', rotulo: 'Nome', tipo: 'texto' }, { campo: 'aeronavesIds', rotulo: 'Aeronaves atendidas', tipo: 'aeronaves', ajuda: 'Nenhuma marcada: toda a frota.' },
      n('larguraM', 'Largura do pátio', 'm'), n('profundidadeM', 'Profundidade do pátio', 'm'), n('posicoes', 'Posições de estacionamento', '', null, { inteiro: true }), n('afastamentoM', 'Menor afastamento entre aeronave e objeto', 'm', 'Comparado à Tabela C-7.'),
      s('noseIn', 'Posições nose in', 'Nariz voltado ao terminal.'), s('pavimentado', 'Pavimentado'), { campo: 'dataImplantacao', rotulo: 'Data de implantação ou cadastro', tipo: 'data', quando: (p, c) => c.aerodromo.situacao === 'existente' },
    ]],
    ['Auxílios do pátio', [s('temIndicadorParada', 'Indicador de posição de parada'), s('temAvdgs', 'A-VDGS', 'Sistema avançado de orientação visual de estacionamento.'), s('temLuzManobra', 'Luzes de orientação de manobras')]],
  ],
};

const GR = { aerodromo: 'aerodromo', aeronaves: 'aeronave', pistas: 'pista', taxis: 'taxi', patios: 'patio' };
const MAPA = Object.fromEntries(Object.entries(CAMPOS).map(([k, gs]) => [k, new Map(gs.flatMap(([, cs]) => cs.map((c) => [c.campo, c])))]));
export const definicao = (grupo, campo) => MAPA[GR[grupo] ?? grupo]?.get(campo);
export const rotuloCampo = (grupo, campo) => definicao(grupo, campo)?.rotulo ?? campo;
export function mostrarCampo(grupo, campo, v, cfg) {
  const d = definicao(grupo, campo);
  if (v == null || v === '') return 'não informado';
  if (d?.tipo === 'sn') return v ? 'sim' : 'não';
  if (d?.tipo === 'lista') return d.opcoes.find((o) => o[0] === v)?.[1] ?? String(v);
  if (d?.tipo === 'multi') return v.length ? v.join(', ') : 'nenhuma';
  if (d?.tipo === 'aeronaves') return v.length ? v.map((i) => cfg?.aeronaves.find((a) => a.id === i)?.modelo ?? i).join(', ') : 'toda a frota';
  if (d?.tipo === 'pista') return cfg?.pistas.find((p) => p.id === v)?.nome ?? String(v);
  if (d?.tipo === 'data') return String(v).split('-').reverse().join('/');
  return (typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: 3 }) : String(v)) + (d?.un ? ' ' + d.un : '');
}
