// src/logic/droid.js
// Funções puras do Dróide Personalizado (Opção 1) — testáveis no Vitest.
// Regras: Tabelas 11-1 a 11-5 do Saga Edition (Grau, Tamanho, Locomoção,
// Anexos, Acessórios). Ver Species/droide.js para os dados.

import {
  DROID_DEGREES, DROID_SIZES, DROID_LOCOMOTION,
  DROID_APPENDAGES, DROID_ACCESSORIES, DROID_LOCO_SURCHARGE,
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
 * @param {string} typeKey - chave em DROID_LOCOMOTION
 * @param {string} sizeKey - 'medio' | 'pequeno'
 * @param {number} ordinal - posição do sistema (1 = o base do tamanho)
 * @returns {number}
 */
export function locomotionCost(typeKey, sizeKey, ordinal = 2) {
  const loc  = DROID_LOCOMOTION[typeKey];
  const size = DROID_SIZES[sizeKey];
  if (!loc || !size) return 0;
  const speed = loc.speed[sizeKey];
  const surcharge = DROID_LOCO_SURCHARGE[Math.min(ordinal, DROID_LOCO_SURCHARGE.length) - 1] || 0;
  return loc.mult * size.costFactor * speed * speed + surcharge * size.costFactor;
}

/**
 * Custo de um item de sistema pelo catálogo.
 * @param {{cat: 'loc'|'app'|'acc', id: string}} item
 * @param {string} sizeKey
 * @param {number} locOrdinal - só p/ locomoção: posição do sistema (base = 1)
 * @returns {number}
 */
export function droidItemCost(item, sizeKey, locOrdinal = 2) {
  const cf = DROID_SIZES[sizeKey]?.costFactor || 1;
  if (item.cat === 'loc') return locomotionCost(item.id, sizeKey, locOrdinal);
  if (item.cat === 'app') return (DROID_APPENDAGES[item.id]?.cost || 0) * cf;
  const acc = DROID_ACCESSORIES[item.id];
  if (!acc) return 0;
  return acc.perCF ? acc.cost * cf : acc.cost;
}

/**
 * Total gasto do orçamento com os sistemas escolhidos. Sistemas de locomoção
 * adicionais contam a sobretaxa na ordem em que aparecem (o sistema base do
 * tamanho é o 1º e é grátis).
 * @param {Array<{cat: string, id: string}>} systems
 * @param {string} sizeKey
 * @returns {number}
 */
export function droidSystemsTotal(systems, sizeKey) {
  let locCount = 1; // o sistema base do tamanho
  return systems.reduce((sum, item) => {
    const ordinal = item.cat === 'loc' ? ++locCount : 0;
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
