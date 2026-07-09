'use strict';

// Dróide Personalizado (Opção 1 — "Jogando com um Dróide Personalizado").
// Diferente das demais espécies, os ajustes de habilidade são dinâmicos:
// dependem do Grau (Tabela 11-1) e do Tamanho (Tabela 11-2) escolhidos na
// ficha. `abilityAdj` fica vazio aqui; o js/script.js resolve o ajuste efetivo
// via src/logic/droid.js (droidAbilityAdj).
/** @type {import('../src/types/game.js').SpeciesData} */
export const SPECIES_DROIDE = {
  name: 'Dróide (Personalizado)',
  abilityAdj: {},
  speed: '6 sq',
  autoLangs: ['Binário', 'Básico'],
  traits: [
    { name: 'Sem Constituição', desc: 'Dróides não são seres vivos e não têm valor de Constituição: não somam mod. de CON aos Pontos de Vida e aplicam o modificador de FORÇA à Defesa de Fortitude. Testes baseados em Constituição (ex.: Tolerância) não recebem bônus de habilidade.' },
    { name: 'Não-vivente', desc: 'Imune a veneno, doença, radiação, vácuo, efeitos de mente, atordoamento e qualquer efeito que só funcione em alvos vivos. Não tem conexão com a Força (não pode pegar Sensitivo a Força nem poderes da Força). Não "morre": com PV 0 fica incapacitado; se o dano exceder o limite de dano, é destruído.' },
    { name: 'Vulnerabilidade a Íons', desc: 'Armas de íons têm em dróides o mesmo efeito que armas atordoantes têm em seres vivos.' },
    { name: 'Inibidores Comportamentais', desc: 'Dróides (exceto os de 4º grau) não podem ferir intencionalmente um ser vivo sapiente e devem obedecer a seus proprietários de direito. Um processador heurístico permite interpretar ordens criativamente.' },
    { name: 'Manutenção', desc: 'Não dorme, come nem respira, mas precisa desligar e recarregar por 1 hora a cada 100 horas de operação, ou faz testes de Tolerância (CD 10 +1/hora) para não cair 1 passo persistente na condição.' },
    { name: 'Reparo e Memória', desc: 'Recupera PV apenas com a perícia Mecânica (a si mesmo com −5). Perícias, aptidões e talentos podem ser reinstalados via Usar Computador (reprogramação).' },
    { name: 'Aumentos de Habilidade', desc: 'No 4º nível (e a cada 4 níveis), aumenta em +1 dois valores quaisquer entre as cinco habilidades restantes. Nenhuma habilidade pode ficar abaixo de 1.' },
    { name: 'Classe Inicial', desc: '1º nível em uma classe heróica à escolha, exceto Jedi.' },
    { name: 'Sistemas Iniciais', desc: 'Começa com processador heurístico, 2 anexos de mão e a locomoção do seu tamanho, mais até 1000 créditos em sistemas adicionais (ver Sistemas de Dróide na aba Equipamentos & Extras). Créditos não gastos desse orçamento são perdidos; os créditos iniciais da classe são recebidos normalmente.' },
  ],
};

// Tabela 11-1: Graus de Dróides — modificadores de habilidade por grau.
export const DROID_DEGREES = {
  1: { label: '1º Grau', adj: { int: 2, cha: 2, str: -2 },  roles: 'médico, científico'  },
  2: { label: '2º Grau', adj: { int: 2, cha: -2 },          roles: 'astromec, técnico'   },
  3: { label: '3º Grau', adj: { wis: 2, cha: 2, str: -2 },  roles: 'protocolo, serviço'  },
  4: { label: '4º Grau', adj: { dex: 2, int: -2, cha: -2 }, roles: 'combate, segurança'  },
  5: { label: '5º Grau', adj: { str: 4, int: -4, cha: -4 }, roles: 'trabalho, utilidade' },
};

// Tabela 11-2 (recorte jogável): Médio e Pequeno.
export const DROID_SIZES = {
  medio: {
    label: 'Médio', adj: {}, baseLocomotion: 'andante',
    refBonus: 0, stealthBonus: 0, costFactor: 1,
    note: 'Sem modificadores especiais. Locomoção andante, deslocamento 6 quadrados.',
  },
  pequeno: {
    label: 'Pequeno', adj: { dex: 2, str: -2 }, baseLocomotion: 'esteira',
    refBonus: 1, stealthBonus: 5, costFactor: 2,
    note: '+2 Des, −2 For; +1 (tamanho) na Defesa de Reflexos; +5 em Furtividade; locomoção de esteira, deslocamento 4 quadrados; erguer/carregar = ¾ de um personagem Médio; fator de custo ×2.',
  },
};

// Tabela 11-3: Locomoção de Dróide. custo = mult × fator de custo × deslocamento².
export const DROID_LOCOMOTION = {
  andante:   { name: 'Andante',    mult: 10,  speed: { pequeno: 4, medio: 6 },  desc: 'Pernas; penalidades normais em terreno difícil.' },
  rodas:     { name: 'De Rodas',   mult: 5,   speed: { pequeno: 6, medio: 8 },  desc: 'Não pode usar Escalar; terreno difícil custa o dobro.' },
  esteira:   { name: 'De Esteira', mult: 20,  speed: { pequeno: 4, medio: 6 },  desc: 'Ignora terreno difícil; −5 em testes de Escalar.' },
  flutuante: { name: 'Flutuante',  mult: 100, speed: { pequeno: 6, medio: 6 },  desc: 'Repulsores (flutua até 3 m); ignora terreno difícil.' },
  voador:    { name: 'Voador',     mult: 200, speed: { pequeno: 9, medio: 12 }, desc: 'Vôo; nenhum terreno o atrasa.' },
};

// Sobretaxa por sistema de locomoção adicional (× fator de custo):
// 1º sistema (o do tamanho) grátis, 2º +500, 3º +1000, 4º +2000, 5º +5000.
export const DROID_LOCO_SURCHARGE = [0, 500, 1000, 2000, 5000];

// Tabela 11-5 (Anexos): custo × fator de custo. `damage` = dano desarmado por
// tamanho (Tabela 11-4; o mod. de FOR e ½ nível são somados pela ficha).
// Variantes: telescópico = custo ×2, alcance dobrado; ferramenta estabilizada
// = custo ×5, segura arma maior como se empunhada em duas mãos.
export const DROID_APPENDAGES = {
  sonda:       { name: 'Sonda',       cost: 2,  damage: { pequeno: null,  medio: '1' },   desc: 'Empurra ou puxa objetos.' },
  instrumento: { name: 'Instrumento', cost: 5,  damage: { pequeno: '1',   medio: '1d2' }, desc: 'Projetado p/ tarefa específica; segura objetos como se a Força fosse ¼.' },
  ferramenta:  { name: 'Ferramenta',  cost: 10, damage: { pequeno: '1d2', medio: '1d3' }, desc: 'Des CD 15 p/ manipular fora do projeto; armas instaladas são anexos de ferramenta.' },
  garra:       { name: 'Garra',       cost: 20, damage: { pequeno: '1d3', medio: '1d4' }, desc: 'Agarra objetos; Des CD 15 p/ manipulação fina.' },
  mao:         { name: 'Mão',         cost: 50, damage: { pequeno: '1d2', medio: '1d3' }, desc: 'Mão verdadeira (3+ dedos, um opositor).' },
  sondaTele:       { name: 'Sonda Telescópica',       cost: 4,   damage: { pequeno: null,  medio: '1' },   desc: 'Sonda com alcance dobrado (2 quadrados p/ Médio).' },
  instrumentoTele: { name: 'Instrumento Telescópico', cost: 10,  damage: { pequeno: '1',   medio: '1d2' }, desc: 'Instrumento com alcance dobrado (2 quadrados p/ Médio).' },
  ferramentaTele:  { name: 'Ferramenta Telescópica',  cost: 20,  damage: { pequeno: '1d2', medio: '1d3' }, desc: 'Ferramenta com alcance dobrado (2 quadrados p/ Médio).' },
  garraTele:       { name: 'Garra Telescópica',       cost: 40,  damage: { pequeno: '1d3', medio: '1d4' }, desc: 'Garra com alcance dobrado (2 quadrados p/ Médio).' },
  maoTele:         { name: 'Mão Telescópica',         cost: 100, damage: { pequeno: '1d2', medio: '1d3' }, desc: 'Mão com alcance dobrado (2 quadrados p/ Médio).' },
  ferramentaEstab: { name: 'Ferramenta Estabilizada', cost: 50,  damage: { pequeno: '1d2', medio: '1d3' }, desc: 'Suporte estabilizador: segura uma arma maior, usando-a como se empunhada em duas mãos.' },
};

// Modificadores de sistema de locomoção. Cada um "duplica o custo" do sistema
// base — a linha cobra a diferença (1× o preço do sistema, sem sobretaxa).
// `base` = sistema de referência para o preço; null usa a locomoção do tamanho.
export const DROID_LOCO_MODS = {
  garrasEscalar: { name: 'Garras para Escalar',       base: 'andante', desc: 'Deslocamento de escalada = ½ do normal; refaz teste de Escalar falho (fica com o melhor) e pode escolher 10 mesmo com pressa ou ameaçado. Requer locomoção andante.' },
  pernasExtras:  { name: 'Pernas Extras',             base: 'andante', desc: '3+ pernas: capacidade de carga 50% maior e +5 de estabilidade contra tentativas de derrubá-lo. Requer locomoção andante.' },
  servosSalto:   { name: 'Servomecanismos de Salto',  base: 'andante', desc: 'Todo salto conta como salto em corrida; refaz teste de Saltar falho e pode escolher 10 sob pressão. Requer locomoção andante.' },
  pesMagneticos: { name: 'Pés Magnéticos',            base: null,      desc: 'Adere a cascos de naves mesmo em alta velocidade. Requer locomoção andante, de rodas ou de esteira.' },
};

// Tabela 11-6: Armaduras de Dróide (embutidas). Custo e peso × fator de custo.
// `ref` = bônus de armadura na Def. de Reflexos (substitui o nível heróico, ou
// o maior/combinado com os talentos Defesa Blindada); `maxDex` = bônus máximo
// de Destreza; `penalty` = penalidade de armadura nas perícias marcadas com *
// (não se aplica com a Proficiência com Armaduras da categoria). Armaduras
// embutidas não reduzem o deslocamento e não são cumulativas entre si.
export const DROID_ARMOR = {
  acoPlastico:     { name: 'Corpo de Aço Plástico',            tier: 'leves',   cost: 400,   ref: 1,  maxDex: 5, weight: 2,  penalty: 2 },
  quadranio:       { name: 'Corpo de Quadrânio',               tier: 'leves',   cost: 900,   ref: 2,  maxDex: 4, weight: 3,  penalty: 2 },
  duraco:          { name: 'Corpo de Duraço',                  tier: 'leves',   cost: 1600,  ref: 3,  maxDex: 4, weight: 8,  penalty: 2 },
  revQuadranio:    { name: 'Revestimento de Quadrânio',        tier: 'leves',   cost: 2500,  ref: 4,  maxDex: 3, weight: 10, penalty: 2,  avail: 'Licenciada' },
  revDuraco:       { name: 'Revestimento de Duraço',           tier: 'leves',   cost: 3600,  ref: 5,  maxDex: 3, weight: 12, penalty: 2,  avail: 'Licenciada' },
  batQuadranio:    { name: 'Armadura de Batalha de Quadrânio', tier: 'médias',  cost: 4900,  ref: 6,  maxDex: 3, weight: 7,  penalty: 5,  avail: 'Restrita' },
  revDuranio:      { name: 'Revestimento de Durânio',          tier: 'médias',  cost: 6400,  ref: 7,  maxDex: 2, weight: 16, penalty: 5,  avail: 'Restrita' },
  batDuraco:       { name: 'Armadura de Batalha de Duraço',    tier: 'médias',  cost: 9600,  ref: 8,  maxDex: 3, weight: 8,  penalty: 5,  avail: 'Restrita' },
  acoMandaloriano: { name: 'Corpo de Aço Mandaloriano',        tier: 'pesadas', cost: 8100,  ref: 9,  maxDex: 3, weight: 9,  penalty: 10, avail: 'Militar, Rara' },
  batDuranio:      { name: 'Armadura de Batalha de Durânio',   tier: 'pesadas', cost: 10000, ref: 10, maxDex: 2, weight: 10, penalty: 10, avail: 'Militar' },
  revNeutronio:    { name: 'Revestimento de Neutrônio',        tier: 'pesadas', cost: 12100, ref: 11, maxDex: 1, weight: 20, penalty: 10, avail: 'Militar' },
};

// Tabela 11-5 (Acessórios). `perCF: true` = custo × fator de custo do tamanho.
export const DROID_ACCESSORIES = {
  vocabulador:       { name: 'Vocabulador',                        cost: 50,   desc: 'Alto-falante que emula fala em idiomas além do Binário.' },
  comunicador:       { name: 'Comunicador Interno',                cost: 250,  desc: 'Comunicador integrado, idêntico ao comunicador padrão.' },
  diagnostico:       { name: 'Conjunto de Diagnóstico',            cost: 250,  desc: '+2 de equipamento em testes de Mecânica para diagnosticar problemas.' },
  sensores:          { name: 'Conjunto de Sensores Aprimorados',   cost: 200,  desc: '+2 de equipamento em Percepção; visão na penumbra.' },
  visaoEscuro:       { name: 'Visão no Escuro',                    cost: 150,  desc: 'Ignora camuflagem (inclusive total) proveniente da escuridão.' },
  bateria:           { name: 'Bateria Secundária',                 cost: 400,  desc: 'Opera por 200 horas (em vez de 100) antes de precisar recarregar.' },
  arremesso:         { name: 'Mecanismo de Arremesso',             cost: 150,  desc: 'Lança um item (até 4 kg) do armazenamento interno a até 4 quadrados.' },
  acessoTravado:     { name: 'Acesso Travado',                     cost: 50,   desc: 'Chave de desligamento interna/protegida. Licenciado.' },
  armazenamento:     { name: 'Armazenamento Interno (1 kg)',       cost: 50,   desc: 'Compartimento p/ 1 kg de equipamento (máx. 5 kg Pequeno / 10 kg Médio). Adicione uma vez por kg.' },
  tradutorCD20:      { name: 'Unidade Tradutora (CD 20)',          cost: 200,  desc: 'Entende idiomas; teste de INT contra a CD ao encontrar um idioma novo.' },
  tradutorCD15:      { name: 'Unidade Tradutora (CD 15)',          cost: 500,  desc: 'Banco de dados melhor: CD 15 no teste de idioma.' },
  tradutorCD10:      { name: 'Unidade Tradutora (CD 10)',          cost: 1000, desc: 'Banco de dados excelente: CD 10 no teste de idioma.' },
  tradutorCD5:       { name: 'Unidade Tradutora (CD 5)',           cost: 2000, desc: 'O melhor banco de dados disponível: CD 5 no teste de idioma.' },
  autodestruicao:    { name: 'Sistema de Autodestruição',          costBySize: { pequeno: 480, medio: 720 }, desc: 'Explosivo interno (custo = dano máx. ×20): destrói o dróide sem chance de reparo e causa 4d6 (Pequeno) / 6d6 (Médio) em área de 2 quadrados, ataque +5. Restrita.' },
  escudoTE5:         { name: 'Gerador de Escudo (TE 5)',           cost: 2500, perCF: true, desc: 'Escudo defletor: reduz todo dano recebido em 5; se o dano ≥ TE, a TE cai para 5 abaixo. 3 ações rápidas + Tolerância CD 20 restauram 5 pontos. Militar.' },
  escudoTE10:        { name: 'Gerador de Escudo (TE 10)',          cost: 5000, perCF: true, desc: 'Como o TE 5, mas reduz o dano em 10. Militar.' },
  escudoTE15:        { name: 'Gerador de Escudo (TE 15)',          cost: 7500, perCF: true, onlySizes: ['medio'], desc: 'Como o TE 5, mas reduz o dano em 15. Apenas dróides Médios ou maiores. Militar.' },
};

// Orçamento de sistemas do 1º nível (Opção 1): até 1000 créditos.
export const DROID_BUDGET = 1000;
