import { describe, it, expect } from 'vitest';
import { ALL_FEATS } from '../Feats/index.js';

// Nomes que diferem só por acento/trema/hífen/espaço são a MESMA aptidão —
// duplicatas assim já apareceram ("Lingüista", "Tiro à Queima Roupa").
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[-\s]+/g, ' ').trim();

describe('ALL_FEATS — sem duplicatas', () => {
  it('nenhum par de chaves colide após normalização', () => {
    const seen = new Map();
    for (const key of Object.keys(ALL_FEATS)) {
      const n = norm(key);
      expect(seen.has(n), `duplicata: "${key}" vs "${seen.get(n)}"`).toBe(false);
      seen.set(n, key);
    }
  });

  it('grafias antigas não existem mais', () => {
    expect(ALL_FEATS['Lingüista']).toBeUndefined();
    expect(ALL_FEATS['Tiro à Queima Roupa']).toBeUndefined();
    expect(ALL_FEATS['Linguista']).toBeDefined();
    expect(ALL_FEATS['Tiro à Queima-Roupa']).toBeDefined();
  });
});
