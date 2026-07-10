/*
 * ALL_ARMOR — armaduras vestíveis do SWSE (Tabela 8-7, regras/saga-edition.md L6346).
 * Campos compatíveis com DROID_ARMOR (Species/droide.js) para uso uniforme em
 * getActiveArmor(): name, tier, ref, maxDex, penalty. Extras das vestíveis:
 *   fort   : bônus DE EQUIPAMENTO na Def. Fortitude (só com proficiência — L6330)
 *   cost   : créditos (null = sem preço de mercado)
 *   weight : kg (entra em recalcCarrying)
 *   avail  : disponibilidade
 */
export const ALL_ARMOR = [
  // Armaduras Leves (penalidade −2)
  { name: 'Capacete e Colete Blindados',    tier: 'leves',   cost: 500,   ref: 2,  fort: 0, maxDex: 5, weight: 3,  penalty: 2,  avail: '—' },
  { name: 'Traje de Piloto Acolchoado',     tier: 'leves',   cost: 2000,  ref: 3,  fort: 1, maxDex: 4, weight: 5,  penalty: 2,  avail: '—' },
  { name: 'Macacão de Combate',             tier: 'leves',   cost: 1500,  ref: 4,  fort: 0, maxDex: 4, weight: 8,  penalty: 2,  avail: 'Licenciada' },
  { name: 'Traje de Piloto Blindado',       tier: 'leves',   cost: 4000,  ref: 5,  fort: 2, maxDex: 3, weight: 10, penalty: 2,  avail: 'Licenciada' },
  { name: 'Carapaça de Caranguejo Vonduun', tier: 'leves',   cost: null,  ref: 5,  fort: 5, maxDex: 4, weight: 5,  penalty: 2,  avail: 'Rara' },
  { name: 'Armadura de Stormtrooper',       tier: 'leves',   cost: 8000,  ref: 6,  fort: 2, maxDex: 3, weight: 10, penalty: 2,  avail: 'Militar Rara' },
  // Armaduras Médias (penalidade −5) — deslocamento 6→4 qdr., 4→3 qdr.
  { name: 'Armadura Cerimonial',            tier: 'médias',  cost: 5000,  ref: 7,  fort: 0, maxDex: 2, weight: 13, penalty: 5,  avail: 'Restrita' },
  { name: 'Armadura Coreliana',             tier: 'médias',  cost: 10000, ref: 7,  fort: 0, maxDex: 3, weight: 20, penalty: 5,  avail: 'Restrita' },
  { name: 'Armadura de Batalha',            tier: 'médias',  cost: 7000,  ref: 8,  fort: 2, maxDex: 2, weight: 16, penalty: 5,  avail: 'Militar' },
  // Armaduras Pesadas (penalidade −10) — deslocamento 6→4, 4→3 (correr ×3)
  { name: 'Traje Espacial Blindado',        tier: 'pesadas', cost: 12000, ref: 9,  fort: 3, maxDex: 1, weight: 35, penalty: 10, avail: 'Restrita' },
  { name: 'Armadura de Batalha Pesada',     tier: 'pesadas', cost: 15000, ref: 10, fort: 4, maxDex: 1, weight: 30, penalty: 10, avail: 'Militar' },
];

// Coluna de deslocamento da Tabela 8-7 (por categoria; leves não reduzem).
export const TIER_SPEED = {
  'médias':  { 6: 4, 4: 3 },
  'pesadas': { 6: 4, 4: 3 },
};
