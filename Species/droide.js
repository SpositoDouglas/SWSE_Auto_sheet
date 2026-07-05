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

// Tabela 11-5 (Anexos): custo × fator de custo. Dano desarmado da Tabela 11-4.
export const DROID_APPENDAGES = {
  sonda:       { name: 'Sonda',       cost: 2,  desc: 'Empurra ou puxa objetos. Dano desarmado 1 (Médio) / — (Pequeno).' },
  instrumento: { name: 'Instrumento', cost: 5,  desc: 'Projetado p/ tarefa específica; segura objetos como se a Força fosse ¼. Dano 1d2 (Médio) / 1 (Pequeno).' },
  ferramenta:  { name: 'Ferramenta',  cost: 10, desc: 'Des CD 15 p/ manipular fora do projeto; armas instaladas são anexos de ferramenta. Dano 1d3 (Médio) / 1d2 (Pequeno).' },
  garra:       { name: 'Garra',       cost: 20, desc: 'Agarra objetos; Des CD 15 p/ manipulação fina. Dano 1d4 (Médio) / 1d3 (Pequeno).' },
  mao:         { name: 'Mão',         cost: 50, desc: 'Mão verdadeira (3+ dedos, um opositor). Dano 1d3 (Médio) / 1d2 (Pequeno).' },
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
  armaduraPlastico:  { name: 'Armadura: Corpo de Aço Plástico',    cost: 400,  perCF: true, desc: 'Armadura leve embutida: +1 armadura na Def. de Reflexos (anote no campo Armadura), Des máx. +5, sem penalidade de deslocamento.' },
  armaduraQuadranio: { name: 'Armadura: Corpo de Quadrânio',       cost: 900,  perCF: true, desc: 'Armadura leve embutida: +2 armadura na Def. de Reflexos (anote no campo Armadura), Des máx. +4.' },
};

// Orçamento de sistemas do 1º nível (Opção 1): até 1000 créditos.
export const DROID_BUDGET = 1000;
