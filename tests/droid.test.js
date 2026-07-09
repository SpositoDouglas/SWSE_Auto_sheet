import { describe, it, expect } from 'vitest';
import {
  droidAbilityAdj,
  locomotionCost,
  droidItemCost,
  droidSystemsTotal,
  droidBestSpeed,
  droidArmorInfo,
  droidBestUnarmedDamage,
} from '../src/logic/droid.js';

// ─── Ajustes de habilidade (Tabelas 11-1 e 11-2) ────────────────────────────

describe('droidAbilityAdj — grau + tamanho', () => {
  it('3º grau Médio → +2 Sab, +2 Car, −2 For', () =>
    expect(droidAbilityAdj(3, 'medio')).toEqual({ wis: 2, cha: 2, str: -2 }));

  it('3º grau Pequeno soma o ajuste de tamanho (+2 Des, −2 For)', () =>
    expect(droidAbilityAdj(3, 'pequeno')).toEqual({ wis: 2, cha: 2, str: -4, dex: 2 }));

  it('5º grau Médio → +4 For, −4 Int, −4 Car', () =>
    expect(droidAbilityAdj('5', 'medio')).toEqual({ str: 4, int: -4, cha: -4 }));

  it('sem grau escolhido → só o ajuste do tamanho', () =>
    expect(droidAbilityAdj(null, 'pequeno')).toEqual({ dex: 2, str: -2 }));

  it('sem grau nem tamanho → sem ajustes', () =>
    expect(droidAbilityAdj(null, null)).toEqual({}));
});

// ─── Custos (Tabela 11-3 e 11-5) ────────────────────────────────────────────

describe('locomotionCost — mult × FC × deslocamento² + sobretaxa', () => {
  it('rodas Médio (8 sq, FC 1) como 2º sistema → 5×1×64 + 500 = 820', () =>
    expect(locomotionCost('rodas', 'medio', 2)).toBe(820));

  it('rodas Pequeno (6 sq, FC 2) como 2º sistema → 5×2×36 + 500×2 = 1360', () =>
    expect(locomotionCost('rodas', 'pequeno', 2)).toBe(1360));

  it('andante Médio como 1º sistema (base) → 10×1×36, sem sobretaxa = 360', () =>
    expect(locomotionCost('andante', 'medio', 1)).toBe(360));
});

describe('droidItemCost / droidSystemsTotal', () => {
  it('mão custa 50 × fator de custo', () => {
    expect(droidItemCost({ cat: 'app', id: 'mao' }, 'medio')).toBe(50);
    expect(droidItemCost({ cat: 'app', id: 'mao' }, 'pequeno')).toBe(100);
  });

  it('acessório de custo fixo não multiplica pelo FC', () =>
    expect(droidItemCost({ cat: 'acc', id: 'bateria' }, 'pequeno')).toBe(400));

  it('armadura embutida (Tabela 11-6) multiplica pelo FC', () =>
    expect(droidItemCost({ cat: 'arm', id: 'acoPlastico' }, 'pequeno')).toBe(800));

  it('locomoção restrita custa 1/10 (sobretaxa normal)', () =>
    // voador Médio 2º sistema: 200×1×144 = 28800 → 2880 + 500 = 3380
    expect(locomotionCost('voador', 'medio', 2, true)).toBe(3380));

  it('modificador de locomoção custa 1× o sistema base, sem sobretaxa', () => {
    // garras p/ escalar: base andante Médio = 10×1×36 = 360
    expect(droidItemCost({ cat: 'mod', id: 'garrasEscalar' }, 'medio')).toBe(360);
    // pés magnéticos: base = locomoção do tamanho (esteira Pequeno) = 20×2×16 = 640
    expect(droidItemCost({ cat: 'mod', id: 'pesMagneticos' }, 'pequeno')).toBe(640);
  });

  it('autodestruição custa por tamanho (dano máx. ×20), sem FC', () => {
    expect(droidItemCost({ cat: 'acc', id: 'autodestruicao' }, 'pequeno')).toBe(480);
    expect(droidItemCost({ cat: 'acc', id: 'autodestruicao' }, 'medio')).toBe(720);
  });

  it('total: sobretaxa de locomoção segue a ordem (2º, 3º sistema...)', () => {
    const systems = [
      { cat: 'loc', id: 'rodas' },   // 2º sistema: 5×1×64 + 500 = 820
      { cat: 'app', id: 'garra' },   // 20×1 = 20
      { cat: 'loc', id: 'andante' }, // 3º sistema: 10×1×36 + 1000 = 1360
    ];
    expect(droidSystemsTotal(systems, 'medio')).toBe(820 + 20 + 1360);
  });
});

// ─── Deslocamento ───────────────────────────────────────────────────────────

describe('droidBestSpeed — maior deslocamento dos sistemas possuídos', () => {
  it('Médio sem sistemas extras → andante 6 sq', () =>
    expect(droidBestSpeed([], 'medio')).toBe(6));

  it('Pequeno sem sistemas extras → esteira 4 sq', () =>
    expect(droidBestSpeed([], 'pequeno')).toBe(4));

  it('Pequeno com voador → 9 sq', () =>
    expect(droidBestSpeed([{ cat: 'loc', id: 'voador' }], 'pequeno')).toBe(9));

  it('acessórios não afetam o deslocamento', () =>
    expect(droidBestSpeed([{ cat: 'acc', id: 'bateria' }], 'medio')).toBe(6));
});

// ─── Armadura embutida e dano desarmado ─────────────────────────────────────

describe('droidArmorInfo — armadura embutida instalada', () => {
  it('sem armadura → null', () =>
    expect(droidArmorInfo([{ cat: 'acc', id: 'bateria' }])).toBeNull());

  it('retorna a última armadura adicionada (não cumulativas)', () => {
    const arm = droidArmorInfo([
      { cat: 'arm', id: 'acoPlastico' },
      { cat: 'arm', id: 'quadranio' },
    ]);
    expect(arm.ref).toBe(2);
    expect(arm.maxDex).toBe(4);
    expect(arm.tier).toBe('leves');
  });
});

describe('droidBestUnarmedDamage — Tabela 11-4 (mãos inclusas + anexos)', () => {
  it('Médio sem anexos extras → mão inclusa 1d3', () =>
    expect(droidBestUnarmedDamage([], 'medio')).toBe('1d3'));

  it('Médio com garra → 1d4 (melhor dado vence)', () =>
    expect(droidBestUnarmedDamage([{ cat: 'app', id: 'garra' }], 'medio')).toBe('1d4'));

  it('Pequeno com garra → 1d3', () =>
    expect(droidBestUnarmedDamage([{ cat: 'app', id: 'garra' }], 'pequeno')).toBe('1d3'));

  it('sonda não melhora o dano da mão', () =>
    expect(droidBestUnarmedDamage([{ cat: 'app', id: 'sonda' }], 'medio')).toBe('1d3'));
});
