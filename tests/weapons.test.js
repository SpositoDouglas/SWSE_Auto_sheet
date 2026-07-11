import { describe, it, expect } from 'vitest';
import { ALL_WEAPONS, WEAPON_GROUPS } from '../Weapons/index.js';

describe('ALL_WEAPONS — Tabelas 8-3/8-4', () => {
  it('todo grupo referenciado existe em WEAPON_GROUPS', () => {
    for (const w of ALL_WEAPONS) expect(WEAPON_GROUPS[w.group], w.name).toBeDefined();
  });
  it('toda entrada tem os campos usados pelos cálculos', () => {
    for (const w of ALL_WEAPONS) {
      expect(typeof w.name).toBe('string');
      expect(typeof w.melee).toBe('boolean');
      expect(typeof w.weight).toBe('number');
    }
  });
  it('exemplo corpo-a-corpo: Vibromachado (2d10, Grande, avançada)', () => {
    expect(ALL_WEAPONS.find(w => w.name === 'Vibromachado'))
      .toMatchObject({ group: 'armas avançadas', damage: '2d10', size: 'Grande', melee: true });
  });
  it('exemplo à distância: Rifle Blaster (3d8, ROF U/A, rifles)', () => {
    expect(ALL_WEAPONS.find(w => w.name === 'Rifle Blaster'))
      .toMatchObject({ group: 'rifles', damage: '3d8', rof: 'U, A', melee: false, cost: 1000 });
  });
  it('nomes de aptidão casam com Feats/index.js', () => {
    expect(WEAPON_GROUPS['rifles'].feat).toBe('Proficiência com Armas (Rifles)');
    expect(WEAPON_GROUPS['armas exóticas'].feat).toBe('Proficiência com Arma Exótica');
    expect(WEAPON_GROUPS['sabres-de-luz'].focus).toBe('Foco em Arma (sabres-de-luz)');
  });
});
