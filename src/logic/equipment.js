// src/logic/equipment.js
// Funções puras de Capacidade de Carga (SWSE, Cap. 8) — testáveis no Vitest.

// Fator de carga por tamanho (Capacidade de Carga, Cap. 8; Tabela 11-2 p/
// dróides): Pequeno ×0,75, Médio ×1, Grande ×2.
export const SIZE_CARRY_FACTOR = { pequeno: 0.75, medio: 1, grande: 2 };

/**
 * Peso máximo carregável em kg: (valor de Força)² × 0,5 × fator de tamanho.
 * Pernas Extras (dróide andante) aumentam a capacidade em 50%.
 * @param {number} str - valor de Força (score, não modificador)
 * @param {number} sizeFactor - fator do tamanho (SIZE_CARRY_FACTOR)
 * @param {boolean} extraLegs - dróide com Pernas Extras
 * @returns {number} kg
 */
export function carryingCapacity(str, sizeFactor = 1, extraLegs = false) {
  return str * str * 0.5 * sizeFactor * (extraLegs ? 1.5 : 1);
}

/**
 * Peso máximo que pode ser erguido (movendo-se 1 quadrado, sem mod. de DES na
 * Reflexos): (valor de Força)² × fator de tamanho.
 * @param {number} str
 * @param {number} sizeFactor
 * @param {boolean} extraLegs
 * @returns {number} kg
 */
export function liftLimit(str, sizeFactor = 1, extraLegs = false) {
  return str * str * sizeFactor * (extraLegs ? 1.5 : 1);
}
