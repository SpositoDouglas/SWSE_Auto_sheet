/*
 * ALL_WEAPONS — armas do SWSE (Tabela 8-3 corpo-a-corpo e 8-4 à distância).
 * Campos:
 *   name   : nome em português (como no livro)
 *   group  : chave em WEAPON_GROUPS (proficiência/foco)
 *   damage : dado de dano SEM bônus (ex. '3d8', '2d6/2d6'); 'Especial'/'—'
 *            não recebem bônus automático; null = Desarmado (calculado)
 *   stun   : dano de atordoamento ('Sim', 'Sim (2d6)', ...) — informativo
 *   rof    : cadência de tiro (armas à distância)
 *   type   : tipo de dano
 *   size   : categoria de tamanho da arma; melee + 'Grande' = duas mãos (2×FOR)
 *   melee  : true = corpo-a-corpo (FOR no ataque e no dano)
 * ponytail: arremesso, munição, área e o −10 de armas duplas ficam de fora —
 * adicionar quando a ficha ganhar rolador/ações de combate.
 */
export const WEAPON_GROUPS = {
  'armas simples':   { feat: 'Proficiência com Armas (Armas Simples)', focus: 'Foco em Arma (Armas Simples)' },
  'pistolas':        { feat: 'Proficiência com Armas (Pistolas)',      focus: 'Foco em Arma (Pistolas)' },
  'rifles':          { feat: 'Proficiência com Armas (Rifles)',        focus: 'Foco em Arma (Rifles)' },
  'sabres-de-luz':   { feat: 'Proficiência com Armas (Sabres-de-luz)', focus: 'Foco em Arma (sabres-de-luz)' },
  'armas avançadas': { feat: 'Proficiência com Armas (armas de combate corpo-a-corpo avançadas)',
                       focus: 'Foco em Arma (armas de combate corpo-a-corpo avançadas)' },
  'armas pesadas':   { feat: 'Proficiência com Armas (armas pesadas)', focus: 'Foco em Arma (armas pesadas)' },
  'armas exóticas':  { feat: 'Proficiência com Arma Exótica',          focus: 'Foco em Arma (arma exótica)' },
};

export const ALL_WEAPONS = [
  // ── Tabela 8-3: corpo-a-corpo ──────────────────────────────────────────────
  // Armas simples
  { name: 'Desarmado',                  group: 'armas simples', damage: null,      type: 'Concussão', size: 'Média', cost: 0, weight: 0, melee: true },
  { name: 'Faca',                       group: 'armas simples', damage: '1d4',     type: 'Cortante ou Perfurante', size: 'Minúscula', cost: 25, weight: 1, melee: true },
  { name: 'Cassetete/Bastão',           group: 'armas simples', damage: '1d6',     type: 'Concussão', size: 'Pequena', cost: 15, weight: 0.5, melee: true },
  { name: 'Cassetete de Atordoamento',  group: 'armas simples', damage: '1d6', stun: 'Sim (2d6)', type: 'Concussão', size: 'Pequena', cost: 15, weight: 0.5, melee: true },
  { name: 'Maça',                       group: 'armas simples', damage: '1d8',     type: 'Concussão', size: 'Média', cost: 50, weight: 2.5, melee: true },
  { name: 'Lança',                      group: 'armas simples', damage: '1d8',     type: 'Perfuração', size: 'Média', cost: 60, weight: 1.5, melee: true },
  { name: 'Baioneta',                   group: 'armas simples', damage: '1d8',     type: 'Perfuração', size: 'Média', cost: 50, weight: 1, melee: true },
  { name: 'Cajado',                     group: 'armas simples', damage: '1d6/1d6', type: 'Concussão', size: 'Grande', cost: 65, weight: 1.8, melee: true },
  // Armas avançadas
  { name: 'Vibroadaga',                 group: 'armas avançadas', damage: '2d4',     type: 'Cortante ou Perfurante', size: 'Minúscula', cost: 200, weight: 1, melee: true },
  { name: 'Vibrolâmina',                group: 'armas avançadas', damage: '2d6',     type: 'Cortante ou Perfurante', size: 'Pequena', cost: 250, weight: 1.8, melee: true, avail: 'Licenciada' },
  { name: 'Vibrobaioneta',              group: 'armas avançadas', damage: '2d6',     type: 'Perfurante', size: 'Média', cost: 350, weight: 1, melee: true, avail: 'Licenciada' },
  { name: 'Pique de Energia',           group: 'armas avançadas', damage: '2d8', stun: 'Sim', type: 'Perfurante e Energia', size: 'Média', cost: 500, weight: 2, melee: true, avail: 'Restrita' },
  { name: 'Cajado Elétrico',            group: 'armas avançadas', damage: '2d6/2d6', stun: 'Sim/Sim', type: 'Concussão e Energia', size: 'Grande', cost: 3000, weight: 2, melee: true, avail: 'Restrita' },
  { name: 'Vibromachado',               group: 'armas avançadas', damage: '2d10',    type: 'Cortante', size: 'Grande', cost: 500, weight: 6, melee: true, avail: 'Restrita' },
  // Sabres-de-luz
  { name: 'Sabre-de-luz, curto',        group: 'sabres-de-luz', damage: '2d6',     type: 'Energia e Cortante', size: 'Pequena', cost: 2500, weight: 0.5, melee: true, avail: 'Rara' },
  { name: 'Sabre-de-luz',               group: 'sabres-de-luz', damage: '2d8',     type: 'Energia e Cortante', size: 'Média', cost: 3000, weight: 1, melee: true, avail: 'Rara' },
  { name: 'Sabre-de-luz, duplo',        group: 'sabres-de-luz', damage: '2d8/2d8', type: 'Energia e Cortante', size: 'Grande', cost: 7000, weight: 2, melee: true, avail: 'Rara' },
  // Exóticas corpo-a-corpo
  { name: 'Atlatl',                     group: 'armas exóticas', damage: '2d4',      type: 'Concussão', size: 'Média', cost: 50, weight: 1.5, melee: true, avail: 'Rara' },
  { name: 'Cajado Amphi',               group: 'armas exóticas', damage: 'Especial', type: 'Veja descrição', size: 'Grande', cost: null, weight: 2, melee: true, avail: 'Rara' },
  { name: 'Cesta',                      group: 'armas exóticas', damage: '2d4',      type: 'Concussão', size: 'Grande', cost: 100, weight: 1.8, melee: true, avail: 'Rara' },
  // ── Tabela 8-4: à distância ────────────────────────────────────────────────
  // Armas simples
  { name: 'Esfera de Energia',          group: 'armas simples', damage: '2d8', rof: 'U', type: 'Energia', size: 'Minúscula', cost: 20, weight: 0.25, melee: false, avail: 'Licenciada Rara' },
  { name: 'Granada, de Fragmentação',   group: 'armas simples', damage: '4d6', rof: 'U', type: 'Corte', size: 'Minúscula', cost: 200, weight: 0.5, melee: false, avail: 'Militar' },
  { name: 'Granada, de Íon',            group: 'armas simples', damage: '4d6', rof: 'U', type: 'Energia (íon)', size: 'Minúscula', cost: 250, weight: 0.5, melee: false, avail: 'Restrita' },
  { name: 'Granada, de Atordoamento',   group: 'armas simples', damage: '4d6', stun: 'Sim (4d6)', rof: 'U', type: 'Energia', size: 'Minúscula', cost: 250, weight: 0.5, melee: false, avail: 'Restrita' },
  { name: 'Detonador Termal',           group: 'armas simples', damage: '8d6', rof: 'U', type: 'Energia', size: 'Minúscula', cost: 2000, weight: 1, melee: false, avail: 'Ilegal' },
  { name: 'Funda',                      group: 'armas simples', damage: '1d4', rof: 'U', type: 'Concussão', size: 'Pequena', cost: 35, weight: 0.3, melee: false },
  { name: 'Arco',                       group: 'armas simples', damage: '1d6', rof: 'U', type: 'Perfuração', size: 'Média', cost: 300, weight: 1.4, melee: false },
  { name: 'Rede',                       group: 'armas simples', damage: '—', rof: 'U', type: '—', size: 'Grande', cost: 25, weight: 4.5, melee: false },
  // Pistolas
  { name: 'Pistola Blaster de Bolso',   group: 'pistolas', damage: '3d4', rof: 'U', type: 'Energia', size: 'Minúscula', cost: 300, weight: 0.5, melee: false, avail: 'Ilegal' },
  { name: 'Pistola Blaster',            group: 'pistolas', damage: '3d6', stun: 'Sim', rof: 'U', type: 'Energia', size: 'Pequena', cost: 500, weight: 1, melee: false, avail: 'Restrita' },
  { name: 'Pistola Blaster Esportiva',  group: 'pistolas', damage: '3d4', stun: 'Sim', rof: 'U', type: 'Energia', size: 'Pequena', cost: 300, weight: 1, melee: false, avail: 'Licenciada' },
  { name: 'Pistola de Íon',             group: 'pistolas', damage: '3d6', rof: 'U', type: 'Energia (íon)', size: 'Pequena', cost: 250, weight: 1, melee: false, avail: 'Licenciada' },
  { name: 'Pistola de Projéteis',       group: 'pistolas', damage: '2d6', rof: 'U', type: 'Perfuração', size: 'Pequena', cost: 250, weight: 1.4, melee: false, avail: 'Licenciada' },
  { name: 'Pistola Blaster Pesada',     group: 'pistolas', damage: '3d8', stun: 'Sim', rof: 'U', type: 'Energia', size: 'Média', cost: 750, weight: 1.3, melee: false, avail: 'Militar' },
  // Rifles
  { name: 'Carabina Blaster',           group: 'rifles', damage: '3d8', stun: 'Sim', rof: 'U, A', type: 'Energia', size: 'Média', cost: 900, weight: 2.2, melee: false, avail: 'Restrita' },
  { name: 'Rifle Blaster',              group: 'rifles', damage: '3d8', stun: 'Sim', rof: 'U, A', type: 'Energia', size: 'Média', cost: 1000, weight: 4.5, melee: false, avail: 'Restrita' },
  { name: 'Rifle Blaster Esportivo',    group: 'rifles', damage: '3d6', stun: 'Sim', rof: 'U', type: 'Energia', size: 'Média', cost: 800, weight: 4, melee: false, avail: 'Licenciada' },
  { name: 'Rifle de Íon',               group: 'rifles', damage: '3d8', rof: 'U', type: 'Energia (íon)', size: 'Média', cost: 800, weight: 3.1, melee: false, avail: 'Restrita' },
  { name: 'Rifle de Projéteis',         group: 'rifles', damage: '2d8', rof: 'U, A', type: 'Perfuração', size: 'Média', cost: 300, weight: 4, melee: false, avail: 'Restrita' },
  { name: 'Blaster de Repetição Leve',  group: 'rifles', damage: '3d8', rof: 'A', type: 'Energia', size: 'Grande', cost: 1200, weight: 6, melee: false, avail: 'Militar' },
  { name: 'Rifle Blaster Pesado',       group: 'rifles', damage: '3d10', stun: 'Sim', rof: 'U, A', type: 'Energia', size: 'Grande', cost: 2000, weight: 6, melee: false, avail: 'Militar' },
  // Armas pesadas
  { name: 'Lançador de Granadas',       group: 'armas pesadas', damage: 'Especial', rof: 'U', type: 'Varia', size: 'Média', cost: 500, weight: 5, melee: false, avail: 'Militar' },
  { name: 'Blaster de Repetição Rápida', group: 'armas pesadas', damage: '3d10', rof: 'A', type: 'Energia', size: 'Grande', cost: 4000, weight: 12, melee: false, avail: 'Militar' },
  { name: 'Canhão Blaster',             group: 'armas pesadas', damage: '3d12', rof: 'U', type: 'Energia', size: 'Grande', cost: 3000, weight: 18, melee: false, avail: 'Militar' },
  { name: 'Lançador de Mísseis',        group: 'armas pesadas', damage: '6d6', rof: 'U', type: 'Corte', size: 'Grande', cost: 1500, weight: 10, melee: false, avail: 'Militar' },
  { name: 'Blaster E-Web de Repetição', group: 'armas pesadas', damage: '3d12', rof: 'A', type: 'Energia', size: 'Enorme', cost: 8000, weight: 38, melee: false, avail: 'Militar' },
  // Exóticas à distância
  { name: 'Lança-chamas',               group: 'armas exóticas', damage: '3d6', rof: 'U', type: 'Fogo', size: 'Média', cost: 1000, weight: 7, melee: false, avail: 'Militar' },
  { name: 'Besta de Energia',           group: 'armas exóticas', damage: '3d10', rof: 'U', type: 'Energia e Perfuração', size: 'Grande', cost: 1500, weight: 8, melee: false, avail: 'Licenciada Rara' },
];
