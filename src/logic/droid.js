// src/logic/droid.js
// Funções puras do Dróide Personalizado (Opção 1) — testáveis no Vitest.
// Regras: Tabelas 11-1 a 11-5 do Saga Edition (Grau, Tamanho, Locomoção,
// Anexos, Acessórios). Ver Species/droide.js para os dados.

import {
  DROID_DEGREES, DROID_SIZES, DROID_LOCOMOTION,
  DROID_APPENDAGES, DROID_ACCESSORIES, DROID_LOCO_SURCHARGE,
  DROID_LOCO_MODS, DROID_ARMOR,
} from '../../Species/droide.js';

/**
 * Ajuste de habilidades efetivo do dróide = grau (Tabela 11-1) + tamanho
 * (Tabela 11-2). Grau/tamanho não escolhidos contribuem com nada.
 * @param {string|number|null} degree - '1'..'5'
 * @param {string|null} sizeKey - 'medio' | 'pequeno'
 * @returns {Object<string, number>}
 */
export function droidAbilityAdj(degree, sizeKey) {
  const adj = {};
  const parts = [DROID_DEGREES[degree]?.adj, DROID_SIZES[sizeKey]?.adj];
  parts.forEach(p => {
    if (!p) return;
    Object.entries(p).forEach(([ab, v]) => { adj[ab] = (adj[ab] || 0) + v; });
  });
  return adj;
}

/**
 * Custo de um sistema de locomoção: mult × fator de custo × deslocamento²,
 * mais a sobretaxa por sistema adicional (2º +500×FC, 3º +1000×FC...).
 * Um sistema restrito (exclusivo ou limitado) custa 1/10 do normal.
 * @param {string} typeKey - chave em DROID_LOCOMOTION
 * @param {string} sizeKey - 'medio' | 'pequeno'
 * @param {number} ordinal - posição do sistema (1 = o base do tamanho)
 * @param {boolean} restricted - locomoção restrita (custo ÷10, sobretaxa normal)
 * @returns {number}
 */
export function locomotionCost(typeKey, sizeKey, ordinal = 2, restricted = false) {
  const loc  = DROID_LOCOMOTION[typeKey];
  const size = DROID_SIZES[sizeKey];
  if (!loc || !size) return 0;
  const speed = loc.speed[sizeKey];
  const surcharge = DROID_LOCO_SURCHARGE[Math.min(ordinal, DROID_LOCO_SURCHARGE.length) - 1] || 0;
  const base = loc.mult * size.costFactor * speed * speed;
  return (restricted ? base / 10 : base) + surcharge * size.costFactor;
}

/**
 * Custo de um item de sistema pelo catálogo.
 * @param {{cat: 'loc'|'app'|'acc'|'mod'|'arm', id: string, restricted?: boolean}} item
 * @param {string} sizeKey
 * @param {number} locOrdinal - só p/ locomoção: posição do sistema (base = 1)
 * @returns {number}
 */
export function droidItemCost(item, sizeKey, locOrdinal = 2) {
  const cf = DROID_SIZES[sizeKey]?.costFactor || 1;
  if (item.cat === 'loc') return locomotionCost(item.id, sizeKey, locOrdinal, item.restricted);
  if (item.cat === 'app') return (DROID_APPENDAGES[item.id]?.cost || 0) * cf;
  if (item.cat === 'arm') return (DROID_ARMOR[item.id]?.cost || 0) * cf;
  if (item.cat === 'mod') {
    // O modificador "duplica o custo" do sistema base → a linha cobra 1× o
    // preço do sistema, sem sobretaxa de sistema adicional.
    const mod = DROID_LOCO_MODS[item.id];
    if (!mod) return 0;
    // ponytail: pés magnéticos usam a locomoção base do tamanho como preço de
    // referência; escolher entre andante/rodas/esteira possuídas fica p/ depois.
    return locomotionCost(mod.base || DROID_SIZES[sizeKey]?.baseLocomotion, sizeKey, 1);
  }
  const acc = DROID_ACCESSORIES[item.id];
  if (!acc) return 0;
  if (acc.costBySize) return acc.costBySize[sizeKey] || 0;
  return acc.perCF ? acc.cost * cf : acc.cost;
}

/**
 * Total gasto do orçamento com os sistemas escolhidos. Sistemas de locomoção
 * adicionais contam a sobretaxa na ordem em que aparecem (o sistema base do
 * tamanho é o 1º e é grátis). Sistemas com `paid: true` foram comprados com
 * créditos (pós-1º nível) e ficam fora do orçamento — mas ainda contam para a
 * ordem da sobretaxa de locomoção.
 * @param {Array<{cat: string, id: string, paid?: boolean}>} systems
 * @param {string} sizeKey
 * @returns {number}
 */
export function droidSystemsTotal(systems, sizeKey) {
  let locCount = 1; // o sistema base do tamanho
  return systems.reduce((sum, item) => {
    const ordinal = item.cat === 'loc' ? ++locCount : 0;
    if (item.paid) return sum;
    return sum + droidItemCost(item, sizeKey, ordinal);
  }, 0);
}

/**
 * Maior deslocamento entre os sistemas de locomoção possuídos (base do
 * tamanho + adicionados) — vira o campo `speed` da ficha.
 * ponytail: a ficha tem um único campo de deslocamento; os deslocamentos por
 * sistema ficam listados no painel de sistemas.
 * @param {Array<{cat: string, id: string}>} systems
 * @param {string} sizeKey
 * @returns {number}
 */
export function droidBestSpeed(systems, sizeKey) {
  const size = DROID_SIZES[sizeKey];
  if (!size) return 6;
  const keys = [size.baseLocomotion, ...systems.filter(s => s.cat === 'loc').map(s => s.id)];
  return Math.max(...keys.map(k => DROID_LOCOMOTION[k]?.speed[sizeKey] || 0));
}

/**
 * Armadura embutida instalada (bônus não são cumulativos — vale a última
 * adicionada; a UI já substitui ao adicionar outra).
 * @param {Array<{cat: string, id: string}>} systems
 * @returns {Object|null} entrada de DROID_ARMOR ou null
 */
export function droidArmorInfo(systems) {
  for (let i = systems.length - 1; i >= 0; i--) {
    if (systems[i].cat === 'arm') return DROID_ARMOR[systems[i].id] || null;
  }
  return null;
}

// Ordena os dados de dano da Tabela 11-4 (maior dado = melhor).
const DICE_RANK = { '1': 1, '1d2': 2, '1d3': 3, '1d4': 4 };

/**
 * Melhor dano desarmado entre os anexos do dróide (as 2 mãos inclusas +
 * anexos comprados), pela Tabela 11-4. FOR e ½ nível são somados pela ficha.
 * @param {Array<{cat: string, id: string}>} systems
 * @param {string} sizeKey - 'medio' | 'pequeno'
 * @returns {string|null} ex.: '1d4', ou null se nenhum anexo causa dano
 */
export function droidBestUnarmedDamage(systems, sizeKey) {
  const dice = ['mao', ...systems.filter(s => s.cat === 'app').map(s => s.id)]
    .map(id => DROID_APPENDAGES[id]?.damage?.[sizeKey])
    .filter(Boolean);
  if (!dice.length) return null;
  return dice.reduce((best, d) => (DICE_RANK[d] || 0) > (DICE_RANK[best] || 0) ? d : best);
}
