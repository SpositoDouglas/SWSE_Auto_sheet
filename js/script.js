'use strict';

import { ALL_CLASSES, XP_THRESHOLDS, LEVEL_BENEFITS, MULTICLASS_EXCLUDED } from '../Classes/index.js';
import { SPECIES_DATA } from '../Species/index.js';
import { ALL_FEATS } from '../Feats/index.js';
import { ALL_FORCE_POWERS } from '../ForcePowers/index.js';
import { ALL_FORCE_TALENTS } from '../ForceTalents/index.js';
import { ALL_FORCE_TECHNIQUES, ALL_FORCE_SECRETS } from '../ForceTechniques/index.js';
import { calcMod, calcDefense, calcSkill, calcHpPerLevel, calcHpLevel1, calcMulticlassBAB, calcDamageBonus, calcDamageThreshold, calcForcePoints, conditionEffect, calcArmoredReflexLevel, calcAttackBonus, calcWeaponDamageBonus, calcHpBarState, calcSecondWindHeal } from '../src/logic/calculations.js';
import { ALL_ARMOR, TIER_SPEED } from '../Armor/index.js';
import { ALL_WEAPONS, WEAPON_GROUPS } from '../Weapons/index.js';
import { SPECIES_DROIDE, DROID_DEGREES, DROID_SIZES, DROID_LOCOMOTION, DROID_APPENDAGES, DROID_ACCESSORIES, DROID_LOCO_MODS, DROID_ARMOR, DROID_BUDGET } from '../Species/droide.js';
import { droidAbilityAdj, droidItemCost, droidSystemsTotal, droidBestSpeed, droidArmorInfo, droidBestUnarmedDamage } from '../src/logic/droid.js';
import { ALL_EQUIPMENT } from '../Equipment/index.js';
import { carryingCapacity, SIZE_CARRY_FACTOR } from '../src/logic/equipment.js';

// ============================================================
//  STAR WARS SAGA EDITION — FICHA ONLINE
// ============================================================

const LS_KEY = 'swse-character-sheet';

// Aptidões renomeadas no dedupe (fichas antigas podem ter a grafia velha).
const RENAMED_FEATS = {
  'Lingüista': 'Linguista',
  'Tiro à Queima Roupa': 'Tiro à Queima-Roupa',
};

// ── Tooltip global (hover + pin ao clicar) ────────────────────────────────────

function escTooltip(text) {
  return (text || '').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

(function initTooltip() {
  const tip = document.createElement('div');
  tip.id = 'sw-tooltip';
  tip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip);

  let pinned = false;
  let pinnedEl = null;

  function show(text, x, y) {
    tip.textContent = text;
    tip.classList.add('visible');
    positionTip(x, y);
  }

  function hide() {
    tip.classList.remove('visible');
    tip.classList.remove('pinned');
    pinned = false;
    pinnedEl = null;
  }

  function positionTip(x, y) {
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    tip.style.left = '0';
    tip.style.top  = '0';
    const tw = tip.offsetWidth  || 260;
    const th = tip.offsetHeight || 60;
    let lx = x + margin;
    let ly = y + margin;
    if (lx + tw > vw - 8) lx = x - tw - margin;
    if (ly + th > vh - 8) ly = y - th - margin;
    tip.style.left = Math.max(8, lx) + 'px';
    tip.style.top  = Math.max(8, ly) + 'px';
  }

  document.addEventListener('mouseover', e => {
    if (pinned) return;
    const el = e.target.closest('.has-tooltip');
    if (!el) { tip.classList.remove('visible'); return; }
    const text = el.dataset.tooltip;
    if (!text) return;
    show(text, e.clientX, e.clientY);
  });

  document.addEventListener('mousemove', e => {
    if (!tip.classList.contains('visible') || pinned) return;
    positionTip(e.clientX, e.clientY);
  });

  document.addEventListener('mouseout', e => {
    if (pinned) return;
    const el = e.target.closest('.has-tooltip');
    if (el) tip.classList.remove('visible');
  });

  document.addEventListener('click', e => {
    const el = e.target.closest('.has-tooltip');
    if (!el) {
      if (pinned) hide();
      return;
    }
    // Clique no botão de remover não deve pinnar
    if (e.target.closest('.at-remove-btn')) return;
    const text = el.dataset.tooltip;
    if (!text) return;
    if (pinned && pinnedEl === el) {
      hide();
    } else {
      pinned = true;
      pinnedEl = el;
      show(text, e.clientX, e.clientY);
      tip.classList.add('pinned');
    }
    e.stopPropagation();
  });
})();

// ============================================================
//  SKILLS DEFINITION
//  trainedOnly: ^ cannot be used untrained
//  armorPenalty: * armor check penalty applies
//  custom: user fills in the name (Knowledge skills)
//  marker: ► shown on original sheet
// ============================================================
const SKILLS = [
  { id: 'acrobatics',   name: 'Acrobacia',           ability: 'dex', armorPenalty: true,  trainedOnly: false },
  { id: 'knowBureaucracy', name: 'Conhecimento (Burocracia)',        ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Procedimentos em negócios, sistemas legais e regulamentos, e estrutura organizacional.' },
  { id: 'knowGalactic',    name: 'Conhecimento (Galáctico)',         ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Planetas, planeta natal, setores do espaço, história galáctica e a Força.' },
  { id: 'knowLifeSci',     name: 'Conhecimento (C. Biológicas)', ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Biologia, botânica, genética, arqueologia, xenobiologia, medicina e medicina forense.' },
  { id: 'knowPhysSci',     name: 'Conhecimento (C. Físicas)',  ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Astronomia, astronavegação, química, matemática, física e engenharia.' },
  { id: 'knowSocialSci',   name: 'Conhecimento (C. Sociais)',  ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Sociologia, psicologia, filosofia, teologia e criminologia.' },
  { id: 'knowTactics',     name: 'Conhecimento (Táticas)',           ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Técnicas e estratégias para posicionar e manobrar forças em combate.' },
  { id: 'knowTech',        name: 'Conhecimento (Tecnologia)',        ability: 'int', armorPenalty: false, trainedOnly: true, desc: 'Função e princípios dos aparelhos tecnológicos, além de teorias de ponta e avanços.' },
  { id: 'deception',    name: 'Dissimulação',        ability: 'cha', armorPenalty: false, trainedOnly: false },
  { id: 'climb',        name: 'Escalar',             ability: 'str', armorPenalty: true,  trainedOnly: false },
  { id: 'stealth',      name: 'Furtividade',         ability: 'dex', armorPenalty: true,  trainedOnly: false },
  { id: 'initiative',   name: 'Iniciativa',          ability: 'dex', armorPenalty: true,  trainedOnly: false, marker: true },
  { id: 'mechanics',    name: 'Mecânica',            ability: 'int', armorPenalty: false, trainedOnly: true  },
  { id: 'ride',         name: 'Montar',              ability: 'dex', armorPenalty: true,  trainedOnly: false },
  { id: 'swim',         name: 'Nadar',               ability: 'str', armorPenalty: true,  trainedOnly: false },
  { id: 'gatherInfo',   name: 'Obter Informações',   ability: 'cha', armorPenalty: false, trainedOnly: false },
  { id: 'perception',   name: 'Percepção',           ability: 'wis', armorPenalty: false, trainedOnly: false, marker: true },
  { id: 'persuasion',   name: 'Persuasão',           ability: 'cha', armorPenalty: false, trainedOnly: false },
  { id: 'pilot',        name: 'Pilotar',             ability: 'dex', armorPenalty: false, trainedOnly: false },
  { id: 'jump',         name: 'Saltar',              ability: 'str', armorPenalty: true,  trainedOnly: false },
  { id: 'survival',     name: 'Sobrevivência',       ability: 'wis', armorPenalty: false, trainedOnly: false },
  { id: 'endurance',    name: 'Tolerância',          ability: 'con', armorPenalty: true,  trainedOnly: false },
  { id: 'treatInjury',  name: 'Tratar Ferimentos',   ability: 'wis', armorPenalty: false, trainedOnly: false },
  { id: 'useTheForce',  name: 'Usar a Força',        ability: 'cha', armorPenalty: false, trainedOnly: true  },
  { id: 'useComputer',  name: 'Usar Computador',     ability: 'int', armorPenalty: false, trainedOnly: false },
];

let activeSpeciesKey      = null;
let activeSpeciesAutoLangCount = 0;

// ── Dróide Personalizado (Opção 1) ──
// Grau/tamanho ativos (os ajustes de habilidade já aplicados nos scores) e os
// sistemas comprados com o orçamento de 1º nível (persistidos em __droidSystems).
let activeDroidDegree = null;      // '1'..'5' | null
let activeDroidSize   = 'medio';   // 'medio' | 'pequeno'
let droidSystems      = [];        // [{cat:'loc'|'app'|'acc', id}]

function isDroid() { return activeSpeciesKey === 'droide'; }

// classLevels: [{classKey:'jedi', level:5}, {classKey:'noble', level:3}]
// hpByLevel:   [{classKey:'jedi', classLv:1, roll:10, total:13}, ...] index = charLevel-1
// acquiredTalents: [{classKey, treeKey, talentId, charLevel}, ...]
let classLevels      = [];
let hpByLevel        = [];
let acquiredTalents  = [];
// acquiredForcePowers: ['Mover Objeto', 'Impulso', ...] — pode repetir (cada repetição = uso extra)
let acquiredForcePowers = [];
// Técnicas e Segredos da Força: ['Recuperar Ponto da Força', ...] — nomes do catálogo
let acquiredForceTechniques = [];
let acquiredForceSecrets    = [];
let pendingLevelUp   = null; // {classKey, charLevel, isNew} while waiting HP roll
// Último máximo de Pontos da Força calculado. Serve para redefinir o campo
// #force-points ao subir de nível / trocar a classe do último nível / mudar a
// aptidão Favorecido pela Força, SEM apagar o valor gasto em recálculos comuns.
// null = ainda não semeado (1ª chamada após load/nova ficha).
let lastForcePointsMax = null;

const EXTRA_SKILLS_COUNT = 4;
const WEAPONS_COUNT      = 5;
const EQUIPMENT_ROWS     = 14;
const LANGUAGES_COUNT    = 8;
const TALENTS_COUNT      = 16;
const ADD_FEATS_COUNT    = 16;

// ============================================================
//  UTILITY
// ============================================================

function abilityMod(score) {
  const s = parseInt(score, 10);
  if (isNaN(s)) return null;
  return calcMod(s);
}

function fmtMod(mod) {
  if (mod === null) return '—';
  return mod >= 0 ? '+' + mod : String(mod);
}

function getVal(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  if (el.type === 'checkbox') return el.checked;
  return el.value;
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.type === 'checkbox') { el.checked = !!val; return; }
  el.value = val !== undefined && val !== null ? val : '';
}

function numVal(id, fallback = 0) {
  const v = parseInt(getVal(id), 10);
  return isNaN(v) ? fallback : v;
}

// ============================================================
//  DOM BUILDERS
// ============================================================

function buildWeapons() {
  const container = document.getElementById('weapons-container');
  if (!container) return;
  container.innerHTML = '';

  for (let i = 0; i < WEAPONS_COUNT; i++) {
    const block = document.createElement('div');
    block.className = 'weapon-block';

    // Select do catálogo (Tabelas 8-3/8-4); '' = modo manual (inputs livres).
    const selRow = document.createElement('div');
    selRow.className = 'weapon-sel-row';
    const sel = document.createElement('select');
    sel.className = 'field-input';
    sel.id = `wpn${i}-sel`;
    sel.dataset.key = `wpn${i}-sel`;
    const optManual = document.createElement('option');
    optManual.value = '';
    optManual.textContent = '— MANUAL / VAZIO —';
    sel.appendChild(optManual);
    const byGroup = {};
    ALL_WEAPONS.forEach((w, idx) => (byGroup[w.group] ||= []).push([idx, w]));
    Object.entries(byGroup).forEach(([group, items]) => {
      const og = document.createElement('optgroup');
      og.label = group.toUpperCase();
      items.forEach(([idx, w]) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = `${w.name}${w.damage && w.damage !== '—' ? ` — ${w.damage}` : ''}`;
        og.appendChild(opt);
      });
      sel.appendChild(og);
    });
    selRow.appendChild(sel);
    block.appendChild(selRow);

    const cols = [
      { label: 'ARMA',      key: `wpn${i}-name`,   type: 'text',   cls: '' },
      { label: 'ATQ',       key: `wpn${i}-atk`,    type: 'number', cls: '' },
      { label: 'DANO',      key: `wpn${i}-dmg`,    type: 'text',   cls: '' },
      { label: 'CRÍTICO',   key: `wpn${i}-crit`,   type: 'text',   cls: '' },
      { label: 'ROF',       key: `wpn${i}-rof`,    type: 'text',   cls: '' },
      { label: 'TIPO',      key: `wpn${i}-type`,   type: 'text',   cls: '' },
    ];

    const row1 = document.createElement('div');
    row1.className = 'weapon-row1';

    cols.forEach(col => {
      const wrap = document.createElement('div');
      wrap.className = 'field-group';

      const lbl = document.createElement('label');
      lbl.className = 'field-label';
      lbl.textContent = col.label;

      const inp = document.createElement('input');
      inp.className = 'field-input';
      inp.type = col.type;
      inp.id = col.key;
      inp.dataset.key = col.key;
      inp.autocomplete = 'off';

      wrap.appendChild(lbl);
      wrap.appendChild(inp);
      row1.appendChild(wrap);
    });

    const notesRow = document.createElement('div');
    notesRow.className = 'weapon-notes-row';

    const notesLbl = document.createElement('span');
    notesLbl.className = 'weapon-notes-label';
    notesLbl.textContent = 'NOTAS:';

    const notesInp = document.createElement('input');
    notesInp.className = 'weapon-notes-input';
    notesInp.type = 'text';
    notesInp.id = `wpn${i}-notes`;
    notesInp.dataset.key = `wpn${i}-notes`;
    notesInp.autocomplete = 'off';

    notesRow.appendChild(notesLbl);
    notesRow.appendChild(notesInp);

    block.appendChild(row1);
    block.appendChild(notesRow);
    container.appendChild(block);
  }
}

function buildSkillRow(skill, container) {
  const row = document.createElement('div');
  row.className = 'skill-row';
  row.id = `skill-row-${skill.id}`;

  // Trained checkbox
  const trainedWrap = document.createElement('div');
  trainedWrap.className = 'skill-trained-cb';
  const trainedCb = document.createElement('input');
  trainedCb.type = 'checkbox';
  trainedCb.id = `sk-trained-${skill.id}`;
  trainedCb.dataset.key = `sk-trained-${skill.id}`;
  trainedWrap.appendChild(trainedCb);

  // Name cell
  const nameCell = document.createElement('div');
  nameCell.className = 'skill-name-cell';

  if (skill.custom) {
    const customInp = document.createElement('input');
    customInp.className = 'skill-custom-input';
    customInp.type = 'text';
    customInp.placeholder = skill.name + ' (...)';
    customInp.id = `sk-customname-${skill.id}`;
    customInp.dataset.key = `sk-customname-${skill.id}`;
    customInp.autocomplete = 'off';
    nameCell.appendChild(customInp);
  } else {
    const nameSpan = document.createElement('span');
    nameSpan.className = 'skill-name';
    if (skill.marker) {
      const mSpan = document.createElement('span');
      mSpan.className = 'skill-marker';
      mSpan.textContent = '▶ ';
      nameCell.appendChild(mSpan);
    }
    nameSpan.textContent = skill.name;
    if (skill.desc) nameSpan.title = skill.desc;
    nameCell.appendChild(nameSpan);
  }

  const badge = document.createElement('span');
  badge.className = 'skill-ability-badge';
  badge.textContent = skill.ability.toUpperCase();
  nameCell.appendChild(badge);

  let flags = '';
  if (skill.trainedOnly) flags += '^';
  if (skill.armorPenalty) flags += '*';
  if (flags) {
    const flagSpan = document.createElement('span');
    flagSpan.className = 'skill-flags';
    flagSpan.textContent = flags;
    nameCell.appendChild(flagSpan);
  }

  // Total (auto-calculated)
  const totalDiv = document.createElement('div');
  totalDiv.className = 'skill-total';
  totalDiv.id = `sk-total-${skill.id}`;
  totalDiv.textContent = '—';

  // Half level (auto)
  const halfDiv = document.createElement('div');
  halfDiv.className = 'skill-total';
  halfDiv.style.fontSize = '10px';
  halfDiv.style.color = 'var(--text-dim)';
  halfDiv.id = `sk-half-${skill.id}`;
  halfDiv.textContent = '—';

  // Ability mod (auto)
  const abilDiv = document.createElement('div');
  abilDiv.className = 'skill-total';
  abilDiv.style.fontSize = '10px';
  abilDiv.style.color = 'var(--text-dim)';
  abilDiv.id = `sk-ability-${skill.id}`;
  abilDiv.textContent = '—';

  // Misc input
  const miscInp = document.createElement('input');
  miscInp.className = 'skill-num-input';
  miscInp.type = 'number';
  miscInp.id = `sk-misc-${skill.id}`;
  miscInp.dataset.key = `sk-misc-${skill.id}`;
  miscInp.autocomplete = 'off';

  // Focus checkbox
  const focusWrap = document.createElement('div');
  focusWrap.className = 'skill-focus-cb';
  const focusCb = document.createElement('input');
  focusCb.type = 'checkbox';
  focusCb.id = `sk-focus-${skill.id}`;
  focusCb.dataset.key = `sk-focus-${skill.id}`;
  focusWrap.appendChild(focusCb);

  row.appendChild(trainedWrap);
  row.appendChild(nameCell);
  row.appendChild(totalDiv);
  row.appendChild(halfDiv);
  row.appendChild(abilDiv);
  row.appendChild(miscInp);
  row.appendChild(focusWrap);

  container.appendChild(row);
}

function buildSkills() {
  const container = document.getElementById('skills-container');
  if (!container) return;
  SKILLS.forEach(s => buildSkillRow(s, container));

  // Extra skills
  const extraContainer = document.getElementById('extra-skills-container');
  if (!extraContainer) return;
  for (let i = 0; i < EXTRA_SKILLS_COUNT; i++) {
    const skill = {
      id: `extra${i}`,
      name: '',
      ability: 'str',
      armorPenalty: false,
      trainedOnly: false,
      custom: true,
    };
    buildSkillRow(skill, extraContainer);
  }
}

// Registro do Valor do Lado Negro (SWSE): 24 caixas-base + 1 por ponto do
// modificador de Sabedoria. Reconstruída quando a Sabedoria muda, preservando
// o valor já marcado.
function darkSideBoxCount() {
  const wisScore = numVal('wis-score', NaN);
  const wisMod = isNaN(wisScore) ? 0 : abilityMod(wisScore);
  return 24 + Math.max(0, wisMod);
}

function buildDarkSideTrack() {
  const track = document.getElementById('dark-side-track');
  if (!track) return;
  const count = darkSideBoxCount();

  // Reconstrói só quando o nº de caixas muda, preservando as marcações.
  if (track.children.length !== count) {
    const prevFilled = document.querySelectorAll('.ds-pip.filled').length;
    track.innerHTML = '';
    for (let i = 1; i <= count; i++) {
      const pip = document.createElement('div');
      pip.className = 'ds-pip';
      pip.textContent = i;
      pip.dataset.score = i;
      if (i <= prevFilled) pip.classList.add('filled');
      pip.addEventListener('click', () => toggleDarkSide(i));
      track.appendChild(pip);
    }
  }

  // Marca o ponto de queda para o Lado Negro: quando o Valor do Lado Negro
  // iguala o valor de Sabedoria, o personagem sucumbe totalmente (pág. 96).
  const wisScore = numVal('wis-score', NaN);
  track.querySelectorAll('.ds-pip').forEach(p => {
    const isFall = !isNaN(wisScore) && parseInt(p.dataset.score, 10) === wisScore;
    p.classList.toggle('ds-pip-fall', isFall);
    p.title = isFall ? 'Queda para o Lado Sombrio (Valor do Lado Sombrio = Sabedoria)' : '';
  });
}

function toggleDarkSide(score) {
  const pips = document.querySelectorAll('.ds-pip');
  const currentFilled = [...pips].filter(p => p.classList.contains('filled')).length;
  const clickedPip = [...pips].find(p => parseInt(p.dataset.score) === score);

  if (clickedPip.classList.contains('filled') && score === currentFilled) {
    clickedPip.classList.remove('filled');
  } else {
    pips.forEach(p => {
      const n = parseInt(p.dataset.score);
      p.classList.toggle('filled', n <= score);
    });
  }

  // Atualiza a árvore do Lado Negro (depende do Valor do Lado Negro)
  buildForceTalentsDisplay();
  saveData();
}

function buildEquipmentTable() {
  const tbody = document.getElementById('equipment-tbody');
  if (!tbody) return;
  for (let i = 0; i < EQUIPMENT_ROWS; i++) {
    const tr = document.createElement('tr');
    const cells = [
      { key: `eq-a-item-${i}`,  type: 'text'   },
      { key: `eq-a-loc-${i}`,   type: 'text'   },
      { key: `eq-a-wt-${i}`,    type: 'number' },
      { key: `eq-b-item-${i}`,  type: 'text'   },
      { key: `eq-b-loc-${i}`,   type: 'text'   },
      { key: `eq-b-wt-${i}`,    type: 'number' },
    ];
    cells.forEach(c => {
      const td = document.createElement('td');
      const inp = document.createElement('input');
      inp.className = 'equip-input';
      inp.type = c.type;
      inp.id = c.key;
      inp.dataset.key = c.key;
      inp.autocomplete = 'off';
      td.appendChild(inp);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  }
}

// Soma (ou subtrai, se negativo) créditos no campo da ficha.
function adjustCredits(delta) {
  const el = document.getElementById('credits');
  if (!el) return;
  el.value = (parseInt(el.value, 10) || 0) + delta;
}

// Popula o dropdown do catálogo (Tabela 8-8), agrupado por categoria,
// opcionalmente filtrado por texto (sem acento/caixa).
function populateEquipCatalog(query = '') {
  const sel = document.getElementById('equip-catalog-sel');
  if (!sel) return;
  const normBusca = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = normBusca(query.trim());
  sel.innerHTML = '<option value="">— ADICIONAR DO CATÁLOGO (Tabela 8-8) —</option>';
  const byCat = {};
  ALL_EQUIPMENT.forEach((item, i) => {
    if (q && !normBusca(item.name).includes(q)) return;
    (byCat[item.category] ||= []).push([i, item]);
  });
  Object.entries(byCat).forEach(([cat, items]) => {
    const og = document.createElement('optgroup');
    og.label = cat;
    items.forEach(([i, item]) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `${item.name} — ${item.cost} cr · ${item.weight} kg`;
      og.appendChild(opt);
    });
    sel.appendChild(og);
  });
}

// Popula o dropdown do catálogo de equipamento (Tabela 8-8), agrupado por
// categoria, e liga o botão de adicionar.
function initEquipCatalog() {
  const sel = document.getElementById('equip-catalog-sel');
  const btn = document.getElementById('equip-add-btn');
  if (!sel || !btn) return;

  populateEquipCatalog();
  document.getElementById('equip-catalog-filter')?.addEventListener('input', e =>
    populateEquipCatalog(e.target.value));

  btn.addEventListener('click', () => {
    if (sel.value === '') return;
    const item = ALL_EQUIPMENT[parseInt(sel.value, 10)];
    if (!item) return;
    // Primeira linha vazia da tabela (coluna A de cima a baixo, depois B).
    let slot = null;
    for (const col of ['a', 'b']) {
      for (let i = 0; i < EQUIPMENT_ROWS && !slot; i++) {
        const inp = document.getElementById(`eq-${col}-item-${i}`);
        if (inp && !inp.value.trim()) slot = { item: inp, wt: document.getElementById(`eq-${col}-wt-${i}`) };
      }
      if (slot) break;
    }
    if (!slot) { alert('A tabela de equipamento está cheia — libere uma linha.'); return; }
    slot.item.value = item.name;
    if (slot.wt) slot.wt.value = item.weight;
    if (document.getElementById('equip-buy-cb')?.checked) adjustCredits(-item.cost);
    recalcCarrying();
    scheduleSave();
  });
}

// Popula o select de armadura (Tabela 8-7) com optgroups por categoria,
// no mesmo padrão de initEquipCatalog.
function initArmorCatalog() {
  const sel = document.getElementById('armor-sel');
  if (!sel) return;
  const byTier = {};
  ALL_ARMOR.forEach((a, i) => (byTier[a.tier] ||= []).push([i, a]));
  Object.entries(byTier).forEach(([tier, items]) => {
    const og = document.createElement('optgroup');
    og.label = `Armaduras ${tier[0].toUpperCase()}${tier.slice(1)}`;
    items.forEach(([i, a]) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `${a.name} — REF +${a.ref}${a.fort ? ` · FORT +${a.fort}` : ''} · ${a.cost ?? '—'} cr`;
      og.appendChild(opt);
    });
    sel.appendChild(og);
  });
  // Preenche a linha antes do listener global de change rodar o recalcAll.
  sel.addEventListener('change', syncArmorRow);
}

// Armadura vestida escolhida no catálogo, ou montada dos campos manuais.
// tier null (manual) = sem penalidade e tratado como proficiente.
function getWornArmor() {
  const sel = document.getElementById('armor-sel');
  if (!sel || sel.value === '') return null;
  if (sel.value === 'manual') {
    const ref = numVal('armor-ref-bonus');
    if (!ref) return null; // manual sem bônus REF = sem armadura efetiva
    return {
      name: getVal('armor-worn') || 'Armadura', tier: null, ref,
      fort: numVal('armor-fort-bonus'), maxDex: numVal('armor-max-dex', 99),
      penalty: 0, weight: 0,
    };
  }
  return ALL_ARMOR[parseInt(sel.value, 10)] || null;
}

// Armadura que efetivamente conta nas defesas/perícias: dróides não acumulam
// embutida + vestida (Cap. 11) — vale a de maior bônus REF.
function getActiveArmor() {
  const worn  = getWornArmor();
  const built = isDroid() ? droidArmorInfo(droidSystems) : null;
  if (worn && built) return worn.ref >= built.ref ? worn : built;
  return worn || built;
}

function armorNonProficient(armor) {
  return !!(armor && armor.tier && !characterHasFeat(`Proficiência com Armaduras (${armor.tier})`));
}

// Modo catálogo: preenche e tranca os campos da armor-row (idempotente).
// Modo manual/sem armadura: destranca e não toca nos valores.
function syncArmorRow() {
  const sel = document.getElementById('armor-sel');
  if (!sel) return;
  const catalog = sel.value !== '' && sel.value !== 'manual';
  const armor = catalog ? ALL_ARMOR[parseInt(sel.value, 10)] : null;
  const fields = ['armor-worn', 'armor-ref-bonus', 'armor-fort-bonus', 'armor-max-dex', 'armor-speed'];
  fields.forEach(id => { const el = document.getElementById(id); if (el) el.readOnly = catalog; });
  if (!armor) return;
  setVal('armor-worn', armor.name);
  setVal('armor-ref-bonus', armor.ref);
  setVal('armor-fort-bonus', armor.fort || '');
  setVal('armor-max-dex', armor.maxDex);
  setVal('armor-speed', TIER_SPEED[armor.tier] ? '6→4 · 4→3 qdr.' : '—');
}

// Peso total carregado (soma da tabela) e Capacidade de Carga (FOR² × 0,5 ×
// fator de tamanho; Pernas Extras de dróide +50%). Sistemas embutidos de
// dróide não contam no peso (Cap. 11).
function recalcCarrying() {
  const totalEl = document.getElementById('total-weight');
  const capEl   = document.getElementById('carrying-capacity');
  if (!totalEl || !capEl) return;

  let total = 0;
  for (const col of ['a', 'b']) {
    for (let i = 0; i < EQUIPMENT_ROWS; i++) {
      total += parseFloat(document.getElementById(`eq-${col}-wt-${i}`)?.value) || 0;
    }
  }

  // Armadura vestida pesa (Tabela 8-7); a embutida de dróide não conta (Cap. 11).
  total += getWornArmor()?.weight || 0;

  // Armas escolhidas no catálogo pesam (Tabelas 8-3/8-4).
  for (let i = 0; i < WEAPONS_COUNT; i++) {
    const v = document.getElementById(`wpn${i}-sel`)?.value;
    if (v) total += ALL_WEAPONS[parseInt(v, 10)]?.weight || 0;
  }

  const str = numVal('str-score', 10);
  const sizeKey = isDroid()
    ? activeDroidSize
    : (activeSpeciesKey && SPECIES_DATA[activeSpeciesKey]?.size) || 'medio';
  const extraLegs = isDroid() && droidSystems.some(s => s.cat === 'mod' && s.id === 'pernasExtras');
  const cap = carryingCapacity(str, SIZE_CARRY_FACTOR[sizeKey] ?? 1, extraLegs);

  const overloaded = total > cap;
  totalEl.value = `${Math.round(total * 10) / 10} kg`;
  capEl.value   = `${Math.round(cap * 10) / 10} kg`;
  totalEl.classList.toggle('condition-penalized', overloaded);
  totalEl.title = overloaded
    ? 'Sobrecarregado: acima da capacidade, você perde o mod. de DES na Reflexos e move 1 quadrado por rodada.'
    : 'Soma dos pesos da tabela (automático)';
}

function buildSimpleList(containerId, prefix, count, inputClass, placeholder) {
  const c = document.getElementById(containerId);
  if (!c) return;
  for (let i = 0; i < count; i++) {
    const inp = document.createElement('input');
    inp.className = inputClass;
    inp.type = 'text';
    inp.id = `${prefix}-${i}`;
    inp.dataset.key = `${prefix}-${i}`;
    inp.placeholder = placeholder || '';
    inp.autocomplete = 'off';
    c.appendChild(inp);
  }
}

function buildTwoColList(containerId, prefix, count, rowClass, inputClass, srcClass, srcPlaceholder) {
  const c = document.getElementById(containerId);
  if (!c) return;
  for (let i = 0; i < count; i++) {
    const row = document.createElement('div');
    row.className = rowClass;

    const inp = document.createElement('input');
    inp.className = inputClass;
    inp.type = 'text';
    inp.id = `${prefix}-${i}`;
    inp.dataset.key = `${prefix}-${i}`;
    inp.autocomplete = 'off';

    const src = document.createElement('input');
    src.className = srcClass;
    src.type = 'text';
    src.id = `${prefix}-src-${i}`;
    src.dataset.key = `${prefix}-src-${i}`;
    src.placeholder = srcPlaceholder || '';
    src.autocomplete = 'off';

    row.appendChild(inp);
    row.appendChild(src);
    c.appendChild(row);
  }
}

// ============================================================
//  SPECIES MANAGEMENT
// ============================================================

function updateAutoLanguages(autoLangs) {
  for (let i = 0; i < activeSpeciesAutoLangCount; i++) {
    const el = document.getElementById(`lang-${i}`);
    if (el) el.value = '';
  }
  autoLangs.forEach((lang, i) => {
    const el = document.getElementById(`lang-${i}`);
    if (el) el.value = lang;
  });
  activeSpeciesAutoLangCount = autoLangs.length;
}

function renderSpeciesTraits(speciesData) {
  const panel = document.getElementById('species-traits-panel');
  const body  = document.getElementById('species-traits-body');
  if (!panel || !body) return;

  if (!speciesData) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = '';

  const adjMap   = { str: 'FOR', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' };
  const adjEntries = Object.entries(speciesData.abilityAdj || {});
  const adjText  = adjEntries.length === 0
    ? 'Nenhum'
    : adjEntries.map(([ab, v]) => `${v > 0 ? '+' : ''}${v} ${adjMap[ab]}`).join(', ');

  let html = `<div class="species-adj-row">
    <span class="species-adj-label">AJUSTES DE HABILIDADE:</span>
    <span class="species-adj-value">${adjText}</span>
    <span class="species-adj-sep">|</span>
    <span class="species-adj-label">DESLOCAMENTO:</span>
    <span class="species-adj-value">${speciesData.speed}</span>
    <span class="species-adj-sep">|</span>
    <span class="species-adj-label">IDIOMAS AUTOMÁTICOS:</span>
    <span class="species-adj-value">${speciesData.autoLangs.join(', ')}</span>
  </div>
  <div class="species-traits-list">`;

  speciesData.traits.forEach(trait => {
    html += `<div class="species-trait-item">
      <span class="species-trait-name">${trait.name}</span>
      <span class="species-trait-desc">${trait.desc}</span>
    </div>`;
  });

  html += '</div>';
  body.innerHTML = html;
}

// Ajuste de habilidades efetivo de uma espécie. Para o dróide os ajustes são
// dinâmicos (grau + tamanho); para as demais espécies vêm do próprio objeto.
function resolveSpeciesAdj(key, degree, size) {
  if (key === 'droide') return droidAbilityAdj(degree, size);
  return (key && SPECIES_DATA[key]) ? SPECIES_DATA[key].abilityAdj : {};
}

// Aplica nos inputs de score a diferença entre dois conjuntos de ajustes
// (mesma mecânica de delta usada desde sempre na troca de espécie).
function applyAdjDelta(oldAdj, newAdj) {
  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(ab => {
    const input = document.getElementById(`${ab}-score`);
    if (!input || input.value === '') return;
    const delta = (newAdj[ab] || 0) - (oldAdj[ab] || 0);
    if (delta !== 0) input.value = (parseInt(input.value, 10) || 0) + delta;
  });
}

function applySpecies(newKey) {
  const newData = newKey ? SPECIES_DATA[newKey] : null;

  const oldAdj = resolveSpeciesAdj(activeSpeciesKey, activeDroidDegree, activeDroidSize);

  // Ao virar dróide, lê grau/tamanho dos selects (tamanho padrão: Médio)
  let newDegree = activeDroidDegree, newSize = activeDroidSize;
  if (newKey === 'droide') {
    const degSel  = document.getElementById('droid-degree');
    const sizeSel = document.getElementById('droid-size');
    newDegree = degSel?.value || null;
    newSize   = (sizeSel?.value === 'pequeno') ? 'pequeno' : 'medio';
    if (sizeSel) sizeSel.value = newSize;
  }
  applyAdjDelta(oldAdj, resolveSpeciesAdj(newKey, newDegree, newSize));

  // Limpa a aptidão de escolha de espécie ao trocar de espécie
  acquiredTalents = acquiredTalents.filter(t => t.treeKey !== '__speciesFeat__');

  activeSpeciesKey  = newKey || null;
  activeDroidDegree = newDegree;
  activeDroidSize   = newSize;
  if (!isDroid()) droidSystems = [];

  const speedInput = document.getElementById('speed');
  if (speedInput) {
    if (isDroid())    speedInput.value = droidBestSpeed(droidSystems, activeDroidSize);
    else if (newData) speedInput.value = newData.speed;
    else              speedInput.value = '';
  }

  updateDroidUI();
  updateAutoLanguages(newData ? newData.autoLangs : []);
  renderSpeciesTraits(isDroid() ? droidDisplayData() : newData);
  buildDroidSystemsPanel();
  recalcAll();
  buildBonusFeatsDisplay();
  scheduleSave();
}

// ============================================================
//  DRÓIDE PERSONALIZADO (Opção 1)
// ============================================================

// Troca de grau/tamanho do dróide: aplica só o delta dos ajustes, como na
// troca de espécie (restore nunca reaplica — os scores salvos já os incluem).
function applyDroidConfig(newDegree, newSize) {
  if (!isDroid()) { activeDroidDegree = newDegree; activeDroidSize = newSize; return; }

  applyAdjDelta(
    droidAbilityAdj(activeDroidDegree, activeDroidSize),
    droidAbilityAdj(newDegree, newSize)
  );
  activeDroidDegree = newDegree;
  activeDroidSize   = newSize;

  const speedInput = document.getElementById('speed');
  if (speedInput) speedInput.value = droidBestSpeed(droidSystems, activeDroidSize);

  renderSpeciesTraits(droidDisplayData());
  buildDroidSystemsPanel();
  recalcAll();
  scheduleSave();
}

// Objeto "espécie" sintetizado do dróide atual p/ o painel de características.
function droidDisplayData() {
  const deg  = DROID_DEGREES[activeDroidDegree];
  const size = DROID_SIZES[activeDroidSize];
  const traits = [...SPECIES_DROIDE.traits];
  if (size) traits.unshift({ name: `Tamanho ${size.label}`, desc: size.note });
  if (deg)  traits.unshift({ name: deg.label, desc: `Papéis típicos: ${deg.roles}.` });
  return {
    name: SPECIES_DROIDE.name,
    abilityAdj: droidAbilityAdj(activeDroidDegree, activeDroidSize),
    speed: `${droidBestSpeed(droidSystems, activeDroidSize)} sq`,
    autoLangs: SPECIES_DROIDE.autoLangs,
    traits,
  };
}

// Mostra/esconde os controles de dróide e trava a Constituição (dróides não
// têm CON: o campo fica vazio → mod 0 no HP; Fortitude passa a usar FOR).
function updateDroidUI() {
  const droid = isDroid();

  const conInput = document.getElementById('con-score');
  if (conInput) {
    if (droid && conInput.value !== '') conInput.value = '';
    conInput.disabled    = droid;
    conInput.placeholder = droid ? '—' : '';
    conInput.title       = droid ? 'Dróides não têm valor de Constituição' : '';
  }

  const cfg = document.getElementById('droid-config');
  if (cfg) cfg.style.display = droid ? '' : 'none';

  const fortLbl = document.getElementById('fort-abil-label');
  if (fortLbl) fortLbl.textContent = droid ? 'FOR' : 'CON';

  const sysPanel = document.getElementById('droid-systems-panel');
  if (sysPanel) sysPanel.style.display = droid ? '' : 'none';
}

// Painel SISTEMAS DE DRÓIDE (aba Equipamentos & Extras): itens inclusos,
// adição/remoção por categoria e orçamento de 1000 cr do 1º nível.
function buildDroidSystemsPanel() {
  const panel    = document.getElementById('droid-systems-panel');
  const body     = document.getElementById('droid-systems-body');
  const budgetEl = document.getElementById('droid-budget');
  if (!panel || !body || !budgetEl) return;

  if (!isDroid()) { panel.style.display = 'none'; return; }
  panel.style.display = '';

  const sizeKey = activeDroidSize;
  const size    = DROID_SIZES[sizeKey];
  const baseLoc = DROID_LOCOMOTION[size.baseLocomotion];

  // ── Orçamento ──
  const spent     = droidSystemsTotal(droidSystems, sizeKey);
  const remaining = DROID_BUDGET - spent;
  const over      = remaining < 0;
  budgetEl.classList.toggle('over', over);
  budgetEl.innerHTML =
    `<span class="droid-budget-item">ORÇAMENTO: <strong>${DROID_BUDGET}</strong> cr</span>` +
    `<span class="droid-budget-item">GASTO: <strong>${spent}</strong> cr</span>` +
    `<span class="droid-budget-item${over ? ' droid-budget-danger' : ''}">RESTANTE: <strong>${remaining}</strong> cr</span>` +
    `<label class="droid-loc-restrita-label" for="droid-pay-credits" title="Sistema comprado depois do 1º nível: sai do campo Créditos em vez do orçamento de ${DROID_BUDGET} cr (o valor é estornado se o sistema for removido)."><input type="checkbox" id="droid-pay-credits"> comprar com créditos</label>` +
    (over
      ? `<span class="droid-budget-warn">ATENÇÃO: orçamento de ${DROID_BUDGET} cr excedido — remova sistemas ou marque "comprar com créditos".</span>`
      : `<span class="droid-budget-hint">Créditos não gastos deste orçamento são perdidos. Fator de custo do tamanho ${size.label}: ×${size.costFactor}.</span>`);

  // Nº do próximo sistema de locomoção (o base do tamanho é o 1º)
  const nextLocOrdinal = droidSystems.filter(s => s.cat === 'loc').length + 2;

  // Dano desarmado do melhor anexo (Tabela 11-4) + ½ nível + mod FOR
  const unarmedDie   = droidBestUnarmedDamage(droidSystems, sizeKey);
  const unarmedBonus = calcDamageBonus(getCharLevel() || numVal('total-level', 1)) + (abilityMod(numVal('str-score', 10)) || 0);
  const unarmedTxt   = unarmedDie
    ? ` · Dano desarmado: ${unarmedDie}${unarmedBonus ? (unarmedBonus > 0 ? ` +${unarmedBonus}` : ` −${-unarmedBonus}`) : ''} (anexo + ½ nível + FOR)`
    : '';

  const groups = [
    {
      cat: 'loc', label: 'LOCOMOÇÃO', catalog: DROID_LOCOMOTION,
      included: `${baseLoc.name} — ${baseLoc.speed[sizeKey]} sq (incluso, tamanho ${size.label})`,
      optionLabel: (id, item) =>
        `${item.name} — ${item.speed[sizeKey]} sq · ${droidItemCost({ cat: 'loc', id }, sizeKey, nextLocOrdinal)} cr`,
      hint: `Sistema adicional inclui a sobretaxa (2º +500, 3º +1000... × fator de custo). Deslocamento da ficha = o maior entre os sistemas. Restrita (exclusiva ou limitada) custa 1/10.`,
      extraControl: `<label class="droid-loc-restrita-label" for="droid-loc-restrita" title="Sistema exclusivo (ação de movimento p/ ativar) ou limitado (Tolerância CD 10 após 1 rodada): custa 1/10 do normal."><input type="checkbox" id="droid-loc-restrita"> restrita (÷10)</label>`,
    },
    {
      cat: 'mod', label: 'MODIFICADORES DE LOCOMOÇÃO', catalog: DROID_LOCO_MODS,
      included: null,
      optionLabel: (id, item) => `${item.name} — ${droidItemCost({ cat: 'mod', id }, sizeKey)} cr`,
      hint: 'Cada modificador dobra o custo do sistema de locomoção base (a linha cobra a diferença).',
    },
    {
      cat: 'app', label: 'ANEXOS', catalog: DROID_APPENDAGES,
      included: `2 × Mão (inclusas)${unarmedTxt}`,
      optionLabel: (id, item) => `${item.name} — ${droidItemCost({ cat: 'app', id }, sizeKey)} cr`,
      hint: 'Anexos determinam como o dróide manipula objetos e o dano desarmado (Tabela 11-4).',
    },
    {
      cat: 'arm', label: 'ARMADURA EMBUTIDA', catalog: DROID_ARMOR,
      included: null,
      optionLabel: (id, item) => `${item.name} — Refl +${item.ref} · Des máx +${item.maxDex} · ${droidItemCost({ cat: 'arm', id }, sizeKey)} cr${item.avail ? ` (${item.avail})` : ''}`,
      hint: 'Só uma armadura embutida por vez (adicionar outra substitui). O bônus de armadura entra sozinho na Def. de Reflexos (no lugar do nível heróico; talentos Defesa Blindada melhoram isso) e o Des máx. limita o mod. de DES. Sem penalidade de deslocamento; penalidade de armadura (leve −2 / média −5 / pesada −10) nas perícias com * sem a Proficiência.',
    },
    {
      cat: 'acc', label: 'ACESSÓRIOS', catalog: DROID_ACCESSORIES,
      included: null,
      optionLabel: (id, item) => `${item.name} — ${droidItemCost({ cat: 'acc', id }, sizeKey)} cr`,
      hint: null,
    },
  ];

  let html = `
    <div class="droid-sys-group">
      <div class="droid-sys-group-header"><span class="droid-sys-group-title">PROCESSADOR</span></div>
      <div class="droid-sys-included">Processador Heurístico (incluso) — usa perícias não treinadas e armas sem proficiência (−5), e pode interpretar ordens criativamente.</div>
    </div>`;

  groups.forEach(g => {
    // Itens indisponíveis para o tamanho atual (ex.: Gerador TE 15 só p/ Médio)
    const options = Object.entries(g.catalog).filter(([, item]) => !item.onlySizes || item.onlySizes.includes(sizeKey));
    html += `<div class="droid-sys-group">
      <div class="droid-sys-group-header">
        <span class="droid-sys-group-title">${g.label}</span>
        <label class="sr-only" for="droid-add-sel-${g.cat}">Adicionar em ${g.label}</label>
        <select class="field-input droid-add-select" id="droid-add-sel-${g.cat}">
          <option value="">— ADICIONAR SISTEMA —</option>
          ${options.map(([id, item]) => `<option value="${id}">${g.optionLabel(id, item)}</option>`).join('')}
        </select>
        ${g.extraControl || ''}
        <button type="button" class="droid-add-btn" data-cat="${g.cat}" title="Adicionar o sistema selecionado">+ ADICIONAR</button>
      </div>`;
    if (g.included) html += `<div class="droid-sys-included">${g.included}</div>`;
    if (g.hint)     html += `<div class="droid-sys-hint">${g.hint}</div>`;

    // Linhas dos sistemas comprados desta categoria
    let locOrdinal = 1;
    droidSystems.forEach((item, idx) => {
      const ordinal = item.cat === 'loc' ? ++locOrdinal : 0; // acompanha a sobretaxa
      if (item.cat !== g.cat) return;
      const entry = g.catalog[item.id];
      if (!entry) return;
      // Sistemas pagos com créditos mostram o valor debitado na compra.
      const cost = item.paid ? (item.cost ?? droidItemCost(item, sizeKey, ordinal)) : droidItemCost(item, sizeKey, ordinal);
      let nameExtra = '';
      if (item.cat === 'loc') nameExtra = `${item.restricted ? ' (restrita)' : ''} · ${entry.speed[sizeKey]} sq`;
      if (item.cat === 'arm') nameExtra = ` — Refl +${entry.ref} · Des máx +${entry.maxDex} (${entry.tier})`;
      html += `<div class="droid-sys-row">
        <div class="droid-sys-row-main">
          <span class="droid-sys-row-name">${entry.name}${nameExtra}</span>
          <span class="droid-sys-row-desc">${entry.desc || ''}</span>
        </div>
        <span class="droid-sys-row-cost">${cost} cr${item.paid ? ' (créditos)' : ''}</span>
        <button type="button" class="droid-remove-btn" data-idx="${idx}" title="Remover ${entry.name}" aria-label="Remover ${entry.name}">✕</button>
      </div>`;
    });
    html += `</div>`;
  });

  body.innerHTML = html;

  body.querySelectorAll('.droid-add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const sel = document.getElementById(`droid-add-sel-${btn.dataset.cat}`);
      if (!sel || !sel.value) return;
      const item = { cat: btn.dataset.cat, id: sel.value };
      if (item.cat === 'loc' && document.getElementById('droid-loc-restrita')?.checked) item.restricted = true;
      // Armaduras embutidas não são cumulativas: adicionar substitui a atual
      // (estornando a antiga se tiver sido paga com créditos).
      if (item.cat === 'arm') {
        droidSystems = droidSystems.filter(s => {
          if (s.cat !== 'arm') return true;
          if (s.paid && s.cost) adjustCredits(s.cost);
          return false;
        });
      }
      // Comprado com créditos (pós-1º nível): fora do orçamento de 1000 cr.
      if (document.getElementById('droid-pay-credits')?.checked) {
        const ordinal = item.cat === 'loc' ? droidSystems.filter(s => s.cat === 'loc').length + 2 : 0;
        item.paid = true;
        item.cost = droidItemCost(item, activeDroidSize, ordinal);
        adjustCredits(-item.cost);
      }
      droidSystems.push(item);
      refreshDroidSystems();
    });
  });
  body.querySelectorAll('.droid-remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const [removed] = droidSystems.splice(parseInt(btn.dataset.idx, 10), 1);
      // Estorna o valor de um sistema comprado com créditos.
      if (removed?.paid && removed.cost) adjustCredits(removed.cost);
      refreshDroidSystems();
    });
  });
}

// Após adicionar/remover sistema: deslocamento, painel de traços e save.
// recalcAll porque armadura embutida e sensores afetam defesas e perícias.
function refreshDroidSystems() {
  const speedInput = document.getElementById('speed');
  if (speedInput) speedInput.value = droidBestSpeed(droidSystems, activeDroidSize);
  renderSpeciesTraits(droidDisplayData());
  buildDroidSystemsPanel();
  recalcAll();
  scheduleSave();
}

// ============================================================
//  CLASS MANAGEMENT
// ============================================================

function getCharLevel() {
  return hpByLevel.length;
}

function getClassLevel(classKey) {
  const entry = classLevels.find(e => e.classKey === classKey);
  return entry ? entry.level : 0;
}

function getBestDefBonus() {
  const best = { fort: 0, ref: 0, will: 0 };
  classLevels.forEach(e => {
    const cls = ALL_CLASSES[e.classKey];
    if (!cls) return;
    if ((cls.defenseBonus.fort || 0) > best.fort) best.fort = cls.defenseBonus.fort;
    if ((cls.defenseBonus.ref  || 0) > best.ref)  best.ref  = cls.defenseBonus.ref;
    if ((cls.defenseBonus.will || 0) > best.will)  best.will = cls.defenseBonus.will;
  });
  return best;
}

function getCharBAB() {
  // SWSE multiclasse: soma o BAB de cada classe no seu nível de classe (pág. 28/116)
  const babs = classLevels.map(e => {
    const cls = ALL_CLASSES[e.classKey];
    return cls ? (cls.baseAttack[e.level - 1] || 0) : 0;
  });
  return calcMulticlassBAB(babs);
}

// ── Feat prerequisite helpers ─────────────────────────────────────────────────

function getAbilityScore(ability) {
  const el = document.getElementById(ability + '-score');
  return el ? (parseInt(el.value) || 10) : 10;
}

function isSkillTrained(skillId) {
  const cb = document.getElementById('sk-trained-' + skillId);
  return cb ? cb.checked : false;
}

let _checkingConditionalFeat = false; // guarda de reentrância p/ characterHasFeat
function characterHasFeat(name) {
  const norm = n => n.toLowerCase().replace(/[-\s]+/g, ' ').trim();
  const target = norm(name);
  // Starting feats of all active classes
  for (const entry of classLevels) {
    const cls = ALL_CLASSES[entry.classKey];
    if (cls?.startingFeats?.some(f => norm(f) === target)) return true;
  }
  // Acquired bonus feats (de classe) e aptidões ganhas por nível
  if (acquiredTalents.some(t => (t.treeKey === '__bonusFeat__' || t.treeKey === '__levelFeat__') && norm(t.talentId) === target)) return true;
  // Free-text feat inputs
  const inputs = document.querySelectorAll('[id^="feat-"]');
  for (const inp of inputs) {
    if (norm(inp.value || '') === target) return true;
  }
  // Aptidões automáticas de espécie (sempre concedidas)
  const sp = activeSpeciesKey ? SPECIES_DATA[activeSpeciesKey] : null;
  if (sp && Array.isArray(sp.autoFeats)) {
    if (sp.autoFeats.some(f => norm(f) === target)) return true;
  }
  // Aptidão de escolha de espécie (ex: Humano Aptidão Extra)
  if (acquiredTalents.some(t => t.treeKey === '__speciesFeat__' && norm(t.talentId) === target)) return true;
  // Aptidões condicionais de espécie (concedidas quando a condição é atendida).
  // Guarda contra reentrância: conditionalFeatMet() chama checkFeatPrereqs(),
  // que pode chamar characterHasFeat() de volta.
  if (!_checkingConditionalFeat) {
    if (sp && Array.isArray(sp.conditionalFeats)) {
      _checkingConditionalFeat = true;
      const granted = sp.conditionalFeats.some(cf => norm(cf.feat) === target && conditionalFeatMet(cf));
      _checkingConditionalFeat = false;
      if (granted) return true;
    }
  }
  return false;
}

function checkFeatPrereqs(featName) {
  const feat = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[featName] : null;

  // Traço Não-vivente (Cap. 11): dróides não têm conexão com a Força (não podem
  // ganhar Sensitivo à Força) nem valor de Constituição (não podem pegar
  // aptidões com CON como pré-requisito).
  if (isDroid()) {
    if (featName === 'Sensitivo à Força') {
      return { locked: true, missing: ['Não-dróide (dróides não têm conexão com a Força)'] };
    }
    if (feat?.prereqs?.con) {
      return { locked: true, missing: ['Valor de Constituição (dróides não têm CON)'] };
    }
  }

  if (!feat || !feat.prereqs) return { locked: false, missing: [] };

  const p = feat.prereqs;
  const missing = [];

  const abilities = { str: 'Força', dex: 'Destreza', con: 'Constituição', int: 'Inteligência', wis: 'Sabedoria', cha: 'Carisma' };
  for (const [attr, label] of Object.entries(abilities)) {
    if (p[attr] && getAbilityScore(attr) < p[attr]) {
      missing.push(`${label} ${p[attr]}`);
    }
  }

  if (p.bab && getCharBAB() < p.bab) {
    missing.push(`BAB +${p.bab}`);
  }

  if (p.feats) {
    // For OR groups (array means "any one of these suffices"), each item is required unless it's an array
    // Convention: prereqs.feats is an array of strings (all required)
    // Unless an entry is itself an array (meaning OR among those)
    for (const req of p.feats) {
      if (Array.isArray(req)) {
        if (!req.some(r => characterHasFeat(r))) {
          missing.push(req[0]); // show first option name
        }
      } else {
        if (!characterHasFeat(req)) {
          missing.push(req);
        }
      }
    }
  }

  if (p.trainedSkills) {
    for (const skillId of p.trainedSkills) {
      if (!isSkillTrained(skillId)) {
        missing.push('Treinado em ' + skillDisplayName(skillId));
      }
    }
  }

  return { locked: missing.length > 0, missing };
}

// Nome em português de uma perícia (para mensagens de pré-requisito)
function skillDisplayName(id) {
  const s = (typeof SKILLS !== 'undefined') ? SKILLS.find(sk => sk.id === id) : null;
  return s ? s.name : id;
}

// Verifica os pré-requisitos de uma classe de prestígio.
//  "Duros" (verificáveis, bloqueiam): minLevel, bab, trainedSkills, feats.
//  "Moles" (notes: talentos de certas árvores, condições especiais): apenas
//  exibidos como lembrete — o jogador auto-declara que os cumpre.
function checkClassPrereqs(classKey) {
  const cls = ALL_CLASSES[classKey];
  if (!cls || !cls.prereqs) return { locked: false, missing: [], notes: [] };
  const p = cls.prereqs;
  const missing = [];
  const notes = [];

  if (p.minLevel && getCharLevel() < p.minLevel) missing.push(`Nível ${p.minLevel}º`);
  if (p.bab && getCharBAB() < p.bab) missing.push(`BAB +${p.bab}`);
  if (Array.isArray(p.trainedSkills)) {
    p.trainedSkills.forEach(sid => {
      if (!isSkillTrained(sid)) missing.push('Treinado em ' + skillDisplayName(sid));
    });
  }
  if (Array.isArray(p.feats)) {
    p.feats.forEach(f => {
      if (Array.isArray(f)) {              // OR: basta uma das aptidões
        if (!f.some(o => characterHasFeat(o))) missing.push(f[0]);
      } else if (!characterHasFeat(f)) {
        missing.push(f);
      }
    });
  }
  if (Array.isArray(p.notes)) notes.push(...p.notes);

  return { locked: missing.length > 0, missing, notes };
}

function getClassDisplayName() {
  if (classLevels.length === 0) return '';
  return classLevels.map(e => {
    const cls = ALL_CLASSES[e.classKey];
    return `${cls ? cls.name : e.classKey} ${e.level}`;
  }).join(' / ');
}

// Returns pending talent slots: list of {classKey, classLevel, charLevel} not yet filled
function getPendingTalentSlots() {
  const pending = [];
  hpByLevel.forEach((entry, idx) => {
    const charLv = idx + 1;
    const cls = ALL_CLASSES[entry.classKey];
    if (!cls) return;
    const features = cls.levelFeatures[entry.classLv] || [];
    if (features.includes('talent')) {
      // Conta apenas talentos reais nesse nível (ignora aptidões bônus/nível que
      // compartilham o mesmo charLevel), senão remover o talento não libera o slot.
      const alreadyPicked = acquiredTalents.some(t => t.charLevel === charLv && !isFeatEntry(t));
      if (!alreadyPicked) {
        pending.push({ classKey: entry.classKey, classLv: entry.classLv, charLevel: charLv });
      }
    }
  });
  return pending;
}

function getPendingBonusFeatSlots() {
  const pending = [];
  hpByLevel.forEach((entry, idx) => {
    const charLv = idx + 1;
    const cls = ALL_CLASSES[entry.classKey];
    if (!cls) return;
    const features = cls.levelFeatures[entry.classLv] || [];
    if (features.includes('bonusFeat')) {
      const alreadyPicked = acquiredTalents.some(t => t.charLevel === charLv && t.treeKey === '__bonusFeat__');
      if (!alreadyPicked) {
        pending.push({ classKey: entry.classKey, classLv: entry.classLv, charLevel: charLv });
      }
    }
  });
  return pending;
}

// Aptidões ganhas pelo nível de personagem (Tabela 3-1: níveis 1,3,6,9,12,15,18).
// Não são limitadas à lista de aptidões bônus de classe — um slot por nível.
function getPendingLevelFeatSlots() {
  const pending = [];
  const total = getCharLevel();
  for (let charLv = 1; charLv <= total; charLv++) {
    if (LEVEL_BENEFITS[charLv] && LEVEL_BENEFITS[charLv].feat) {
      const already = acquiredTalents.some(t => t.charLevel === charLv && t.treeKey === '__levelFeat__');
      if (!already) pending.push({ charLevel: charLv });
    }
  }
  return pending;
}

// Entradas de acquiredTalents que representam aptidões (não talentos de árvore)
function isFeatEntry(t) {
  return t.treeKey === '__bonusFeat__' || t.treeKey === '__levelFeat__';
}

// Talento da Força (ocupa o mesmo slot de talento, mas é exibido em painel próprio).
function isForceTalent(t) {
  return t.classKey === '__force__';
}

// Classes de prestígio que concedem Técnicas (níveis pares) e Segredos da Força.
const FORCE_TECHNIQUE_CLASSES = ['forceAdept', 'jediKnight', 'sithApprentice'];
const FORCE_SECRET_CLASSES    = ['forceDisciple', 'jediMaster', 'sithLord'];

// Conta os slots de Técnica e de Segredo concedidos pelas classes do personagem,
// lendo o `levelFeatures` de cada nível ('forceTechnique' / 'forceSecret').
function getForceTechSlots() {
  let techniques = 0, secrets = 0;
  hpByLevel.forEach(entry => {
    const cls = ALL_CLASSES[entry.classKey];
    if (!cls) return;
    const features = cls.levelFeatures[entry.classLv] || [];
    if (features.includes('forceTechnique')) techniques++;
    if (features.includes('forceSecret'))    secrets++;
  });
  return { techniques, secrets };
}

// Personagem tem ao menos uma das classes de Técnicas/Segredos da Força.
function hasForceTechClass() {
  return classLevels.some(e =>
    FORCE_TECHNIQUE_CLASSES.includes(e.classKey) || FORCE_SECRET_CLASSES.includes(e.classKey));
}

// Personagem tem a aptidão Sensitivo à Força? Dróides nunca são sensitivos
// (traço Não-vivente), mesmo que a aptidão tenha ficado de uma espécie anterior.
function characterIsForceSensitive() {
  return !isDroid() && characterHasFeat('Sensitivo à Força');
}

// Maior Valor do Lado Negro atualmente marcado.
function getDarkSideScore() {
  const filled = [...document.querySelectorAll('.ds-pip.filled')];
  return filled.length ? Math.max(...filled.map(p => parseInt(p.dataset.score, 10) || 0)) : 0;
}

// Condição de uma aptidão condicional de espécie está atendida?
//  - requiresTrained: a perícia precisa estar treinada
//  - requiresAnyKnowledge: qualquer perícia de Conhecimento treinada
//  - pré-requisitos da própria aptidão (Des/BAB/etc.) via checkFeatPrereqs
function conditionalFeatMet(cf) {
  if (cf.requiresTrained && !isSkillTrained(cf.requiresTrained)) return false;
  if (cf.requiresAnyKnowledge) {
    const anyKnow = SKILLS.filter(s => s.id.startsWith('know')).some(s => isSkillTrained(s.id));
    if (!anyKnow) return false;
  }
  const { locked } = checkFeatPrereqs(cf.feat);
  return !locked;
}

// Aptidões condicionais da espécie ativa, já com o status (atendida ou não).
function getSpeciesConditionalFeats() {
  const data = activeSpeciesKey ? SPECIES_DATA[activeSpeciesKey] : null;
  if (!data || !Array.isArray(data.conditionalFeats)) return [];
  return data.conditionalFeats.map(cf => {
    const fd = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[cf.feat] : null;
    return {
      feat: cf.feat,
      met: conditionalFeatMet(cf),
      condText: cf.condText || (fd && fd.prereqText !== '—' ? fd.prereqText : '') || '',
      desc: cf.desc || fd?.description || '',
    };
  });
}

// Aptidões iniciais concedidas pelas classes do personagem (automáticas).
// Deduplica por nome, registrando a primeira classe que concede cada uma.
function getStartingFeats() {
  const seen = new Set();
  const list = [];
  classLevels.forEach(e => {
    const cls = ALL_CLASSES[e.classKey];
    if (!cls || !cls.startingFeats) return;
    cls.startingFeats.forEach(f => {
      if (seen.has(f)) return;
      seen.add(f);
      list.push({ name: f, classKey: e.classKey });
    });
  });
  return list;
}

function hasTalent(talentId) {
  return acquiredTalents.some(t => t.talentId === talentId);
}

// Quantas vezes um talento foi escolhido (para talentos repetíveis com limite).
function countTalent(talentId) {
  return acquiredTalents.filter(t => t.talentId === talentId).length;
}

function talentPrereqsMet(talent) {
  if (!talent.prerequisites || talent.prerequisites.length === 0) return true;
  return talent.prerequisites.every(req => hasTalent(req));
}

// Resolve uma entrada de acquiredTalents para o NOME do talento (procura nas
// árvores de todas as classes e nas árvores de Talentos da Força). Entradas de
// aptidão (__bonusFeat__ etc.) não resolvem (retornam '').
function resolveTalentName(t) {
  const cls = t.classKey && ALL_CLASSES[t.classKey];
  if (cls?.talentTrees) {
    for (const tr of cls.talentTrees) {
      const found = tr.talents.find(x => x.id === t.talentId);
      if (found) return found.name;
    }
  }
  if (isForceTalent(t)) {
    const tree = ALL_FORCE_TALENTS.find(tr => tr.key === t.treeKey);
    const found = tree?.talents.find(x => x.id === t.talentId);
    if (found) return found.name;
  }
  return '';
}

// O personagem possui um talento com este NOME (em qualquer classe)?
// Talentos de arma são genéricos (ex.: "Especialização em Arma", escolhendo a
// arma ao pegar) e a ficha não rastreia a arma escolhida; por isso casamos também
// pelo nome-base, ignorando o parêntese da arma (ex.: "(sabres-de-luz)").
function characterHasTalentNamed(name) {
  const norm = n => n.toLowerCase().replace(/[-\s]+/g, ' ').trim();
  const base = n => norm(n).replace(/\s*\(.*\)\s*$/, '').trim();
  const target = norm(name);
  const targetBase = base(name);
  return acquiredTalents.some(t => {
    const rn = resolveTalentName(t);
    if (!rn) return false;
    return norm(rn) === target || base(rn) === targetBase;
  });
}

// Pré-requisito "A; B" ou "A, B" → todos os itens precisam ser satisfeitos.
// Tokens genéricos de escolha do jogador (ex.: "Foco em Arma (arma/grupo
// escolhido)") não podem ser verificados pela ficha — são informativos e não travam.
function isGenericChoiceReq(token) {
  return /escolhid/i.test(token);
}
function reqListMet(str, predicate) {
  return str.split(/[;,]/).map(s => s.trim()).filter(Boolean)
    .every(tok => isGenericChoiceReq(tok) ? true : predicate(tok));
}

// ---- UI builders ----

function buildClassSection() {
  const entriesEl = document.getElementById('class-entries');
  const actionsEl = document.getElementById('class-bar-actions');
  if (!entriesEl || !actionsEl) return;

  // Entries
  entriesEl.innerHTML = '';
  classLevels.forEach(e => {
    const cls = ALL_CLASSES[e.classKey];
    const card = document.createElement('div');
    card.className = 'class-card';

    const nameEl = document.createElement('span');
    nameEl.className = 'class-card-name';
    nameEl.textContent = cls ? cls.name.toUpperCase() : e.classKey.toUpperCase();

    const lvEl = document.createElement('span');
    lvEl.className = 'class-card-level';
    lvEl.textContent = `Nv ${e.level}`;

    const plusBtn = document.createElement('button');
    plusBtn.className = 'class-plus-btn';
    plusBtn.dataset.classKey = e.classKey;
    const maxClassLv = cls ? cls.baseAttack.length : 20;
    if (e.level >= maxClassLv) {
      // Classe no nível máximo (relevante para classes de prestígio de 5/10 níveis)
      plusBtn.textContent = '✓';
      plusBtn.disabled = true;
      plusBtn.title = `${cls ? cls.name : e.classKey} já está no nível máximo (${maxClassLv})`;
    } else {
      plusBtn.textContent = '+';
      plusBtn.title = `Subir de nível em ${cls ? cls.name : e.classKey}`;
      plusBtn.addEventListener('click', () => startLevelUp(e.classKey, false));
    }

    card.appendChild(nameEl);
    card.appendChild(lvEl);
    card.appendChild(plusBtn);
    entriesEl.appendChild(card);
  });

  // Actions
  actionsEl.innerHTML = '';
  const takenKeys = classLevels.map(e => e.classKey);
  const available = Object.keys(ALL_CLASSES).filter(k => !takenKeys.includes(k));

  if (classLevels.length === 0) {
    // No class yet — first level
    const btn = document.createElement('button');
    btn.className = 'class-add-btn class-add-btn--first';
    btn.textContent = '⬡ ESCOLHER CLASSE INICIAL';
    btn.addEventListener('click', () => showClassSelector('first'));
    actionsEl.appendChild(btn);
  } else if (available.length > 0 && getCharLevel() < 20) {
    const btn = document.createElement('button');
    btn.className = 'class-add-btn';
    btn.textContent = '+ MULTICLASSE';
    btn.addEventListener('click', () => showClassSelector('multi'));
    actionsEl.appendChild(btn);
  }

  // Desfazer último nível (corrigir subida de nível errada)
  if (getCharLevel() > 0) {
    const undoBtn = document.createElement('button');
    undoBtn.className = 'class-undo-btn';
    undoBtn.textContent = '↩ DESFAZER NÍVEL';
    undoBtn.title = 'Remove o último nível ganho (PV e escolhas desse nível)';
    undoBtn.addEventListener('click', undoLastLevel);
    actionsEl.appendChild(undoBtn);
  }

  // Update auto-fields
  const totalLv = getCharLevel();
  const lvEl = document.getElementById('total-level');
  if (lvEl) lvEl.value = totalLv || 1;

  // BAB
  const babEl = document.getElementById('base-attack');
  if (babEl && babEl.readOnly !== true) {
    const bab = getCharBAB();
    if (bab > 0) babEl.value = bab;
  }

  // Update class traits panel
  renderClassTraits();
  recalcAll();
  scheduleSave();
}

function showClassSelector(mode) {
  const actionsEl = document.getElementById('class-bar-actions');
  if (!actionsEl) return;

  const takenKeys = (mode === 'first') ? [] : classLevels.map(e => e.classKey);
  // Dróides não podem escolher a classe Jedi (sem conexão com a Força)
  const allKeys      = Object.keys(ALL_CLASSES).filter(k => !takenKeys.includes(k) && !(isDroid() && k === 'jedi'));
  const baseKeys     = allKeys.filter(k => !ALL_CLASSES[k].prestige);
  const prestigeKeys = allKeys.filter(k =>  ALL_CLASSES[k].prestige);

  actionsEl.innerHTML = '';

  const label = document.createElement('span');
  label.className = 'class-selector-label';
  label.textContent = mode === 'first' ? 'Escolha sua classe:' : 'Nova classe:';
  actionsEl.appendChild(label);

  // Classes base
  baseKeys.forEach(key => {
    const btn = document.createElement('button');
    btn.className = 'class-choice-btn';
    btn.textContent = ALL_CLASSES[key].name;
    btn.addEventListener('click', () => startLevelUp(key, mode !== 'first'));
    actionsEl.appendChild(btn);
  });

  // Classes de prestígio — apenas via multiclasse, com pré-requisitos
  if (mode !== 'first' && prestigeKeys.length) {
    const plabel = document.createElement('span');
    plabel.className = 'class-selector-label class-selector-label--prestige';
    plabel.textContent = 'Prestígio:';
    actionsEl.appendChild(plabel);

    prestigeKeys.forEach(key => {
      const cls = ALL_CLASSES[key];
      const { locked, missing, notes } = checkClassPrereqs(key);

      const btn = document.createElement('button');
      btn.className = 'class-choice-btn class-choice-btn--prestige' + (locked ? ' class-choice-btn--locked' : '');
      btn.textContent = cls.name;

      const tip = [];
      if (missing.length) tip.push('Faltando: ' + missing.join(', '));
      if (notes.length)   tip.push('Também exige (confirme): ' + notes.join('; '));
      btn.title = tip.join('\n') || 'Pré-requisitos cumpridos';

      if (locked) {
        btn.disabled = true;
      } else {
        btn.addEventListener('click', () => {
          if (notes.length) {
            showNotification('Lembre-se dos requisitos: ' + notes.join('; '));
          }
          startLevelUp(key, true);
        });
      }
      actionsEl.appendChild(btn);
    });
  }

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'class-choice-btn class-choice-btn--cancel';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.addEventListener('click', () => buildClassSection());
  actionsEl.appendChild(cancelBtn);
}

function startLevelUp(classKey, isNew) {
  const cls = ALL_CLASSES[classKey];
  if (!cls) return;
  const charLv = getCharLevel() + 1;

  // Gate por XP: só permite ganhar o nível se o XP total comportá-lo (Tabela 3-1)
  const xpAllowed = levelFromXP(numVal('xp-total', 0));
  if (charLv > xpAllowed) {
    const needed = XP_THRESHOLDS[charLv - 1];
    showNotification(`XP insuficiente para o nível ${charLv}º (necessário ${fmtXP(needed)} XP).`, true);
    return;
  }

  const classLv = isNew ? 1 : (getClassLevel(classKey) + 1);

  pendingLevelUp = { classKey, classLv, charLv, isNew };

  const panel = document.getElementById('hp-roll-panel');
  if (!panel) return;

  const conMod = abilityMod(numVal('con-score', 10)) || 0;
  const isFirstCharLevel = (charLv === 1);
  const hitDie = cls.hitDie;

  panel.style.display = '';
  let html = `<div class="hp-roll-inner">`;
  html += `<span class="hp-roll-label">`;

  if (isFirstCharLevel) {
    html += `Nível 1 — ${cls.name} (d${hitDie}): HP inicial = ${cls.startingHP}${isDroid() ? ' (dróides não somam CON)' : ' + mod CON'}`;
    html += `</span>`;
    html += `<div class="hp-roll-auto">HP = <strong>${cls.startingHP + conMod}</strong>${isDroid() ? '' : ` (${cls.startingHP} + ${conMod >= 0 ? '+' : ''}${conMod} CON)`}</div>`;
    html += `<button class="hp-confirm-btn" id="hp-confirm-btn">Confirmar</button>`;
    html += `<button class="hp-cancel-btn" id="hp-cancel-btn">Cancelar</button>`;
    html += `<input type="hidden" id="hp-roll-input" value="${cls.startingHP}">`;
  } else {
    const label = isNew
      ? `Nova classe — ${cls.name} nível 1 (d${hitDie}): role 1d${hitDie}`
      : `Nível ${charLv} — ${cls.name} (d${hitDie}): role 1d${hitDie}`;
    html += label + `</span>`;
    html += `<div class="hp-roll-row">`;
    html += `<input class="hp-roll-input" id="hp-roll-input" type="number" min="1" max="${hitDie}" placeholder="1–${hitDie}" autocomplete="off">`;
    html += `<span class="hp-roll-plus">${isDroid() ? '=' : `+ ${conMod >= 0 ? '+' : ''}${conMod} CON =`}</span>`;
    html += `<span class="hp-roll-total" id="hp-roll-total">?</span>`;
    html += `</div>`;
    html += `<button class="hp-confirm-btn" id="hp-confirm-btn">Confirmar</button>`;
    html += `<button class="hp-cancel-btn" id="hp-cancel-btn">Cancelar</button>`;
  }

  html += `</div>`;
  panel.innerHTML = html;

  const rollInput = document.getElementById('hp-roll-input');
  const totalEl   = document.getElementById('hp-roll-total');
  if (rollInput && !isFirstCharLevel) {
    rollInput.addEventListener('input', () => {
      // Limita o valor digitado ao intervalo do dado de vida (1 a hitDie).
      if (rollInput.value !== '') {
        let r = parseInt(rollInput.value, 10);
        if (isNaN(r)) {
          rollInput.value = '';
        } else {
          if (r > hitDie) r = hitDie;
          if (r < 1) r = 1;
          if (String(r) !== rollInput.value) rollInput.value = r;
        }
      }
      const r = parseInt(rollInput.value, 10);
      if (!isNaN(r) && totalEl) {
        const t = Math.max(1, r + conMod);
        totalEl.textContent = t;
      } else if (totalEl) {
        totalEl.textContent = '?';
      }
    });
  }

  document.getElementById('hp-confirm-btn')?.addEventListener('click', () => confirmLevelUp());
  document.getElementById('hp-cancel-btn')?.addEventListener('click', () => {
    pendingLevelUp = null;
    panel.style.display = 'none';
    buildClassSection();
  });
}

function confirmLevelUp() {
  if (!pendingLevelUp) return;
  const { classKey, classLv, charLv, isNew } = pendingLevelUp;
  const cls = ALL_CLASSES[classKey];
  if (!cls) return;

  const rollInput = document.getElementById('hp-roll-input');
  const roll = parseInt(rollInput?.value, 10);
  const conMod = abilityMod(numVal('con-score', 10)) || 0;

  let hpGained;
  if (charLv === 1) {
    hpGained = calcHpLevel1(cls.startingHP, conMod);
  } else {
    if (isNaN(roll) || roll < 1 || roll > cls.hitDie) {
      showNotification(`Digite um resultado válido (1–${cls.hitDie})`, true);
      return;
    }
    hpGained = calcHpPerLevel(roll, conMod);
  }

  // Update hpByLevel
  hpByLevel.push({ classKey, classLv, roll: charLv === 1 ? cls.startingHP : roll, total: hpGained });

  // Update classLevels
  if (isNew || classLv === 1) {
    classLevels.push({ classKey, level: 1 });
  } else {
    const entry = classLevels.find(e => e.classKey === classKey);
    if (entry) entry.level = classLv;
  }

  // Update hp-max
  const hpMax = hpByLevel.reduce((s, e) => s + e.total, 0);
  const hpMaxEl = document.getElementById('hp-max');
  if (hpMaxEl) hpMaxEl.value = hpMax;
  updateHpBar();

  pendingLevelUp = null;
  document.getElementById('hp-roll-panel').style.display = 'none';

  buildClassSection();
  buildTalentsDisplay();
  buildBonusFeatsDisplay();

  showNotification(`Nível ${charLv} — ${cls.name}! +${hpGained} PV`);
}

// Retrocede o último nível de personagem (desfaz uma subida de nível errada).
// Remove os PV ganhos, ajusta o nível de classe e apaga as escolhas (talento/
// aptidões) feitas naquele nível.
function undoLastLevel() {
  if (hpByLevel.length === 0) {
    showNotification('Não há nível para desfazer.', true);
    return;
  }

  const removedCharLevel = hpByLevel.length;
  const last    = hpByLevel[hpByLevel.length - 1];
  const cls     = ALL_CLASSES[last.classKey];
  const clsName = cls ? cls.name : last.classKey;

  if (!confirm(
    `Desfazer o nível ${removedCharLevel}º (${clsName})?\n` +
    `Isso remove os PV ganhos e as escolhas (talento/aptidões) desse nível.`
  )) return;

  // Remove a entrada de PV deste nível
  hpByLevel.pop();

  // Ajusta o nível de classe (ou remove a classe se cair a 0)
  const entry = classLevels.find(e => e.classKey === last.classKey);
  if (entry) {
    if (last.classLv <= 1) {
      classLevels = classLevels.filter(e => e.classKey !== last.classKey);
    } else {
      entry.level = last.classLv - 1;
    }
  }

  // Remove todas as escolhas atreladas a este nível de personagem
  acquiredTalents = acquiredTalents.filter(t => t.charLevel !== removedCharLevel);

  // Recalcula PV máximo
  const hpMaxEl = document.getElementById('hp-max');
  if (hpMaxEl) {
    hpMaxEl.value = hpByLevel.length ? hpByLevel.reduce((s, e) => s + e.total, 0) : '';
  }
  updateHpBar();

  buildClassSection();
  buildTalentsDisplay();
  buildBonusFeatsDisplay();
  scheduleSave();

  showNotification(`Nível ${removedCharLevel}º desfeito (${clsName}).`);
}

// ============================================================
//  XP / PROGRESSÃO DE NÍVEL (Tabela 3-1: Benefícios e
//  Experiência Dependentes do Nível)
// ============================================================

// Maior nível de personagem permitido pelo total de XP (1–20).
function levelFromXP(xp) {
  let lv = 1;
  for (let i = 0; i < XP_THRESHOLDS.length; i++) {
    if (xp >= XP_THRESHOLDS[i]) lv = i + 1;
    else break;
  }
  return lv;
}

const fmtXP = n => n.toLocaleString('pt-BR');

// Atualiza a linha de status (benefícios do nível atual, XP p/ próximo
// nível e aviso de level-up disponível). Chamada por recalcAll().
function updateXpStatus() {
  const statusEl = document.getElementById('xp-level-status');
  if (!statusEl) return;

  const xp        = numVal('xp-total', 0);
  const charLv    = getCharLevel();          // nível já atribuído às classes
  const displayLv = charLv || 1;
  const xpLv      = levelFromXP(xp);

  // Benefícios do nível total atual (Tabela 3-1)
  const ben = LEVEL_BENEFITS[displayLv] || {};
  const badges = [];
  if (ben.feat)         badges.push('<span class="xp-badge xp-badge--feat">APTIDÃO</span>');
  if (ben.abilityBoost) badges.push('<span class="xp-badge xp-badge--abil">AUMENTO DE HABILIDADE</span>');
  const benefitHtml = badges.length
    ? `Nível ${displayLv}º concede: ${badges.join(' ')}`
    : `Nível ${displayLv}º: sem aptidão ou aumento de habilidade`;

  // XP para o próximo nível
  let nextHtml;
  if (displayLv >= 20) {
    nextHtml = '<span class="xp-status-item">Nível máximo (20º) atingido</span>';
  } else {
    const nextThreshold = XP_THRESHOLDS[displayLv];      // XP exigido p/ displayLv+1
    const remaining     = Math.max(0, nextThreshold - xp);
    nextHtml = `<span class="xp-status-item">Próximo nível (${displayLv + 1}º): faltam <strong>${fmtXP(remaining)}</strong> XP (de ${fmtXP(nextThreshold)})</span>`;
  }

  // Aviso de level-up liberado por XP
  let prompt = '';
  if (xpLv > charLv && charLv < 20) {
    prompt = `<span class="xp-levelup-ready">↑ XP suficiente para o nível ${xpLv}º — suba de nível nas classes acima</span>`;
  }

  statusEl.innerHTML =
    `<span class="xp-status-item">${benefitHtml}</span>` + nextHtml + prompt;
}

// ---- Escolhas pendentes (pós-level-up / espécie) ----

// Agrega tudo que ficou por escolher: talentos, aptidões (bônus/nível/espécie),
// poderes, técnicas/segredos da Força e a rolagem de PV em aberto.
function getPendingChoices() {
  const items = [];
  getPendingTalentSlots().forEach(s =>
    items.push({ label: `Talento — ${ALL_CLASSES[s.classKey]?.name || s.classKey}`, target: 'talents-display' }));
  getPendingBonusFeatSlots().forEach(s =>
    items.push({ label: `Aptidão bônus — ${ALL_CLASSES[s.classKey]?.name || s.classKey}`, target: 'class-bonus-feats-display' }));
  getPendingLevelFeatSlots().forEach(s =>
    items.push({ label: `Aptidão do nível ${s.charLevel}º`, target: 'extra-feats-display' }));

  const sp = activeSpeciesKey ? SPECIES_DATA[activeSpeciesKey] : null;
  (sp?.choiceFeats || []).forEach(cf => {
    const done = acquiredTalents.some(t => t.treeKey === '__speciesFeat__' && t.slotName === cf.name);
    if (!done) items.push({ label: `${cf.name} (${sp.name})`, target: 'extra-feats-display' });
  });

  const fp = getForcePowerSlots();
  if (fp.total > acquiredForcePowers.length)
    items.push({ label: `Poder da Força (${acquiredForcePowers.length}/${fp.total})`, target: 'force-powers-container' });

  const ft = getForceTechSlots();
  if (ft.techniques > acquiredForceTechniques.length)
    items.push({ label: 'Técnica da Força', target: 'force-tech-display' });
  if (ft.secrets > acquiredForceSecrets.length)
    items.push({ label: 'Segredo da Força', target: 'force-tech-display' });

  if (pendingLevelUp) items.push({ label: 'Rolagem de PV do novo nível', target: 'hp-roll-panel' });
  return items;
}

function updatePendingBadge() {
  const badge = document.getElementById('pending-badge');
  if (!badge) return;
  const items = getPendingChoices();
  badge.hidden = items.length === 0;
  if (!items.length) return;
  const s = items.length > 1 ? 's' : '';
  badge.textContent = `⚠ ${items.length} escolha${s} pendente${s}`;
  badge.title = items.map(i => `• ${i.label}`).join('\n');
  badge.dataset.target = items[0].target;
}

function renderClassTraits() {
  const panel = document.getElementById('class-traits-panel');
  const body  = document.getElementById('class-traits-body');
  if (!panel || !body) return;
  if (classLevels.length === 0) { panel.style.display = 'none'; return; }

  panel.style.display = '';
  let html = '<div class="class-traits-grid">';

  classLevels.forEach(e => {
    const cls = ALL_CLASSES[e.classKey];
    if (!cls) return;
    const trainedRow = cls.prestige
      ? ''
      : `<div class="class-trait-row"><span class="ctlbl">Perícias Treinadas:</span> ${cls.trainedSkillsBase} + mod INT</div>`;

    // Pré-requisitos (classes de prestígio)
    let prereqRow = '';
    if (cls.prestige && cls.prereqs) {
      const p = cls.prereqs;
      const reqs = [];
      if (p.minLevel) reqs.push(`Nível ${p.minLevel}º`);
      if (p.bab) reqs.push(`BAB +${p.bab}`);
      if (Array.isArray(p.trainedSkills)) p.trainedSkills.forEach(s => reqs.push('Treinado em ' + skillDisplayName(s)));
      if (Array.isArray(p.feats)) p.feats.forEach(f => reqs.push(Array.isArray(f) ? f[0] : f));
      if (Array.isArray(p.notes)) p.notes.forEach(n => reqs.push(n));
      prereqRow = `<div class="class-trait-row"><span class="ctlbl">Pré-requisitos:</span> ${reqs.join('; ')}</div>`;
    }

    // Aptidões iniciais (só classes base concedem)
    const featsRow = (cls.startingFeats && cls.startingFeats.length)
      ? `<div class="class-trait-row class-trait-feats"><span class="ctlbl">Aptidões Iniciais:</span>
        <div class="starting-feats-list">${cls.startingFeats.map(f => {
          const fd = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[f] : null;
          return fd
            ? `<span class="starting-feat-item" title="${fd.description}">${f}${fd.prereqText && fd.prereqText !== '—' ? ` <em>(Pré-req: ${fd.prereqText})</em>` : ''}</span>`
            : `<span class="starting-feat-item">${f}</span>`;
        }).join('')}</div>
      </div>`
      : '';

    html += `<div class="class-trait-entry">
      <div class="class-trait-header">${cls.name.toUpperCase()}${cls.prestige ? ' <span class="class-trait-prestige">Prestígio</span>' : ''}</div>
      <div class="class-trait-row"><span class="ctlbl">Dado de Vida:</span> d${cls.hitDie}</div>
      ${trainedRow}
      <div class="class-trait-row"><span class="ctlbl">Bônus de Defesa:</span> FORT +${cls.defenseBonus.fort||0}, REF +${cls.defenseBonus.ref||0}, VON +${cls.defenseBonus.will||0}</div>
      ${prereqRow}
      ${featsRow}
    </div>`;
  });

  html += '</div>';
  body.innerHTML = html;
}

// ---- Talent display ----

function buildTalentsDisplay() {
  const container = document.getElementById('talents-display');
  if (!container) return;

  const pendingSlots = getPendingTalentSlots();

  let html = '';

  // List acquired class talents (exclui talentos da Força, que têm painel próprio)
  const classTalents = acquiredTalents.filter(t => !isFeatEntry(t) && !isForceTalent(t));
  if (classTalents.length > 0) {
    html += '<div class="acquired-talents">';
    classTalents.forEach(t => {
        const cls = ALL_CLASSES[t.classKey];
        const tree = cls?.talentTrees.find(tr => tr.key === t.treeKey);
        const talent = tree?.talents.find(tl => tl.id === t.talentId);
        if (!talent) return;
        html += `<div class="acquired-talent-item has-tooltip" data-tooltip="${escTooltip(talent.description)}">
          <span class="at-name">${talent.name}</span>
          <span class="at-source">${cls?.name || t.classKey} — ${tree?.name || t.treeKey}</span>
          <button class="at-remove-btn" data-char-level="${t.charLevel}" title="Remover talento">✕</button>
        </div>`;
      });
    html += '</div>';
  } else if (pendingSlots.length === 0) {
    html += '<p class="no-talents-msg">Nenhum talento adquirido.</p>';
  }

  // Pending talent slots
  pendingSlots.forEach(slot => {
    const cls = ALL_CLASSES[slot.classKey];
    html += `<div class="talent-pick-slot">
      <span class="talent-pick-label">
        Talento disponível: ${cls?.name || slot.classKey} nível ${slot.classLv} (Personagem nível ${slot.charLevel})
      </span>
      <button class="talent-pick-btn" data-class="${slot.classKey}" data-char-level="${slot.charLevel}">
        Novo Talento
      </button>
    </div>`;
  });

  container.innerHTML = html;

  // Bind pick buttons
  container.querySelectorAll('.talent-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openTalentModal(btn.dataset.class, parseInt(btn.dataset.charLevel));
    });
  });

  // Bind remove buttons (apenas talentos de classe)
  container.querySelectorAll('.at-remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cl = parseInt(btn.dataset.charLevel);
      acquiredTalents = acquiredTalents.filter(t => !(t.charLevel === cl && !isFeatEntry(t) && !isForceTalent(t)));
      buildTalentsDisplay();
      buildForceTalentsDisplay();
      scheduleSave();
    });
  });

  buildForceTalentsDisplay();
}

// ---- TALENTOS DA FORÇA (painel exclusivo p/ Sensitivo à Força) ----

function buildForceTalentsDisplay() {
  const panel = document.getElementById('force-talents-panel');
  const container = document.getElementById('force-talents-display');
  if (!panel || !container) return;

  const sensitive = characterIsForceSensitive();
  const forceTalents = acquiredTalents.filter(isForceTalent);

  // Painel só aparece para quem é Sensitivo à Força (ou já tem talentos da Força)
  if (!sensitive && forceTalents.length === 0) {
    panel.style.display = 'none';
    container.innerHTML = '';
    return;
  }
  panel.style.display = '';

  const pendingSlots = getPendingTalentSlots();
  let html = '';

  if (forceTalents.length > 0) {
    html += '<div class="acquired-talents">';
    forceTalents.forEach(t => {
      const tree = ALL_FORCE_TALENTS.find(tr => tr.key === t.treeKey);
      const talent = tree?.talents.find(tl => tl.id === t.talentId);
      if (!talent) return;
      html += `<div class="acquired-talent-item has-tooltip" data-tooltip="${escTooltip(talent.description)}">
        <span class="at-name">${talent.name}</span>
        <span class="at-source">${tree?.name || t.treeKey}</span>
        <button class="at-remove-btn" data-char-level="${t.charLevel}" data-force="1" title="Remover talento">✕</button>
      </div>`;
    });
    html += '</div>';
  } else if (pendingSlots.length === 0) {
    html += '<p class="no-talents-msg">Nenhum talento da Força adquirido.</p>';
  }

  // Slots pendentes podem ser preenchidos com um talento da Força
  if (sensitive) {
    pendingSlots.forEach(slot => {
      const cls = ALL_CLASSES[slot.classKey];
      html += `<div class="talent-pick-slot talent-pick-slot--force">
        <span class="talent-pick-label">
          Talento disponível: ${cls?.name || slot.classKey} nível ${slot.classLv} (Personagem nível ${slot.charLevel}º)
        </span>
        <button class="force-talent-pick-btn" data-char-level="${slot.charLevel}">
          + Talento da Força
        </button>
      </div>`;
    });
  }

  container.innerHTML = html;

  container.querySelectorAll('.force-talent-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openForceTalentModal(parseInt(btn.dataset.charLevel));
    });
  });
  container.querySelectorAll('.at-remove-btn[data-force]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cl = parseInt(btn.dataset.charLevel);
      acquiredTalents = acquiredTalents.filter(t => !(t.charLevel === cl && isForceTalent(t)));
      buildTalentsDisplay();
      buildForceTalentsDisplay();
      scheduleSave();
    });
  });
}

// Verifica os pré-requisitos de um talento da Força.
function forceTalentLocked(talent, tree) {
  const missing = [];
  // Árvore do Lado Negro exige Valor do Lado Negro ≥ 1
  if (tree.requiresDarkSide && getDarkSideScore() < 1) {
    missing.push('Valor do Lado Negro ≥ 1');
  }
  // Pré-requisitos de outros talentos (da Força)
  (talent.prerequisites || []).forEach(pid => {
    if (!acquiredTalents.some(t => isForceTalent(t) && t.talentId === pid)) {
      const name = findForceTalentName(pid);
      missing.push(name);
    }
  });
  // Atributo mínimo
  if (talent.requiresAbility) {
    const labels = { str: 'Força', dex: 'Destreza', con: 'Constituição', int: 'Inteligência', wis: 'Sabedoria', cha: 'Carisma' };
    for (const [ab, min] of Object.entries(talent.requiresAbility)) {
      if (getAbilityScore(ab) < min) missing.push(`${labels[ab] || ab} ${min}`);
    }
  }
  // Poder da Força necessário (ex.: Visões requer Visão Distante)
  if (talent.requiresPower && !acquiredForcePowers.includes(talent.requiresPower)) {
    missing.push(`Poder: ${talent.requiresPower}`);
  }
  return { locked: missing.length > 0, missing };
}

function findForceTalentName(id) {
  for (const tree of ALL_FORCE_TALENTS) {
    const t = tree.talents.find(tl => tl.id === id);
    if (t) return t.name;
  }
  return id;
}

function openForceTalentModal(charLevel) {
  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body || typeof ALL_FORCE_TALENTS === 'undefined') return;

  title.textContent = `TALENTO DA FORÇA — ESCOLHA (Personagem nível ${charLevel}º)`;

  let html = '';
  ALL_FORCE_TALENTS.forEach(tree => {
    html += `<div class="tm-tree">
      <div class="tm-tree-name">${tree.name}</div>
      <div class="tm-tree-desc">${tree.description}</div>
      <div class="tm-talents">`;

    tree.talents.forEach(talent => {
      const picked = acquiredTalents.filter(t => isForceTalent(t) && t.talentId === talent.id).length;
      const { locked: prereqLocked, missing } = forceTalentLocked(talent, tree);
      const maxPicks = talent.multiSelect ? Infinity : 1;
      const atLimit = picked >= maxPicks;
      const locked = prereqLocked || atLimit;

      const checkMark = picked > 0 ? ` <span class="tm-pick-count">✓${picked > 1 || talent.multiSelect ? ` ×${picked}` : ''}</span>` : '';
      html += `<div class="tm-talent ${locked ? 'tm-locked' : 'tm-available'}" data-talent-id="${talent.id}" data-tree="${tree.key}">
        <div class="tm-talent-name">${talent.name}${checkMark}</div>`;

      if (talent.prerequisites?.length || tree.requiresDarkSide || talent.requiresAbility || talent.requiresPower) {
        const reqText = [];
        if (tree.requiresDarkSide) reqText.push('Valor do Lado Negro ≥ 1');
        (talent.prerequisites || []).forEach(pid => reqText.push(findForceTalentName(pid)));
        if (talent.requiresAbility) {
          const labels = { str: 'Força', dex: 'Destreza', con: 'Constituição', int: 'Inteligência', wis: 'Sabedoria', cha: 'Carisma' };
          for (const [ab, min] of Object.entries(talent.requiresAbility)) reqText.push(`${labels[ab] || ab} ${min}`);
        }
        if (talent.requiresPower) reqText.push(`Poder: ${talent.requiresPower}`);
        html += `<div class="tm-prereq ${prereqLocked ? 'tm-prereq-fail' : 'tm-prereq-ok'}">Pré-req: ${reqText.join(', ')}</div>`;
      }
      if (prereqLocked && missing.length) {
        html += `<div class="tm-prereq tm-prereq-fail">Faltando: ${missing.join(', ')}</div>`;
      }
      if (talent.multiSelect) {
        html += `<div class="tm-multi-note">Pode ser escolhido múltiplas vezes</div>`;
      }
      html += `<div class="tm-talent-desc">${talent.description}</div>
      </div>`;
    });

    html += `</div></div>`;
  });

  body.innerHTML = html;

  body.querySelectorAll('.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      acquiredTalents.push({ classKey: '__force__', treeKey: el.dataset.tree, talentId: el.dataset.talentId, charLevel });
      modal.close();
      buildTalentsDisplay();
      buildForceTalentsDisplay();
      scheduleSave();
    });
  });

  modal.showModal();
}

// Preenche dois painéis:
//   • APTIDÕES        (#class-bonus-feats-display): aptidões bônus de classe
//   • APTIDÕES EXTRAS (#extra-feats-display): iniciais de classe, de espécie
//     (automáticas/condicionais/escolha) e ganhas ao subir de nível.
function buildBonusFeatsDisplay() {
  const bonusContainer = document.getElementById('class-bonus-feats-display');
  const extraContainer = document.getElementById('extra-feats-display');
  if (!bonusContainer && !extraContainer) return;

  const pendingBonus = getPendingBonusFeatSlots();
  const pendingLevel = getPendingLevelFeatSlots();

  const startingFeats = getStartingFeats();
  const condFeats  = getSpeciesConditionalFeats();
  const condMet    = condFeats.filter(c => c.met);
  const condUnmet  = condFeats.filter(c => !c.met);
  const bonusFeats = acquiredTalents.filter(t => t.treeKey === '__bonusFeat__');
  const levelFeats = acquiredTalents.filter(t => t.treeKey === '__levelFeat__');
  const speciesData = activeSpeciesKey ? SPECIES_DATA[activeSpeciesKey] : null;
  const autoFeats  = speciesData?.autoFeats || [];
  const choiceFeats = speciesData?.choiceFeats || [];
  const chosenSpeciesFeats = acquiredTalents.filter(t => t.treeKey === '__speciesFeat__');
  const pendingChoiceFeats = choiceFeats.filter(
    cf => !chosenSpeciesFeats.some(t => t.slotName === cf.name)
  );

  // ---- APTIDÕES: aptidões bônus de classe ----
  if (bonusContainer) {
    let html = '';
    if (bonusFeats.length > 0) {
      html += '<div class="acquired-talents">';
      bonusFeats.forEach(t => {
        const cls = ALL_CLASSES[t.classKey];
        const featData = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[t.talentId] : null;
        html += `<div class="acquired-talent-item has-tooltip" data-tooltip="${escTooltip(featData?.description || '')}">
            <span class="at-name">${t.talentId}</span>
            <span class="at-source">${cls?.name || t.classKey} — Aptidão Bônus</span>
            <button class="at-remove-btn" data-char-level="${t.charLevel}" data-tree="__bonusFeat__" title="Remover">✕</button>
          </div>`;
      });
      html += '</div>';
    } else if (pendingBonus.length === 0) {
      html += '<p class="no-talents-msg">Nenhuma aptidão bônus adquirida.</p>';
    }

    // Slots pendentes de aptidão bônus de classe
    pendingBonus.forEach(slot => {
      const cls = ALL_CLASSES[slot.classKey];
      html += `<div class="talent-pick-slot">
        <span class="talent-pick-label">
          Aptidão Bônus disponível: ${cls?.name || slot.classKey} nível ${slot.classLv}
        </span>
        <button class="bonus-feat-pick-btn" data-class="${slot.classKey}" data-char-level="${slot.charLevel}">
          + Escolher Aptidão
        </button>
      </div>`;
    });

    bonusContainer.innerHTML = html;

    bonusContainer.querySelectorAll('.bonus-feat-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        openBonusFeatModal(btn.dataset.class, parseInt(btn.dataset.charLevel));
      });
    });
    bonusContainer.querySelectorAll('.at-remove-btn[data-tree="__bonusFeat__"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cl = parseInt(btn.dataset.charLevel);
        acquiredTalents = acquiredTalents.filter(t => !(t.charLevel === cl && t.treeKey === '__bonusFeat__'));
        recalcAll();
        scheduleSave();
      });
    });
  }

  // ---- APTIDÕES EXTRAS: iniciais de classe, de espécie e ganhas por nível ----
  if (extraContainer) {
    let html = '';
    const hasAnyExtra = startingFeats.length > 0 || condMet.length > 0 ||
      levelFeats.length > 0 || autoFeats.length > 0 || chosenSpeciesFeats.length > 0;

    if (hasAnyExtra) {
      html += '<div class="acquired-talents">';
      // Aptidões automáticas de espécie (sempre concedidas)
      autoFeats.forEach(feat => {
        const featData = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[feat] : null;
        html += `<div class="acquired-talent-item acquired-talent-item--species has-tooltip" data-tooltip="${escTooltip(featData?.description || '')}">
            <span class="at-name">${feat}</span>
            <span class="at-source">${speciesData?.name || ''} — Aptidão de Espécie</span>
          </div>`;
      });
      // Aptidões de escolha de espécie (ex: Humano — Aptidão Extra)
      chosenSpeciesFeats.forEach(t => {
        const featData = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[t.talentId] : null;
        html += `<div class="acquired-talent-item acquired-talent-item--species has-tooltip" data-tooltip="${escTooltip(featData?.description || '')}">
            <span class="at-name">${t.talentId}</span>
            <span class="at-source">${speciesData?.name || ''} — Aptidão Extra</span>
            <button class="at-remove-btn" data-tree="__speciesFeat__" data-slot="${escTooltip(t.slotName || '')}" title="Remover">✕</button>
          </div>`;
      });
      // Condicionais atendidas
      condMet.forEach(c => {
        html += `<div class="acquired-talent-item acquired-talent-item--species has-tooltip" data-tooltip="${escTooltip(c.desc)}">
            <span class="at-name">${c.feat}</span>
            <span class="at-source">${speciesData?.name || ''} — Condicional</span>
          </div>`;
      });
      // Aptidões iniciais de classe
      startingFeats.forEach(sf => {
        const cls = ALL_CLASSES[sf.classKey];
        const featData = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[sf.name] : null;
        html += `<div class="acquired-talent-item acquired-talent-item--auto has-tooltip" data-tooltip="${escTooltip(featData?.description || '')}">
            <span class="at-name">${sf.name}</span>
            <span class="at-source">${cls?.name || sf.classKey} — Inicial</span>
          </div>`;
      });
      // Aptidões ganhas ao subir de nível
      levelFeats.forEach(t => {
        const featData = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[t.talentId] : null;
        html += `<div class="acquired-talent-item has-tooltip" data-tooltip="${escTooltip(featData?.description || '')}">
            <span class="at-name">${t.talentId}</span>
            <span class="at-source">Nível ${t.charLevel}º — Aptidão</span>
            <button class="at-remove-btn" data-char-level="${t.charLevel}" data-tree="__levelFeat__" title="Remover">✕</button>
          </div>`;
      });
      html += '</div>';
    } else if (pendingLevel.length === 0 && condUnmet.length === 0 && pendingChoiceFeats.length === 0) {
      html += '<p class="no-talents-msg">Nenhuma aptidão extra.</p>';
    }

    // Slots pendentes de aptidão de escolha de espécie (ex: Humano)
    pendingChoiceFeats.forEach(cf => {
      html += `<div class="talent-pick-slot talent-pick-slot--species">
        <span class="talent-pick-label">
          ${cf.name} (${speciesData?.name || 'Espécie'}) — escolha uma aptidão
        </span>
        <button class="species-choice-feat-btn" data-slot="${escTooltip(cf.name)}">
          + Escolher Aptidão
        </button>
      </div>`;
    });

    // Aptidões condicionais de espécie ainda não atendidas (informativo)
    condUnmet.forEach(c => {
      html += `<div class="talent-pick-slot talent-pick-slot--cond">
        <span class="talent-pick-label">
          Aptidão condicional (espécie): ${c.feat}${c.condText ? ` — requer ${c.condText}` : ''}
        </span>
      </div>`;
    });

    // Slots pendentes de aptidão ganha por nível total
    pendingLevel.forEach(slot => {
      html += `<div class="talent-pick-slot talent-pick-slot--level">
        <span class="talent-pick-label">
          Aptidão de Nível disponível: Personagem nível ${slot.charLevel}º
        </span>
        <button class="level-feat-pick-btn" data-char-level="${slot.charLevel}">
          + Escolher Aptidão
        </button>
      </div>`;
    });

    extraContainer.innerHTML = html;

    extraContainer.querySelectorAll('.level-feat-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        openLevelFeatModal(parseInt(btn.dataset.charLevel));
      });
    });
    extraContainer.querySelectorAll('.species-choice-feat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        openSpeciesFeatModal(btn.dataset.slot);
      });
    });
    extraContainer.querySelectorAll('.at-remove-btn[data-tree="__levelFeat__"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cl = parseInt(btn.dataset.charLevel);
        acquiredTalents = acquiredTalents.filter(t => !(t.charLevel === cl && t.treeKey === '__levelFeat__'));
        recalcAll();
        scheduleSave();
      });
    });
    extraContainer.querySelectorAll('.at-remove-btn[data-tree="__speciesFeat__"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot;
        acquiredTalents = acquiredTalents.filter(t => !(t.treeKey === '__speciesFeat__' && t.slotName === slot));
        recalcAll();
        scheduleSave();
      });
    });
  }
}

// ============================================================
//  PODERES DA FORÇA
// ============================================================

// Conta quantas vezes uma aptidão foi adquirida (todas as fontes).
function countFeat(name) {
  const norm = n => n.toLowerCase().replace(/[-\s]+/g, ' ').trim();
  const target = norm(name);
  let count = 0;
  // Iniciais de classe
  for (const entry of classLevels) {
    const cls = ALL_CLASSES[entry.classKey];
    if (cls?.startingFeats) count += cls.startingFeats.filter(f => norm(f) === target).length;
  }
  // Bônus, de nível e de escolha de espécie (aptidões adquiridas)
  count += acquiredTalents.filter(t =>
    (t.treeKey === '__bonusFeat__' || t.treeKey === '__levelFeat__' || t.treeKey === '__speciesFeat__')
    && norm(t.talentId) === target
  ).length;
  // Aptidões automáticas de espécie (ex.: Gamorreano → Limite de Dano Aprimorado)
  const sp = activeSpeciesKey ? SPECIES_DATA[activeSpeciesKey] : null;
  if (sp && Array.isArray(sp.autoFeats)) {
    count += sp.autoFeats.filter(f => norm(f) === target).length;
  }
  // Inputs de texto livre de aptidões
  document.querySelectorAll('[id^="feat-"]').forEach(inp => {
    if (norm(inp.value || '') === target) count++;
  });
  return count;
}

// Calcula os slots de poderes da Força do personagem.
//   - cada Treinamento na Força concede 1 + mod. SAB (mínimo 1) poderes
//   - total = nº de Treinamento na Força × poderes por seleção
function getForcePowerSlots() {
  const ftCount = countFeat('Treinamento na Força');
  const wisMod  = abilityMod(numVal('wis-score', 10)) || 0;
  const perSelection = Math.max(1, 1 + wisMod);
  return { ftCount, wisMod, perSelection, total: ftCount * perSelection };
}

// Monta o texto do tooltip de um poder da Força.
function forcePowerTooltip(name) {
  const p = (typeof ALL_FORCE_POWERS !== 'undefined') ? ALL_FORCE_POWERS[name] : null;
  if (!p) return '';
  let txt = p.description || '';
  if (p.time)    txt += `\n\nTempo: ${p.time}`;
  if (p.target)  txt += `\nAlvo: ${p.target}`;
  if (p.special) txt += `\n\nEspecial: ${p.special}`;
  return txt;
}

function buildForcePowersDisplay() {
  const container = document.getElementById('force-powers-container');
  if (!container) return;

  const { ftCount, total } = getForcePowerSlots();
  const acquired = acquiredForcePowers.length;
  const pending  = total - acquired;

  let html = '';

  // Sem a aptidão Treinamento na Força e sem poderes
  if (ftCount === 0 && acquired === 0) {
    html += `<p class="no-talents-msg">Adquira a aptidão <strong>Treinamento na Força</strong> para aprender Poderes da Força.</p>`;
    container.innerHTML = html;
    return;
  }

  // Cabeçalho com a contagem de slots
  html += `<div class="fp-slots-info">Poderes conhecidos: <strong>${acquired}</strong> de <strong>${total}</strong></div>`;

  // Lista de poderes adquiridos
  if (acquired > 0) {
    html += '<div class="acquired-talents">';
    acquiredForcePowers.forEach((name, idx) => {
      const p = (typeof ALL_FORCE_POWERS !== 'undefined') ? ALL_FORCE_POWERS[name] : null;
      const desc = p?.descriptor ? ` <span class="fp-descriptor">${p.descriptor}</span>` : '';
      html += `<div class="acquired-talent-item has-tooltip" data-tooltip="${escTooltip(forcePowerTooltip(name))}">
          <span class="at-name">${name}${desc}</span>
          <span class="at-source">${p?.time || ''}</span>
          <button class="at-remove-btn" data-fp-index="${idx}" title="Remover poder">✕</button>
        </div>`;
    });
    html += '</div>';
  }

  // Slots pendentes
  if (pending > 0) {
    html += `<div class="talent-pick-slot talent-pick-slot--force">
      <span class="talent-pick-label">
        Poder da Força disponível (${acquired}/${total})
      </span>
      <button class="force-power-pick-btn">+ Escolher Poder</button>
    </div>`;
  } else if (pending < 0) {
    // Excedente (ex.: Sabedoria reduziu) — usuário deve remover poderes
    html += `<div class="talent-pick-slot talent-pick-slot--cond">
      <span class="talent-pick-label">
        Você conhece ${acquired} poderes, mas só tem direito a ${total}. Remova ${-pending} poder(es).
      </span>
    </div>`;
  }

  container.innerHTML = html;

  // Escolher poder
  container.querySelectorAll('.force-power-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => openForcePowerModal());
  });

  // Remover poder
  container.querySelectorAll('.at-remove-btn[data-fp-index]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = parseInt(btn.dataset.fpIndex, 10);
      acquiredForcePowers.splice(i, 1);
      buildForcePowersDisplay();
      scheduleSave();
    });
  });
}

function openForcePowerModal() {
  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body || typeof ALL_FORCE_POWERS === 'undefined') return;

  const acquired = acquiredForcePowers.length;
  const total = getForcePowerSlots().total;
  title.textContent = `PODER DA FORÇA — ESCOLHA (${acquired}/${total})`;

  let html = '<div class="tm-tree"><div class="tm-tree-name">Poderes da Força</div>' +
    '<div class="tm-tree-desc">Você pode escolher o mesmo poder mais de uma vez; cada escolha adiciona um uso extra ao seu conjunto.</div>' +
    '<div class="tm-talents">';

  Object.keys(ALL_FORCE_POWERS)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .forEach(name => {
      const p = ALL_FORCE_POWERS[name];
      const owned = acquiredForcePowers.filter(n => n === name).length;
      const ownedMark = owned > 0 ? ` <span class="tm-pick-count">✓ ×${owned}</span>` : '';
      html += `<div class="tm-talent tm-available tm-feat-item" data-power="${escTooltip(name)}">
        <div class="tm-talent-name">${name}${p.descriptor ? ` <span class="fp-descriptor">${p.descriptor}</span>` : ''}${ownedMark}</div>
        <div class="tm-prereq tm-prereq-ok">Tempo: ${p.time} · Alvo: ${p.target}</div>
        <div class="tm-talent-desc">${p.description}</div>
        ${p.special ? `<div class="tm-multi-note">Especial: ${p.special}</div>` : ''}
      </div>`;
    });

  html += '</div></div>';
  body.innerHTML = html;

  body.querySelectorAll('.tm-feat-item.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      acquiredForcePowers.push(el.dataset.power);
      modal.close();
      buildForcePowersDisplay();
      scheduleSave();
    });
  });

  modal.showModal();
}

// ---- TÉCNICAS E SEGREDOS DA FORÇA (painel exclusivo das classes de prestígio) ----

function buildForceTechDisplay() {
  const panel = document.getElementById('force-tech-panel');
  const container = document.getElementById('force-tech-display');
  if (!panel || !container) return;

  const hasClass = hasForceTechClass();
  const anyAcquired = acquiredForceTechniques.length > 0 || acquiredForceSecrets.length > 0;

  // Só aparece para quem tem uma das classes (ou já tem algo adquirido).
  if (!hasClass && !anyAcquired) {
    panel.style.display = 'none';
    container.innerHTML = '';
    return;
  }
  panel.style.display = '';

  const { techniques: techTotal, secrets: secretTotal } = getForceTechSlots();

  let html = '';
  html += renderForceTechGroup('Técnicas da Força', acquiredForceTechniques, techTotal, 'technique', ALL_FORCE_TECHNIQUES);
  html += renderForceTechGroup('Segredos da Força', acquiredForceSecrets, secretTotal, 'secret', ALL_FORCE_SECRETS);

  container.innerHTML = html;

  container.querySelectorAll('.force-tech-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => openForceTechModal(btn.dataset.kind));
  });
  container.querySelectorAll('.at-remove-btn[data-tech-kind]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = parseInt(btn.dataset.index, 10);
      const arr = btn.dataset.techKind === 'technique' ? acquiredForceTechniques : acquiredForceSecrets;
      arr.splice(i, 1);
      buildForceTechDisplay();
      scheduleSave();
    });
  });
}

// Renderiza um grupo (Técnicas ou Segredos): contagem, itens adquiridos e botão.
function renderForceTechGroup(title, acquired, total, kind, catalog) {
  const pending = total - acquired.length;
  let html = `<div class="ft-group">
    <div class="fp-slots-info">${title}: <strong>${acquired.length}</strong> de <strong>${total}</strong></div>`;

  if (acquired.length > 0) {
    html += '<div class="acquired-talents">';
    acquired.forEach((name, idx) => {
      const item = catalog[name];
      html += `<div class="acquired-talent-item has-tooltip" data-tooltip="${escTooltip(item?.description || name)}">
        <span class="at-name">${name}</span>
        <span class="at-source">${kind === 'technique' ? 'Técnica' : 'Segredo'}</span>
        <button class="at-remove-btn" data-tech-kind="${kind}" data-index="${idx}" title="Remover">✕</button>
      </div>`;
    });
    html += '</div>';
  }

  if (pending > 0) {
    html += `<div class="talent-pick-slot talent-pick-slot--force">
      <span class="talent-pick-label">${kind === 'technique' ? 'Técnica' : 'Segredo'} da Força disponível (${acquired.length}/${total})</span>
      <button class="force-tech-pick-btn" data-kind="${kind}">+ Escolher ${kind === 'technique' ? 'Técnica' : 'Segredo'}</button>
    </div>`;
  } else if (pending < 0) {
    html += `<div class="talent-pick-slot talent-pick-slot--cond">
      <span class="talent-pick-label">Você tem ${acquired.length} ${kind === 'technique' ? 'técnicas' : 'segredos'}, mas só tem direito a ${total}. Remova ${-pending}.</span>
    </div>`;
  }

  html += '</div>';
  return html;
}

function openForceTechModal(kind) {
  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body) return;

  const isTech = kind === 'technique';
  const catalog = isTech ? ALL_FORCE_TECHNIQUES : ALL_FORCE_SECRETS;
  const acquired = isTech ? acquiredForceTechniques : acquiredForceSecrets;
  const total = isTech ? getForceTechSlots().techniques : getForceTechSlots().secrets;

  title.textContent = `${isTech ? 'TÉCNICA' : 'SEGREDO'} DA FORÇA — ESCOLHA (${acquired.length}/${total})`;

  let html = `<div class="tm-tree"><div class="tm-tree-name">${isTech ? 'Técnicas' : 'Segredos'} da Força</div>` +
    `<div class="tm-tree-desc">Uma vez escolhido, ${isTech ? 'uma técnica' : 'um segredo'} da Força não pode ser trocado.</div>` +
    '<div class="tm-talents">';

  Object.keys(catalog)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .forEach(name => {
      const item = catalog[name];
      const owned = acquired.filter(n => n === name).length;
      // Técnicas/Segredos não são repetíveis, exceto "Mestria com Poder da Força".
      const alreadyHas = owned > 0 && !item.repeatable;
      const ownedMark = owned > 0 ? ` <span class="tm-pick-count">✓${item.repeatable ? ` ×${owned}` : ''}</span>` : '';
      const cls = alreadyHas ? 'tm-talent tm-locked' : 'tm-talent tm-available tm-feat-item';
      html += `<div class="${cls}" ${alreadyHas ? '' : `data-name="${escTooltip(name)}"`}>
        <div class="tm-talent-name">${name}${ownedMark}</div>
        ${item.repeatable ? '<div class="tm-prereq tm-prereq-ok">Pode ser escolhida várias vezes</div>' : ''}
        <div class="tm-talent-desc">${item.description}</div>
      </div>`;
    });

  html += '</div></div>';
  body.innerHTML = html;

  body.querySelectorAll('.tm-feat-item.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      (isTech ? acquiredForceTechniques : acquiredForceSecrets).push(el.dataset.name);
      modal.close();
      buildForceTechDisplay();
      scheduleSave();
    });
  });

  modal.showModal();
}

// ---- Species choice feat modal ----

function openSpeciesFeatModal(slotName) {
  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body) return;

  const speciesData = activeSpeciesKey ? SPECIES_DATA[activeSpeciesKey] : null;
  title.textContent = `APTIDÃO EXTRA — ${speciesData?.name?.toUpperCase() || 'ESPÉCIE'}`;

  const feats = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS : {};
  let html = '<div class="tm-tree"><div class="tm-tree-name">Escolha qualquer aptidão</div><div class="tm-talents">';

  Object.keys(feats)
    .filter(featName => !feats[featName].speciesOnly)
    // Remove aptidões não-repetíveis já adquiridas por qualquer fonte.
    .filter(featName => feats[featName].multiSelect || !characterHasFeat(featName))
    .forEach(featName => {
    const featData = feats[featName];
    const { locked, missing } = checkFeatPrereqs(featName);
    const isLocked = locked;

    html += `<div class="tm-talent ${isLocked ? 'tm-locked' : 'tm-available'} tm-feat-item" data-feat="${featName}">
      <div class="tm-talent-name">${featName}</div>`;
    if (featData.prereqText && featData.prereqText !== '—') {
      const cls = locked ? 'tm-prereq-fail' : 'tm-prereq-ok';
      html += `<div class="tm-prereq ${cls}">Pré-req: ${featData.prereqText}</div>`;
    }
    if (locked && missing.length) {
      html += `<div class="tm-prereq tm-prereq-fail">Faltando: ${missing.join(', ')}</div>`;
    }
    if (featData.description) {
      html += `<div class="tm-talent-desc">${featData.description}</div>`;
    }
    html += '</div>';
  });

  html += '</div></div>';
  body.innerHTML = html;

  body.querySelectorAll('.tm-feat-item.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      const feat = el.dataset.feat;
      acquiredTalents.push({ classKey: '__species__', treeKey: '__speciesFeat__', talentId: feat, slotName });
      modal.close();
      recalcAll();
      scheduleSave();
    });
  });

  modal.showModal();
}

// ---- Talent modal ----

function openTalentModal(classKey, charLevel) {
  const cls = ALL_CLASSES[classKey];
  if (!cls) return;

  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body) return;

  title.textContent = `SELECT TALENT — ${cls.name.toUpperCase()} (Character Level ${charLevel})`;

  let html = '';
  cls.talentTrees.forEach(tree => {
    html += `<div class="tm-tree">
      <div class="tm-tree-name">${tree.name}</div>
      <div class="tm-tree-desc">${tree.description}</div>
      <div class="tm-talents">`;

    tree.talents.forEach(talent => {
      const prereqMet = talentPrereqsMet(talent);
      const featMet = !talent.requiresFeat || reqListMet(talent.requiresFeat, characterHasFeat);
      const talentReqMet = !talent.requiresTalent || reqListMet(talent.requiresTalent, characterHasTalentNamed);
      const skillMet = !talent.requiresTrainedSkill || isSkillTrained(talent.requiresTrainedSkill);
      const babMet  = !talent.requiresBab || getCharBAB() >= talent.requiresBab;
      const picked = countTalent(talent.id);
      // Limite de escolhas: maxSelect (se definido); senão 1 para não-repetível, ∞ para multiSelect.
      const maxPicks = talent.maxSelect || (talent.multiSelect ? Infinity : 1);
      const atLimit = picked >= maxPicks;
      const locked = !prereqMet || !featMet || !talentReqMet || !skillMet || !babMet || atLimit;

      const checkMark = picked > 0 ? ` <span class="tm-pick-count">✓${picked > 1 || talent.multiSelect ? ` ×${picked}` : ''}</span>` : '';
      html += `<div class="tm-talent ${locked ? 'tm-locked' : 'tm-available'}" data-talent-id="${talent.id}" data-tree="${tree.key}">
        <div class="tm-talent-name">${talent.name}${checkMark}</div>`;

      if (talent.prerequisites?.length) {
        const prereqNames = talent.prerequisites.map(pid => {
          for (const tr of cls.talentTrees) {
            const t = tr.talents.find(x => x.id === pid);
            if (t) return t.name;
          }
          return pid;
        });
        html += `<div class="tm-prereq ${prereqMet ? 'tm-prereq-ok' : 'tm-prereq-fail'}">Pré-req: ${prereqNames.join(', ')}</div>`;
      }
      if (talent.requiresFeat) {
        html += `<div class="tm-prereq ${featMet ? 'tm-prereq-ok' : 'tm-prereq-fail'}">Aptidão: ${talent.requiresFeat}</div>`;
      }
      if (talent.requiresTalent) {
        html += `<div class="tm-prereq ${talentReqMet ? 'tm-prereq-ok' : 'tm-prereq-fail'}">Talento: ${talent.requiresTalent}</div>`;
      }
      if (talent.requiresTrainedSkill) {
        const skName = (SKILLS.find(s => s.id === talent.requiresTrainedSkill) || {}).name || talent.requiresTrainedSkill;
        html += `<div class="tm-prereq ${skillMet ? 'tm-prereq-ok' : 'tm-prereq-fail'}">Perícia treinada: ${skName}</div>`;
      }
      if (talent.requiresBab) {
        html += `<div class="tm-prereq ${babMet ? 'tm-prereq-ok' : 'tm-prereq-fail'}">BAB: +${talent.requiresBab}</div>`;
      }
      if (talent.multiSelect) {
        const limitNote = talent.maxSelect
          ? `Pode ser escolhido até ${talent.maxSelect}× (escolhido ${picked}/${talent.maxSelect})`
          : 'Pode ser escolhido múltiplas vezes';
        html += `<div class="tm-multi-note">${limitNote}</div>`;
      }

      html += `<div class="tm-talent-desc">${talent.description}</div>
      </div>`;
    });

    html += `</div></div>`;
  });

  body.innerHTML = html;

  // Bind click on available talents
  body.querySelectorAll('.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      const talentId = el.dataset.talentId;
      const treeKey  = el.dataset.tree;
      acquiredTalents.push({ classKey, treeKey, talentId, charLevel });
      modal.close();
      buildTalentsDisplay();
      scheduleSave();
    });
  });

  modal.showModal();
}

function openBonusFeatModal(classKey, charLevel) {
  const cls = ALL_CLASSES[classKey];
  if (!cls) return;

  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body) return;

  title.textContent = `APTIDÃO BÔNUS — ${cls.name.toUpperCase()} (Nível ${charLevel})`;

  let html = '<div class="tm-tree"><div class="tm-tree-name">Lista de Aptidões Bônus</div><div class="tm-talents">';
  (cls.bonusFeatList || [])
    // Remove aptidões não-repetíveis já adquiridas por qualquer fonte.
    .filter(featName => {
      const fd = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[featName] : null;
      return (fd && fd.multiSelect) || !characterHasFeat(featName);
    })
    .forEach(featName => {
    const featData = (typeof ALL_FEATS !== 'undefined') ? ALL_FEATS[featName] : null;
    const { locked: prereqLocked, missing } = checkFeatPrereqs(featName);
    const locked = prereqLocked;

    html += `<div class="tm-talent ${locked ? 'tm-locked' : 'tm-available'} tm-feat-item" data-feat="${featName}">
      <div class="tm-talent-name">${featName}</div>`;

    if (featData?.prereqText && featData.prereqText !== '—') {
      const missingClass = prereqLocked ? 'tm-prereq-fail' : 'tm-prereq-ok';
      html += `<div class="tm-prereq ${missingClass}">Pré-req: ${featData.prereqText}</div>`;
    }
    if (prereqLocked && missing.length) {
      html += `<div class="tm-prereq tm-prereq-fail">Faltando: ${missing.join(', ')}</div>`;
    }
    if (featData?.description) {
      html += `<div class="tm-talent-desc">${featData.description}</div>`;
    }
    if (featData?.multiSelect) {
      html += `<div class="tm-multi-note">Pode ser escolhida múltiplas vezes</div>`;
    }

    html += `</div>`;
  });
  html += '</div></div>';

  body.innerHTML = html;

  body.querySelectorAll('.tm-feat-item.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      const feat = el.dataset.feat;
      acquiredTalents.push({ classKey, treeKey: '__bonusFeat__', talentId: feat, charLevel });
      modal.close();
      // recalcAll reconstrói tudo que depende de aptidões: Aptidões, Poderes da
      // Força (Treinamento na Força), Talentos da Força (Sensitivo à Força), etc.
      recalcAll();
      scheduleSave();
    });
  });

  modal.showModal();
}

// ---- Aptidão de nível (lista completa, não limitada à lista de classe) ----

function openLevelFeatModal(charLevel) {
  const modal = document.getElementById('talent-modal');
  const title = document.getElementById('talent-modal-title');
  const body  = document.getElementById('talent-modal-body');
  if (!modal || !body) return;

  title.textContent = `APTIDÃO DE NÍVEL — PERSONAGEM NÍVEL ${charLevel}º`;

  const featNames = (typeof ALL_FEATS !== 'undefined')
    ? Object.keys(ALL_FEATS)
        .filter(name => !ALL_FEATS[name].speciesOnly)
        // Remove aptidões não-repetíveis já adquiridas por qualquer fonte
        // (inicial de classe, espécie automática/condicional/escolha, bônus, nível).
        .filter(name => ALL_FEATS[name].multiSelect || !characterHasFeat(name))
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    : [];

  let html = `<div class="tm-tree">
    <div class="tm-tree-name">Aptidões — lista completa</div>
    <div class="tm-tree-desc">Aptidões ganhas pelo nível de personagem não são limitadas à lista de aptidões bônus de classe. Escolha qualquer aptidão cujos pré-requisitos você cumpra.</div>
    <div class="tm-talents">`;

  featNames.forEach(featName => {
    const featData    = ALL_FEATS[featName];
    const multiSelect = featData?.multiSelect || false;
    const { locked: prereqLocked, missing } = checkFeatPrereqs(featName);
    const locked = prereqLocked;

    html += `<div class="tm-talent ${locked ? 'tm-locked' : 'tm-available'} tm-feat-item" data-feat="${featName}">
      <div class="tm-talent-name">${featName}</div>`;

    if (featData?.prereqText && featData.prereqText !== '—') {
      html += `<div class="tm-prereq ${prereqLocked ? 'tm-prereq-fail' : 'tm-prereq-ok'}">Pré-req: ${featData.prereqText}</div>`;
    }
    if (prereqLocked && missing.length) {
      html += `<div class="tm-prereq tm-prereq-fail">Faltando: ${missing.join(', ')}</div>`;
    }
    if (featData?.description) {
      html += `<div class="tm-talent-desc">${featData.description}</div>`;
    }
    if (multiSelect) {
      html += `<div class="tm-multi-note">Pode ser escolhida múltiplas vezes</div>`;
    }
    html += `</div>`;
  });
  html += '</div></div>';

  body.innerHTML = html;

  body.querySelectorAll('.tm-feat-item.tm-available').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      const feat = el.dataset.feat;
      acquiredTalents.push({ classKey: null, treeKey: '__levelFeat__', talentId: feat, charLevel });
      modal.close();
      // recalcAll reconstrói tudo que depende de aptidões (ver acima).
      recalcAll();
      scheduleSave();
    });
  });

  modal.showModal();
}

// ============================================================
//  AUTO-CALCULATIONS
// ============================================================

function recalcAbilityMods() {
  const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const mods = {};

  abilities.forEach(a => {
    const score = numVal(`${a}-score`, NaN);
    const mod = isNaN(score) ? null : abilityMod(score);
    mods[a] = mod;

    // Os #*-mod foram migrados para o componente Alpine (x-text). Este write
    // é no-op (elemento inexistente); mantido como fallback se o id voltar.
    const modEl = document.getElementById(`${a}-mod`);
    if (modEl) modEl.textContent = fmtMod(mod);
  });

  // Dróides não têm CON: testes baseados em Constituição (ex.: Tolerância)
  // não recebem bônus de habilidade → mod 0 (a Fortitude usa FOR, ver recalcDefenses)
  if (isDroid()) mods.con = 0;

  // Notifica o componente Alpine de Atributos para reler os scores e
  // re-renderizar os modificadores (cobre digitação, espécie, novo, restore).
  document.dispatchEvent(new CustomEvent('scores-changed'));

  return mods;
}

// Lê o passo atual do Marcador de Condição e retorna seus efeitos (penalidade,
// deslocamento reduzido, indefeso). Ver conditionEffect() em calculations.js.
function getConditionEffect() {
  const sel = document.querySelector('input[name="condition"]:checked');
  return conditionEffect(sel ? sel.value : 'normal');
}

function recalcDefenses(mods) {
  const heroicLevel = getCharLevel() || numVal('total-level', 1);
  const classDef    = getBestDefBonus();
  const condPenalty = getConditionEffect().penalty;

  // Dróides aplicam o mod. de FOR à Fortitude (não têm CON); dróides Pequenos
  // ganham +1 de tamanho na Defesa de Reflexos.
  const droidRefBonus = isDroid() ? (DROID_SIZES[activeDroidSize]?.refBonus || 0) : 0;

  // Armadura ativa (embutida de dróide OU vestível — Cap. 11: não acumulam):
  // o bônus de armadura entra na Reflexos NO LUGAR do nível heróico; Defesa
  // Blindada usa o maior dos dois e a Aprimorada usa nível + ½ armadura se
  // maior (ambas exigem proficiência). Vestíveis dão bônus de equipamento na
  // Fortitude — perdido sem proficiência (pág. 137), junto com os demais bônus.
  const activeArmor = getActiveArmor();
  let armorLevelPart = null; // substitui `level` na Reflexos quando há armadura
  let armorNote = '';
  let armorFort = 0;
  if (activeArmor) {
    const proficient = !armorNonProficient(activeArmor);
    armorLevelPart = calcArmoredReflexLevel({
      level: heroicLevel, armorRef: activeArmor.ref,
      armoredDefense: proficient && hasTalent('armoredDefense'),
      improvedArmoredDefense: proficient && hasTalent('armoredDefenseImproved'),
    });
    armorFort = proficient ? (activeArmor.fort || 0) : 0;
    if (proficient && hasTalent('armoredDefenseImproved')) {
      armorNote = `Armadura ${activeArmor.name}: nível + ½ armadura (Defesa Blindada Aprimorada)`;
    } else if (proficient && hasTalent('armoredDefense')) {
      armorNote = `Armadura ${activeArmor.name}: maior entre nível e armadura (Defesa Blindada)`;
    } else {
      armorNote = `Armadura ${activeArmor.name}: bônus +${activeArmor.ref} no lugar do nível heróico`
        + (proficient ? '' : ' (sem proficiência: bônus de equipamento perdidos)');
    }
  }

  const defMap = [
    { name: 'fort', abilityKey: isDroid() ? 'str' : 'con', autoId: 'fort-ability', totalId: 'fort-total',
      lvId: 'fort-level-bonus', clsAutoId: 'fort-class-auto', miscId: 'fort-misc', clsBonus: classDef.fort,
      equipBonus: armorFort },
    { name: 'ref',  abilityKey: 'dex', autoId: 'ref-ability',  totalId: 'ref-total', sizeBonus: droidRefBonus,
      lvId: 'ref-level-bonus',  clsAutoId: 'ref-class-auto',  miscId: 'ref-misc',  clsBonus: classDef.ref  },
    { name: 'will', abilityKey: 'wis', autoId: 'will-ability', totalId: 'will-total',
      lvId: 'will-level-bonus', clsAutoId: 'will-class-auto', miscId: 'will-misc', clsBonus: classDef.will },
  ];

  defMap.forEach(d => {
    const abilMod = mods[d.abilityKey];

    const autoEl   = document.getElementById(d.autoId);
    const totalEl  = document.getElementById(d.totalId);
    const lvEl     = document.getElementById(d.lvId);
    const clsEl    = document.getElementById(d.clsAutoId);

    if (autoEl)  autoEl.textContent  = fmtMod(abilMod);
    if (lvEl)    lvEl.textContent    = heroicLevel;
    if (clsEl)   clsEl.textContent   = `+${d.clsBonus}`;

    if (abilMod !== null) {
      const misc  = numVal(d.miscId);
      const sizeBonus = d.sizeBonus || 0;
      // Armadura embutida (só Reflexos): substitui a parte do nível e limita o
      // mod. de DES ao Bônus Máximo de Destreza da armadura.
      const armored  = d.name === 'ref' && armorLevelPart !== null;
      const level    = armored ? armorLevelPart : heroicLevel;
      const effMod   = armored ? Math.min(abilMod, activeArmor.maxDex) : abilMod;
      const equip    = d.equipBonus || 0;
      const total = calcDefense({ level, classBonuses: [d.clsBonus], abilityMod: effMod, misc }) + sizeBonus + equip;
      if (totalEl) {
        totalEl.textContent = total - condPenalty;
        // Guarda o valor base (sem penalidade de condição) p/ o Limite de Dano.
        totalEl.dataset.base = total;
        // Realça o total e explica a discrepância com o detalhamento quando há penalidade.
        totalEl.classList.toggle('condition-penalized', condPenalty > 0);
        const notes = [];
        if (condPenalty > 0) notes.push(`Inclui −${condPenalty} da condição`);
        if (sizeBonus > 0)   notes.push(`Inclui +${sizeBonus} de tamanho (dróide Pequeno)`);
        if (armored) {
          notes.push(armorNote);
          if (effMod < abilMod) notes.push(`Mod. de DES limitado a +${activeArmor.maxDex} pela armadura`);
        }
        if (equip > 0) notes.push(`Inclui +${equip} de equipamento (armadura ${activeArmor.name})`);
        totalEl.title = notes.join(' · ');
      }
    } else {
      if (totalEl) {
        totalEl.textContent = '—';
        delete totalEl.dataset.base;
        totalEl.classList.remove('condition-penalized');
        totalEl.title = '';
      }
    }
  });
}

function recalcSkills(mods) {
  const halfLevel = Math.floor(numVal('total-level', 1) / 2);
  const condPenalty = getConditionEffect().penalty;

  // Penalidade de armadura (−2/−5/−10) nas perícias marcadas com *, a menos
  // que tenha a Proficiência da categoria — vale para a armadura embutida de
  // dróide E para a vestível (Tabela 8-7). Modo manual (tier null) não penaliza.
  const activeArmor = getActiveArmor();
  const armorPen = armorNonProficient(activeArmor) ? activeArmor.penalty : 0;
  // Conjunto de Sensores Aprimorados: +2 de equipamento em Percepção.
  const sensorBonus = (isDroid() && droidSystems.some(s => s.cat === 'acc' && s.id === 'sensores')) ? 2 : 0;

  const allSkills = [
    ...SKILLS,
    ...Array.from({ length: EXTRA_SKILLS_COUNT }, (_, i) => ({
      id: `extra${i}`, ability: getExtraSkillAbility(i), trainedOnly: false,
    })),
  ];

  allSkills.forEach(skill => {
    const halfEl  = document.getElementById(`sk-half-${skill.id}`);
    const abilEl  = document.getElementById(`sk-ability-${skill.id}`);
    const totalEl = document.getElementById(`sk-total-${skill.id}`);
    const trainedCb = document.getElementById(`sk-trained-${skill.id}`);
    const focusCb   = document.getElementById(`sk-focus-${skill.id}`);
    const miscInp   = document.getElementById(`sk-misc-${skill.id}`);

    if (!totalEl) return;

    const trained   = trainedCb ? trainedCb.checked : false;
    const focus     = focusCb ? focusCb.checked : false;
    const misc      = miscInp ? (parseInt(miscInp.value, 10) || 0) : 0;
    const abilMod   = mods[skill.ability] !== undefined ? mods[skill.ability] : null;

    if (halfEl) halfEl.textContent = halfLevel;
    if (abilEl) abilEl.textContent = fmtMod(abilMod);

    if (skill.trainedOnly && !trained) {
      totalEl.textContent = '—';
      totalEl.title = 'Requer treinamento';
      return;
    }

    if (abilMod === null) {
      totalEl.textContent = '—';
      return;
    }

    // ½ nível + mod + misc + 5 (treinado) + 5 (foco) — ver calcSkill
    // Dróides Pequenos: +5 de tamanho em Furtividade (Tabela 11-2)
    const sizeBonus = (skill.id === 'stealth' && isDroid()) ? (DROID_SIZES[activeDroidSize]?.stealthBonus || 0) : 0;
    const skillArmorPen = skill.armorPenalty ? armorPen : 0;
    const equipBonus    = skill.id === 'perception' ? sensorBonus : 0;
    const total = calcSkill({ level: numVal('total-level', 1), abilityMod: abilMod, misc, trained, focus })
      + sizeBonus + equipBonus - condPenalty - skillArmorPen;

    totalEl.textContent = total >= 0 ? '+' + total : total;
    totalEl.classList.toggle('condition-penalized', condPenalty > 0 || skillArmorPen > 0);
    const notes = [];
    if (condPenalty > 0)   notes.push(`Inclui −${condPenalty} da condição`);
    if (sizeBonus > 0)     notes.push(`Inclui +${sizeBonus} de tamanho (dróide Pequeno)`);
    if (skillArmorPen > 0) notes.push(`Inclui −${skillArmorPen} de penalidade de armadura (sem Proficiência)`);
    if (equipBonus > 0)    notes.push(`Inclui +${equipBonus} de equipamento (Sensores Aprimorados)`);
    totalEl.title = notes.join(' · ');
  });
}

function getExtraSkillAbility(index) {
  return 'str';
}

// Junta o dado de dano da arma com o bônus calculado ('2d6/2d6' vira
// '2d6+4/2d6+4'; 'Especial'/'—' ficam como estão).
function fmtWeaponDamage(dice, bonus) {
  if (!dice || !/\d+d\d+/.test(dice)) return dice || '';
  const suffix = bonus > 0 ? `+${bonus}` : bonus < 0 ? `${bonus}` : '';
  return dice.split('/').map(d => d.trim() + suffix).join('/');
}

// ATQ e DANO automáticos das linhas de arma em modo catálogo (SWSE pág. 145).
// Modo manual (select vazio) não é tocado — comportamento antigo preservado.
function recalcWeapons(mods) {
  const bab         = getCharBAB();
  const charLevel   = getCharLevel() || numVal('total-level', 1);
  const condPenalty = getConditionEffect().penalty;
  const activeArmor = getActiveArmor();
  const armorPen    = armorNonProficient(activeArmor) ? activeArmor.penalty : 0;

  for (let i = 0; i < WEAPONS_COUNT; i++) {
    const sel = document.getElementById(`wpn${i}-sel`);
    if (!sel) continue;
    const catalog = sel.value !== '';
    ['name', 'atk', 'dmg', 'crit', 'rof', 'type'].forEach(f => {
      const el = document.getElementById(`wpn${i}-${f}`);
      if (el) el.readOnly = catalog;
    });
    const atkEl = document.getElementById(`wpn${i}-atk`);
    if (!catalog) {
      if (atkEl) { atkEl.title = ''; atkEl.classList.remove('condition-penalized'); }
      continue;
    }

    const w = ALL_WEAPONS[parseInt(sel.value, 10)];
    if (!w) continue;

    const groupInfo  = WEAPON_GROUPS[w.group];
    const proficient = characterHasFeat(groupInfo.feat);
    const focus      = characterHasFeat(groupInfo.focus);
    const abilityKey = w.melee ? 'str' : 'dex';
    const abilityMod = mods[abilityKey] ?? 0;
    const twoHanded  = w.melee && w.size === 'Grande';

    const atk = calcAttackBonus({ bab, abilityMod, focus, proficient, condPenalty, armorPen });
    const dmgBonus = calcWeaponDamageBonus({ charLevel, strMod: mods.str ?? 0, melee: w.melee, twoHanded });

    // Desarmado: dróide usa o melhor anexo (Tabela 11-4); orgânico usa o dado
    // pelo tamanho (Médio 1d4, Pequeno 1d3 — Tabela 8-3).
    let dice = w.damage;
    if (w.name === 'Desarmado') {
      dice = isDroid()
        ? (droidBestUnarmedDamage(droidSystems, activeDroidSize) || '1')
        : ((activeSpeciesKey && SPECIES_DATA[activeSpeciesKey]?.size) === 'pequeno' ? '1d3' : '1d4');
    }

    setVal(`wpn${i}-name`, w.name);
    setVal(`wpn${i}-atk`,  atk);
    setVal(`wpn${i}-dmg`,  fmtWeaponDamage(dice, dmgBonus));
    setVal(`wpn${i}-crit`, '20');
    setVal(`wpn${i}-rof`,  w.rof || '—');
    setVal(`wpn${i}-type`, w.type);

    if (atkEl) {
      const parts = [`BAB ${fmtMod(bab)}`, `${abilityKey.toUpperCase()} ${fmtMod(abilityMod)}`];
      if (focus) parts.push('Foco em Arma +1');
      if (!proficient) parts.push('sem proficiência −5');
      if (condPenalty) parts.push(`condição −${condPenalty}`);
      if (armorPen) parts.push(`armadura −${armorPen}`);
      atkEl.title = parts.join(' · ')
        + (w.stun ? ` · Atordoamento: ${w.stun}` : '')
        + (twoHanded ? ' · duas mãos (2×FOR no dano)' : '');
      atkEl.classList.toggle('condition-penalized', condPenalty > 0 || armorPen > 0 || !proficient);
    }
  }
}

// Limite de Dano (SWSE, pág. 28/154) = Defesa de Fortitude + modificador de
// tamanho. Para tamanho Pequeno/Médio o modificador é 0, então o Limite de Dano
// é igual à Defesa de Fortitude. A aptidão Limite de Dano Aprimorado soma +5 (e
// acumula). O modificador de tamanho de criaturas maiores que Médio (Grande +5,
// Enorme +10, Imenso +20, Colossal +50) entra no campo Misc.
function recalcDamageThreshold() {
  const totalEl = document.getElementById('dt-total');
  const fortEl  = document.getElementById('dt-fort');
  const featEl  = document.getElementById('dt-feat');
  if (!totalEl) return;

  // Usa a Defesa de Fortitude base (sem penalidade de condição), guardada por recalcDefenses.
  const fortBase = parseInt(document.getElementById('fort-total')?.dataset.base, 10);
  const featBonus = countFeat('Limite de Dano Aprimorado') * 5;
  const misc = numVal('dt-misc');

  if (featEl) featEl.textContent = `+${featBonus}`;

  if (isNaN(fortBase)) {
    if (fortEl) fortEl.textContent = '—';
    totalEl.textContent = '—';
    return;
  }

  if (fortEl) fortEl.textContent = fortBase;
  // misc carrega o modificador de tamanho (Pequeno/Médio = 0) e outros ajustes.
  totalEl.textContent = calcDamageThreshold({ fortDefense: fortBase, improvedThreshold: countFeat('Limite de Dano Aprimorado'), misc });
}

// Renderiza o resumo de efeitos do Marcador de Condição (penalidade global em
// ataques/testes de habilidade, deslocamento à metade, indefeso). Defesas e
// perícias já recebem a penalidade em recalcDefenses/recalcSkills.
function recalcConditionEffects() {
  const box = document.getElementById('condition-effects');
  if (!box) return;

  const { penalty, halfSpeed, helpless } = getConditionEffect();

  if (penalty === 0 && !helpless) {
    box.innerHTML = '';
    box.classList.remove('active');
    return;
  }

  box.classList.add('active');

  if (helpless) {
    box.innerHTML = '<span class="cond-fx cond-fx-danger">Indefeso — inconsciente ou desabilitado</span>';
    return;
  }

  const parts = [
    `<span class="cond-fx">−${penalty} em ataques, perícias e testes de habilidade</span>`,
    `<span class="cond-fx">−${penalty} em todas as Defesas</span>`,
  ];
  if (halfSpeed) parts.push('<span class="cond-fx cond-fx-danger">Deslocamento reduzido à metade</span>');

  box.innerHTML = parts.join('');
}

// Normaliza o campo de deslocamento (a unidade "sq" agora é um rótulo fixo ao
// lado do campo) e mostra o valor reduzido à metade quando a condição −10/Indefeso
// reduz o deslocamento (SWSE, pág. 155).
function recalcSpeed() {
  const input = document.getElementById('speed');
  if (!input) return;

  // Remove qualquer "sq" digitado ou herdado da espécie — a unidade é fixa no HTML.
  const cleaned = input.value.replace(/\s*sq\b/gi, '').trim();
  if (cleaned !== input.value) input.value = cleaned;

  const eff = document.getElementById('speed-effective');
  if (!eff) return;

  const { halfSpeed } = getConditionEffect();
  const base = parseInt(cleaned, 10);
  // Armadura vestida média/pesada reduz o deslocamento pela coluna da Tabela
  // 8-7 (6→4, 4→3). Embutida de dróide não reduz (Cap. 11).
  const worn = getWornArmor();
  const armorSpeed = (worn && worn.tier && TIER_SPEED[worn.tier]) ? TIER_SPEED[worn.tier][base] : null;
  let effective = armorSpeed ?? base;
  if (halfSpeed && !isNaN(effective)) effective = Math.floor(effective / 2);
  if (!isNaN(base) && effective !== base) {
    eff.textContent = `→ ${effective} sq`;
    eff.title = [
      armorSpeed != null ? `Armadura ${worn.name} (${worn.tier})` : '',
      halfSpeed ? 'condição −10' : '',
    ].filter(Boolean).join(' · ');
    eff.classList.add('active');
  } else {
    eff.textContent = '';
    eff.title = '';
    eff.classList.remove('active');
  }
}

// Bônus de Dano = metade do nível de personagem, arredondado para baixo (pág. 28).
// Aplica-se a ataques corpo-a-corpo e à distância.
function recalcDamageBonus() {
  const el = document.getElementById('damage-bonus');
  if (!el) return;
  const charLevel = getCharLevel() || numVal('total-level', 1);
  const bonus = calcDamageBonus(charLevel);
  el.textContent = bonus >= 0 ? `+${bonus}` : `${bonus}`;
}

// Pontos da Força (SWSE, pág. 96). A cada novo nível o personagem perde os
// pontos restantes e redefine o total para: base(classe do último nível) +
// ½ nível + (Favorecido pela Força ? 3 : 0). O campo continua editável para o
// jogador marcar gastos durante o jogo; só é redefinido quando o MÁXIMO muda
// (level-up, troca da classe do último nível, pegar/largar a aptidão).
function recalcForcePoints() {
  const el = document.getElementById('force-points');
  if (!el) return;

  // Classe do último nível ganho; fallback: classe de maior nível.
  let classKey = null;
  if (hpByLevel.length) {
    classKey = hpByLevel[hpByLevel.length - 1].classKey;
  } else if (classLevels.length) {
    classKey = classLevels.reduce((a, b) => (b.level > a.level ? b : a)).classKey;
  }
  const cls = classKey ? ALL_CLASSES[classKey] : null;
  if (!cls) return; // sem classe definida → não mexe no campo

  const base      = cls.forcePointsBase ?? 5;
  const charLevel = getCharLevel() || numVal('total-level', 1);
  const favored   = countFeat('Favorecido pela Força') > 0;
  const max       = calcForcePoints({ base, charLevel, favored });

  el.title = `Máx. do nível: ${base} (base) + ${Math.floor(charLevel / 2)} (½ nível)`
    + (favored ? ' + 3 (Favorecido pela Força)' : '') + ` = ${max}`;

  if (lastForcePointsMax === null) {
    // 1ª chamada após load/nova ficha: semeia sem sobrescrever um valor já
    // restaurado; preenche só se o campo estiver vazio.
    lastForcePointsMax = max;
    if (el.value === '') el.value = max;
    return;
  }
  if (max !== lastForcePointsMax) {
    el.value = max; // level-up / troca de classe / aptidão → redefine para o máximo
    lastForcePointsMax = max;
  }
}

// ---- Barra de PV + Retomar o Fôlego (pág. 153) ----

// Ocorrências adquiridas de uma aptidão (conta repetições de multiSelect,
// ex.: Retomar o Fôlego Extra). Não vê aptidões de texto livre.
function countAcquiredFeat(name) {
  return acquiredTalents.filter(t =>
    ['__bonusFeat__', '__levelFeat__', '__speciesFeat__'].includes(t.treeKey) &&
    t.talentId === name).length;
}

function getSecondWindMax() {
  return 1 + countAcquiredFeat('Retomar o Fôlego Extra');
}

function updateHpBar() {
  const bar  = document.getElementById('hp-bar');
  const fill = document.getElementById('hp-bar-fill');
  const text = document.getElementById('hp-bar-text');
  if (!bar || !fill) return;

  const cur = numVal('hp-current', NaN);
  const max = numVal('hp-max', 0);
  const { pct, state } = calcHpBarState(cur, max);
  fill.style.width = `${pct}%`;
  bar.dataset.state = state;
  if (text) text.textContent = state === 'empty' ? '—' : `${cur} / ${max}`;

  // Retomar o Fôlego: dróides (Não-vivente) não usam; inconsciente (PV ≤ 0)
  // não pode agir; demais condições: PV ≤ metade e usos do dia disponíveis.
  const row = document.getElementById('second-wind-row');
  if (!row) return;
  row.style.display = isDroid() ? 'none' : '';
  const used    = numVal('second-wind-used', 0);
  const maxUses = getSecondWindMax();
  const btn   = document.getElementById('second-wind-btn');
  const count = document.getElementById('second-wind-count');
  if (count) count.textContent = `${used}/${maxUses} hoje`;
  if (btn) {
    btn.disabled = state === 'empty' || cur <= 0 ||
      cur > Math.floor(max / 2) || used >= maxUses;
  }
}

function useSecondWind() {
  const cur  = numVal('hp-current', 0);
  const max  = numVal('hp-max', 0);
  const heal = calcSecondWindHeal(max, getAbilityScore('con'));
  document.getElementById('hp-current').value = Math.min(max, cur + heal);
  document.getElementById('second-wind-used').value = numVal('second-wind-used', 0) + 1;
  updateHpBar();
  scheduleSave();
  showNotification(`Retomar o Fôlego: +${heal} PV`);
}

function recalcAll() {
  syncArmorRow(); // tranca/preenche a armor-row conforme o modo (cobre restore/import)
  const mods = recalcAbilityMods();
  recalcDefenses(mods);
  recalcSkills(mods);
  recalcWeapons(mods);
  recalcConditionEffects();
  recalcSpeed();
  recalcDamageBonus();
  recalcDamageThreshold();
  recalcForcePoints();
  recalcCarrying();
  updateXpStatus();
  // Aptidões condicionais de espécie dependem de atributos/BAB/perícias treinadas
  buildBonusFeatsDisplay();
  // Poderes da Força dependem do modificador de Sabedoria e da aptidão Treinamento na Força
  buildForcePowersDisplay();
  // Talentos da Força aparecem para Sensitivo à Força; Lado Negro depende do Valor do Lado Negro
  buildForceTalentsDisplay();
  // Técnicas/Segredos da Força aparecem para as classes de prestígio correspondentes
  buildForceTechDisplay();
  // Nº de caixas do Lado Negro depende do modificador de Sabedoria (24 + mod SAB)
  buildDarkSideTrack();
  updateHpBar();
  updatePendingBadge();
}

// ============================================================
//  DATA COLLECTION — gather all form values into a plain object
// ============================================================

function collectData() {
  const data = {};

  // All inputs and textareas with data-key
  document.querySelectorAll('[data-key]').forEach(el => {
    const key = el.dataset.key;
    if (el.type === 'radio') {
      if (el.checked) data[key] = el.value;
    } else if (el.type === 'checkbox') {
      data[key] = el.checked;
    } else {
      data[key] = el.value;
    }
  });

  // Class system
  data['__classLevels']     = JSON.stringify(classLevels);
  data['__hpByLevel']       = JSON.stringify(hpByLevel);
  data['__acquiredTalents'] = JSON.stringify(acquiredTalents);
  data['__acquiredForcePowers'] = JSON.stringify(acquiredForcePowers);
  data['__acquiredForceTechniques'] = JSON.stringify(acquiredForceTechniques);
  data['__acquiredForceSecrets']    = JSON.stringify(acquiredForceSecrets);
  data['__droidSystems']            = JSON.stringify(droidSystems);

  // Dark side score
  const filled = [...document.querySelectorAll('.ds-pip.filled')];
  data['dark-side-score'] = filled.length > 0 ? parseInt(filled[filled.length - 1].dataset.score, 10) : 0;

  // Portrait image (base64)
  const img = document.getElementById('portrait-img');
  if (img && img.src && img.style.display !== 'none') {
    data['portrait'] = img.src;
  }

  return data;
}

// ============================================================
//  DATA RESTORATION — apply saved object back to form
// ============================================================

function restoreData(data) {
  if (!data) return;

  Object.entries(data).forEach(([key, val]) => {
    if (key === 'dark-side-score' || key === 'portrait') return;

    const els = document.querySelectorAll(`[data-key="${key}"]`);
    els.forEach(el => {
      if (el.type === 'radio') {
        el.checked = (el.value === val);
      } else if (el.type === 'checkbox') {
        el.checked = !!val;
      } else {
        el.value = val !== null && val !== undefined ? val : '';
      }
    });
  });

  // Reconstrói a trilha do Lado Negro com o nº de caixas certo (24 + mod SAB já
  // restaurado) antes de marcar o valor salvo.
  buildDarkSideTrack();

  // Dark side score
  if (data['dark-side-score'] > 0) {
    document.querySelectorAll('.ds-pip').forEach(p => {
      p.classList.toggle('filled', parseInt(p.dataset.score) <= data['dark-side-score']);
    });
  }

  // Portrait
  if (data['portrait']) {
    const img  = document.getElementById('portrait-img');
    const hint = document.getElementById('portrait-hint');
    const clearBtn = document.getElementById('portrait-clear');
    if (img) {
      img.src = data['portrait'];
      img.style.display = 'block';
      if (hint) hint.style.display = 'none';
      if (clearBtn) clearBtn.style.display = '';
    }
  }

  // Restore class system state
  try {
    classLevels     = data['__classLevels']     ? JSON.parse(data['__classLevels'])     : [];
    hpByLevel       = data['__hpByLevel']       ? JSON.parse(data['__hpByLevel'])       : [];
    acquiredTalents = data['__acquiredTalents'] ? JSON.parse(data['__acquiredTalents']) : [];
    acquiredTalents = acquiredTalents.map(t =>
      RENAMED_FEATS[t.talentId] ? { ...t, talentId: RENAMED_FEATS[t.talentId] } : t);
    acquiredForcePowers = data['__acquiredForcePowers'] ? JSON.parse(data['__acquiredForcePowers']) : [];
    acquiredForceTechniques = data['__acquiredForceTechniques'] ? JSON.parse(data['__acquiredForceTechniques']) : [];
    acquiredForceSecrets    = data['__acquiredForceSecrets']    ? JSON.parse(data['__acquiredForceSecrets'])    : [];
    droidSystems            = data['__droidSystems']            ? JSON.parse(data['__droidSystems'])            : [];
    // Migração: armaduras eram acessórios antes da Tabela 11-6 completa.
    const OLD_ARMOR = { armaduraPlastico: 'acoPlastico', armaduraQuadranio: 'quadranio' };
    droidSystems = droidSystems.map(s =>
      (s.cat === 'acc' && OLD_ARMOR[s.id]) ? { ...s, cat: 'arm', id: OLD_ARMOR[s.id] } : s);
  } catch { classLevels = []; hpByLevel = []; acquiredTalents = []; acquiredForcePowers = []; acquiredForceTechniques = []; acquiredForceSecrets = []; droidSystems = []; }

  // Re-semeia o máximo de Pontos da Força a partir do estado restaurado sem
  // sobrescrever o valor salvo (possivelmente já gasto) no campo #force-points.
  lastForcePointsMax = null;
  recalcAll();
  buildClassSection();
  buildTalentsDisplay();
  buildBonusFeatsDisplay();
  buildForcePowersDisplay();
  buildForceTechDisplay();

  // Restore species state without re-applying adjustments (scores already include them)
  const restoredKey = document.getElementById('species')?.value || null;
  if (restoredKey && SPECIES_DATA[restoredKey]) {
    activeSpeciesKey           = restoredKey;
    activeSpeciesAutoLangCount = SPECIES_DATA[restoredKey].autoLangs.length;
    // Estado do dróide vem dos selects já restaurados; nunca reaplica deltas.
    activeDroidDegree = document.getElementById('droid-degree')?.value || null;
    activeDroidSize   = (document.getElementById('droid-size')?.value === 'pequeno') ? 'pequeno' : 'medio';
    renderSpeciesTraits(isDroid() ? droidDisplayData() : SPECIES_DATA[restoredKey]);
  } else {
    activeSpeciesKey           = null;
    activeSpeciesAutoLangCount = 0;
    activeDroidDegree          = null;
    activeDroidSize            = 'medio';
  }
  updateDroidUI();
  buildDroidSystemsPanel();
  // Fortitude (FOR), Reflexos (+1 Pequeno) e Furtividade dependem do estado
  // dróide definido acima — o recalcAll anterior rodou sem ele.
  if (isDroid()) recalcAll();
}

// ============================================================
//  LOCAL STORAGE
// ============================================================

let saveTimer = null;

function scheduleSave() {
  updatePendingBadge();
  const dot   = document.getElementById('save-dot');
  const label = document.getElementById('save-label');

  if (dot)   dot.className = 'save-dot saving';
  if (label) label.textContent = 'SALVANDO...';

  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(collectData()));
    if (dot)   { dot.className = 'save-dot saved'; }
    if (label) { label.textContent = 'SALVO'; }
    setTimeout(() => {
      if (dot) dot.className = 'save-dot';
    }, 2000);
  }, 600);
}

function saveData() {
  localStorage.setItem(LS_KEY, JSON.stringify(collectData()));
}

function loadData() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ============================================================
//  EXPORT / IMPORT
// ============================================================

function exportCharacter() {
  const data     = collectData();
  const charName = (data['char-name'] || 'personagem').replace(/[^a-z0-9_-]/gi, '_');
  const blob     = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url      = URL.createObjectURL(blob);
  const a        = document.createElement('a');
  a.href         = url;
  a.download     = `swse_${charName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importCharacter(file) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      restoreData(data);
      saveData();
      showNotification('Ficha importada com sucesso!');
    } catch {
      showNotification('Erro: arquivo inválido.', true);
    }
  };
  reader.readAsText(file);
}

// ============================================================
//  PORTRAIT
// ============================================================

function setupPortrait() {
  const btn      = document.getElementById('portrait-btn');
  const clearBtn = document.getElementById('portrait-clear');
  const input    = document.getElementById('portrait-input');
  const area     = document.getElementById('portrait-area');
  const img      = document.getElementById('portrait-img');
  const hint     = document.getElementById('portrait-hint');

  if (!btn || !input || !img) return;

  btn.addEventListener('click', () => input.click());
  area.addEventListener('click', () => input.click());

  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      img.src = e.target.result;
      img.style.display = 'block';
      if (hint) hint.style.display = 'none';
      if (clearBtn) clearBtn.style.display = '';
      scheduleSave();
    };
    reader.readAsDataURL(file);
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', e => {
      e.stopPropagation();
      img.src = '';
      img.style.display = 'none';
      if (hint) hint.style.display = '';
      clearBtn.style.display = 'none';
      input.value = '';
      scheduleSave();
    });
  }
}

// ============================================================
//  NOTIFICATION
// ============================================================

function showNotification(msg, isError = false) {
  const existing = document.getElementById('sw-notif');
  if (existing) existing.remove();

  const notif = document.createElement('div');
  notif.id = 'sw-notif';
  notif.textContent = msg;
  Object.assign(notif.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    background: isError ? '#c0392b' : '#1a1a2e',
    color: '#fff',
    fontFamily: 'var(--font-head)',
    fontSize: '11px',
    letterSpacing: '0.1em',
    padding: '10px 18px',
    border: isError ? '1px solid #e74c3c' : '1px solid rgba(255,255,255,0.3)',
    borderRadius: '4px',
    zIndex: '9999',
    transition: 'opacity 0.5s',
  });

  document.body.appendChild(notif);
  setTimeout(() => { notif.style.opacity = '0'; }, 2500);
  setTimeout(() => { notif.remove(); }, 3100);
}

// ============================================================
//  TAB NAVIGATION
// ============================================================

function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const pane = document.getElementById(`tab-${btn.dataset.tab}`);
      if (pane) pane.classList.add('active');
    });
  });
}

// ============================================================
//  NEW CHARACTER
// ============================================================

function newCharacter() {
  const name = document.getElementById('char-name');
  const charName = name && name.value ? `"${name.value}"` : 'o personagem atual';
  if (!confirm(`Deseja criar uma nova ficha em branco?\nIsso irá apagar todos os dados de ${charName}.`)) return;

  localStorage.removeItem(LS_KEY);

  // Reset species state before clearing form
  activeSpeciesKey           = null;
  activeSpeciesAutoLangCount = 0;
  activeDroidDegree          = null;
  activeDroidSize            = 'medio';
  droidSystems               = [];
  const traitPanel = document.getElementById('species-traits-panel');
  if (traitPanel) traitPanel.style.display = 'none';

  // Reset class state
  classLevels     = [];
  hpByLevel       = [];
  acquiredTalents = [];
  acquiredForcePowers = [];
  acquiredForceTechniques = [];
  acquiredForceSecrets    = [];
  pendingLevelUp  = null;
  lastForcePointsMax = null; // re-semeia os Pontos da Força na nova ficha
  const hpPanel   = document.getElementById('hp-roll-panel');
  if (hpPanel) hpPanel.style.display = 'none';

  document.querySelectorAll('[data-key]').forEach(el => {
    if (el.type === 'radio') {
      el.checked = el.value === 'normal';
    } else if (el.type === 'checkbox') {
      el.checked = false;
    } else if (el.id === 'total-level') {
      el.value = '1';
    } else {
      el.value = '';
    }
  });

  document.querySelectorAll('.ds-pip').forEach(p => p.classList.remove('filled'));

  // O loop acima zera os selects; o tamanho do dróide volta ao padrão Médio.
  const sizeSel = document.getElementById('droid-size');
  if (sizeSel) sizeSel.value = 'medio';
  updateDroidUI();
  buildDroidSystemsPanel();

  const img = document.getElementById('portrait-img');
  if (img) { img.src = ''; img.style.display = 'none'; }
  const hint = document.getElementById('portrait-hint');
  if (hint) hint.style.display = '';
  const clearBtn = document.getElementById('portrait-clear');
  if (clearBtn) clearBtn.style.display = 'none';

  buildClassSection();
  buildTalentsDisplay();
  buildBonusFeatsDisplay();
  buildForcePowersDisplay();
  buildForceTechDisplay();
  recalcAll();
  showNotification('Nova ficha criada!');
}

// ============================================================
//  EVENT BINDING
// ============================================================

function bindEvents() {
  // Species selection
  const speciesSelect = document.getElementById('species');
  if (speciesSelect) {
    speciesSelect.addEventListener('change', () => applySpecies(speciesSelect.value || null));
  }

  // Configuração do dróide (grau/tamanho) — aplica deltas como troca de espécie
  document.getElementById('droid-degree')?.addEventListener('change', e =>
    applyDroidConfig(e.target.value || null, activeDroidSize));
  document.getElementById('droid-size')?.addEventListener('change', e =>
    applyDroidConfig(activeDroidDegree, e.target.value === 'pequeno' ? 'pequeno' : 'medio'));

  // Auto-save on all input changes
  document.addEventListener('input',  e => {
    if (e.target.id === 'xp-total') updateXpStatus(); // feedback ao vivo de progressão
    if (e.target.id === 'hp-current' || e.target.id === 'hp-max') updateHpBar(); // barra ao vivo
    if (e.target.id !== 'species') scheduleSave();
  });
  document.addEventListener('change', e => { if (e.target.id !== 'species') { recalcAll(); scheduleSave(); } });

  // Talent modal close
  document.getElementById('talent-modal-close')?.addEventListener('click', () => {
    document.getElementById('talent-modal')?.close();
  });
  document.getElementById('talent-modal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });

  // Busca nos modais de escolha (talentos, aptidões, poderes, técnicas —
  // todos usam #talent-modal e renderizam itens .tm-talent em grupos .tm-tree).
  const tmSearch = document.getElementById('talent-modal-search');
  const tmModal  = document.getElementById('talent-modal');
  if (tmSearch && tmModal) {
    const normBusca = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    tmSearch.addEventListener('input', () => {
      const q = normBusca(tmSearch.value.trim());
      tmModal.querySelectorAll('.tm-talent').forEach(el => {
        el.style.display = !q || normBusca(el.textContent).includes(q) ? '' : 'none';
      });
      // Esconde árvores que ficaram sem nenhum item visível
      tmModal.querySelectorAll('.tm-tree').forEach(tree => {
        const any = [...tree.querySelectorAll('.tm-talent')].some(t => t.style.display !== 'none');
        tree.style.display = any ? '' : 'none';
      });
    });
    // Fechar (clique, ✕ ou Esc) limpa a busca — o modal sempre reabre completo
    tmModal.addEventListener('close', () => {
      tmSearch.value = '';
      tmModal.querySelectorAll('.tm-talent, .tm-tree').forEach(el => { el.style.display = ''; });
    });
  }

  // Toolbar buttons
  document.getElementById('btn-export').addEventListener('click', exportCharacter);
  document.getElementById('btn-import').addEventListener('click', () => {
    document.getElementById('file-import').click();
  });
  document.getElementById('file-import').addEventListener('change', e => {
    if (e.target.files[0]) importCharacter(e.target.files[0]);
  });
  document.getElementById('btn-new').addEventListener('click', newCharacter);

  // Badge de pendências: clique leva ao primeiro painel com escolha em aberto
  document.getElementById('pending-badge')?.addEventListener('click', () => {
    const badge = document.getElementById('pending-badge');
    const target = document.getElementById(badge?.dataset.target || '');
    if (!target) return;
    document.querySelector('.tab-btn[data-tab="main"]')?.click(); // painéis ficam na aba principal
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Retomar o Fôlego
  document.getElementById('second-wind-btn')?.addEventListener('click', useSecondWind);
  document.getElementById('second-wind-reset')?.addEventListener('click', () => {
    document.getElementById('second-wind-used').value = 0;
    updateHpBar();
    scheduleSave();
    showNotification('Novo dia: usos de Retomar o Fôlego restaurados.');
  });
}

// ============================================================
//  INIT
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  buildWeapons();
  buildSkills();
  buildDarkSideTrack();
  buildEquipmentTable();
  initEquipCatalog();
  initArmorCatalog();
  buildSimpleList('languages-container',    'lang',   LANGUAGES_COUNT,    'lang-line',    '');
  buildClassSection();
  buildTalentsDisplay();
  buildBonusFeatsDisplay();
  buildForcePowersDisplay();
  buildForceTechDisplay();

  setupTabs();
  setupPortrait();
  bindEvents();

  const saved = loadData();
  if (saved) {
    restoreData(saved);
  } else {
    recalcAll();
  }

  const dot   = document.getElementById('save-dot');
  const label = document.getElementById('save-label');
  if (dot)   dot.className = 'save-dot saved';
  if (label) label.textContent = saved ? 'SALVO' : 'NOVO';
  setTimeout(() => { if (dot) dot.className = 'save-dot'; }, 2000);
});
