import { describe, it, expect } from 'vitest';
import { ALL_ARMOR, TIER_SPEED } from '../Armor/index.js';

describe('ALL_ARMOR — Tabela 8-7', () => {
  it('tem as 11 armaduras do livro', () => expect(ALL_ARMOR).toHaveLength(11));

  it('toda entrada tem os campos usados pelos cálculos', () => {
    for (const a of ALL_ARMOR) {
      expect(['leves', 'médias', 'pesadas']).toContain(a.tier);
      expect(a.ref).toBeGreaterThan(0);
      expect(a.maxDex).toBeGreaterThanOrEqual(1);
      expect(a.penalty).toBe({ leves: 2, 'médias': 5, pesadas: 10 }[a.tier]);
      expect(typeof a.weight).toBe('number');
    }
  });

  it('médias/pesadas reduzem deslocamento 6→4 e 4→3; leves não', () => {
    expect(TIER_SPEED['médias']).toEqual({ 6: 4, 4: 3 });
    expect(TIER_SPEED['pesadas']).toEqual({ 6: 4, 4: 3 });
    expect(TIER_SPEED['leves']).toBeUndefined();
  });

  it('exemplo: Armadura de Batalha (média, ref +8, fort +2, maxDex +2)', () => {
    const a = ALL_ARMOR.find(x => x.name === 'Armadura de Batalha');
    expect(a).toMatchObject({ tier: 'médias', cost: 7000, ref: 8, fort: 2, maxDex: 2, weight: 16 });
  });
});
