// @vitest-environment happy-dom
// Integração do Dróide Personalizado: carrega o index.html real + js/script.js
// e dirige o fluxo espécie → grau → tamanho → sistemas, como um jogador faria.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

// cwd do Vitest = raiz do projeto (import.meta.url é http: no ambiente happy-dom)
const html = readFileSync('index.html', 'utf-8');

const $ = id => document.getElementById(id);
const setVal = (id, v) => { const el = $(id); el.value = String(v); };
const change = id => $(id).dispatchEvent(new Event('change', { bubbles: true }));

beforeAll(async () => {
  // remove o <script> do main.js — o teste importa js/script.js diretamente
  document.body.innerHTML = html
    .match(/<body[^>]*>([\s\S]*)<\/body>/)[1]
    .replace(/<script[\s\S]*?<\/script>/g, '');
  await import('../js/script.js');
  document.dispatchEvent(new Event('DOMContentLoaded'));
});

describe('fluxo do Dróide Personalizado na ficha', () => {
  it('escolher a espécie Dróide trava a CON e mostra grau/tamanho e sistemas', () => {
    // valores planejados antes de virar dróide
    ['str', 'dex', 'int', 'wis', 'cha'].forEach(a => setVal(`${a}-score`, 10));
    setVal('con-score', 14);

    setVal('species', 'droide');
    change('species');

    expect($('con-score').disabled).toBe(true);
    expect($('con-score').value).toBe('');
    expect($('droid-config').style.display).not.toBe('none');
    expect($('droid-systems-panel').style.display).not.toBe('none');
    expect($('fort-abil-label').textContent).toBe('FOR');
  });

  it('grau 3 aplica +2 Sab, +2 Car, −2 For', () => {
    setVal('droid-degree', '3');
    change('droid-degree');

    expect($('wis-score').value).toBe('12');
    expect($('cha-score').value).toBe('12');
    expect($('str-score').value).toBe('8');
  });

  it('tamanho Pequeno aplica +2 Des, −2 For e deslocamento 4 (esteira)', () => {
    setVal('droid-size', 'pequeno');
    change('droid-size');

    expect($('dex-score').value).toBe('12');
    expect($('str-score').value).toBe('6');
    expect($('speed').value).toBe('4');
  });

  it('adicionar sistemas atualiza orçamento e deslocamento', () => {
    // acessório de custo fixo
    const accSel = $('droid-add-sel-acc');
    accSel.value = 'bateria'; // 400 cr
    document.querySelector('.droid-add-btn[data-cat="acc"]').click();
    expect($('droid-budget').textContent).toContain('400');

    // locomoção de rodas (Pequeno, 2º sistema): 5×2×36 + 500×2 = 1360 → estoura o orçamento
    const locSel = $('droid-add-sel-loc');
    locSel.value = 'rodas';
    document.querySelector('.droid-add-btn[data-cat="loc"]').click();
    expect($('droid-budget').classList.contains('over')).toBe(true);
    expect($('speed').value).toBe('6'); // rodas Pequeno = 6 sq > esteira 4 sq

    // remover a locomoção volta ao normal (1º botão do DOM = grupo LOCOMOÇÃO)
    document.querySelector('.droid-remove-btn').click();
    expect($('droid-budget').classList.contains('over')).toBe(false);
    expect($('droid-budget').textContent).toContain('400'); // bateria continua
    expect($('speed').value).toBe('4');
  });

  it('voltar para espécie orgânica reverte ajustes e destrava a CON', () => {
    setVal('species', 'humano');
    change('species');

    expect($('con-score').disabled).toBe(false);
    expect($('str-score').value).toBe('10');
    expect($('dex-score').value).toBe('10');
    expect($('wis-score').value).toBe('10');
    expect($('cha-score').value).toBe('10');
    expect($('droid-config').style.display).toBe('none');
    expect($('droid-systems-panel').style.display).toBe('none');
    expect($('fort-abil-label').textContent).toBe('CON');
  });
});
