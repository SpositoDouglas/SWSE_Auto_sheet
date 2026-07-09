import { describe, it, expect } from 'vitest';
import { carryingCapacity, liftLimit, SIZE_CARRY_FACTOR } from '../src/logic/equipment.js';
import { ALL_EQUIPMENT } from '../Equipment/index.js';

// ─── Capacidade de Carga (Cap. 8) ───────────────────────────────────────────

describe('carryingCapacity — FOR² × 0,5 × fator de tamanho', () => {
  it('exemplo do livro: FOR 15 → 112,5 kg', () =>
    expect(carryingCapacity(15)).toBe(112.5));

  it('Pequeno (×0,75): FOR 10 → 37,5 kg', () =>
    expect(carryingCapacity(10, SIZE_CARRY_FACTOR.pequeno)).toBe(37.5));

  it('Grande (×2): FOR 20 → 400 kg', () =>
    expect(carryingCapacity(20, SIZE_CARRY_FACTOR.grande)).toBe(400));

  it('Pernas Extras de dróide: +50%', () =>
    expect(carryingCapacity(10, 1, true)).toBe(75));
});

describe('liftLimit — erguer até FOR²', () => {
  it('FOR 15 → 225 kg', () => expect(liftLimit(15)).toBe(225));
});

// ─── Catálogo (Tabela 8-8) ──────────────────────────────────────────────────

describe('ALL_EQUIPMENT — integridade do catálogo', () => {
  it('todo item tem nome, custo, peso e categoria válidos', () => {
    for (const item of ALL_EQUIPMENT) {
      expect(item.name).toBeTruthy();
      expect(item.cost).toBeGreaterThan(0);
      expect(item.weight).toBeGreaterThanOrEqual(0);
      expect(item.category).toBeTruthy();
    }
  });

  it('valores conferidos com a Tabela 8-8 (amostra)', () => {
    const byName = Object.fromEntries(ALL_EQUIPMENT.map(i => [i.name, i]));
    expect(byName['Medpac']).toMatchObject({ cost: 100, weight: 1 });
    expect(byName['Datapad']).toMatchObject({ cost: 1000, weight: 0.5 });
    expect(byName['Corda Sintética (45 m)']).toMatchObject({ cost: 20, weight: 2.5 });
  });
});
