'use strict';
const italian = document.documentElement.lang === 'it';
const japanese = document.documentElement.lang === 'ja';
const form = document.querySelector('#calculator');
const rows = document.querySelector('#rows');
const result = document.querySelector('#result');
const copy = document.createElement('button');
copy.type = 'button';
copy.textContent = japanese ? '配分表とリンクをコピー' : italian ? 'Copia la distribuzione e il link' : 'Copy stacks and calculator link';
const summary = document.createElement('textarea');
summary.readOnly = true;
summary.rows = 8;
summary.style.width = '100%';
summary.setAttribute('aria-label', copy.textContent);
const feedback = document.createElement('p');
feedback.setAttribute('role', 'status');
result.after(copy, feedback, summary);
function shareButton(anchor, read, status, label) {
  if (typeof navigator.share !== 'function') return null;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.style.margin = '6px 8px 6px 0';
  button.onclick = async () => {
    const payload = read();
    if (!payload) return;
    const lines = payload.split('\n');
    const url = lines.pop();
    status.textContent = '';
    button.disabled = true;
    try {
      await navigator.share({text: lines.join('\n'), url});
    } catch (error) {
      if (error.name !== 'AbortError' && payload === read()) {
        status.textContent = japanese ? 'コピーして共有できます。' : italian ? 'Usa il pulsante Copia.' : 'Use the copy button instead.';
      }
    } finally {
      button.disabled = false;
    }
  };
  anchor.before(button);
  return button;
}
const shareStack = shareButton(copy, () => summary.value, feedback,
  japanese ? '配分表を共有' : italian ? 'Condividi la distribuzione' : 'Share stacks');
function clearCopy() {
  if (shareStack) shareStack.style.display = 'none';
  copy.style.display = 'none';
  summary.hidden = true;
  summary.value = '';
  feedback.textContent = '';
}
copy.addEventListener('click', async () => {
  const text = summary.value;
  try {
    await navigator.clipboard.writeText(text);
    if (summary.value === text) feedback.textContent = japanese ? 'コピーしました' : italian ? 'Copiato' : 'Copied';
  } catch {
    if (summary.value !== text) return;
    feedback.textContent = japanese ? '下の配分表を選択してコピーしてください。' : italian ? 'Seleziona e copia il testo qui sotto.' : 'Select and copy the text below.';
    summary.hidden = false;
    summary.select();
  }
});
for (const [index, [value, count]] of [[1, 100], [5, 100], [25, 50], [100, 50], [500, 0]].entries()) {
  const row = rows.insertRow();
  for (const [label, minimum, initial] of [['Chip value', 1, value], ['Chips in set', 0, count]]) {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = minimum;
    input.max = 100000;
    input.step = 1;
    input.required = true;
    input.defaultValue = initial;
    input.setAttribute('aria-label', japanese ? (index + 1) + '行目の' + (minimum ? '額面' : '手持ち枚数') : italian ? (minimum ? 'Valore' : 'Quantità') + ', riga ' + (index + 1) : label + ', row ' + (index + 1));
    row.insertCell().append(input);
  }
  row.insertCell();
  row.insertCell();
}
const fields = Array.from(form.querySelectorAll('input'));
const languages = document.querySelectorAll('a[lang]');
const setupHash = () => location.hash.replace(/&invite=1$/, '');
const store = document.querySelector('#chipless a[href*="id1639024196"]');
const standardURL = store && store.href;
let invited = false;
function updateSource() {
  if (location.hash !== '#chipless') invited = /^#(?:stack=\d+(?:,\d+){10}|chipless-10k-(?:50|100|200))&invite=1$/.test(location.hash);
  if (!store) return;
  const url = new URL(standardURL);
  if (invited) url.searchParams.set('ct', 'poker_invite_20261224');
  store.href = url.href;
}
updateSource();
window.addEventListener('hashchange', updateSource);
function setLanguageHash(hash) {
  if (hash && invited) hash += '&invite=1';
  languages.forEach(link => { link.hash = hash; });
}
function restoreStack() {
  const parts = setupHash().slice(7).split(',');
  const valid = location.hash.startsWith('#stack=') && parts.length === fields.length &&
    parts.every((part, index) => /^[0-9]{1,6}$/.test(part) &&
      Number(part) >= Number(fields[index].min) && Number(part) <= Number(fields[index].max));
  if (!valid) {
    form.reset();
  } else {
    fields.forEach((field, index) => { field.value = parts[index]; });
  }
  calculate();
}
function calculate() {
  const fragment = '#stack=' + fields.map(field => field.valueAsNumber).join(',');
  setLanguageHash(fragment);
  clearCopy();
  const lines = [];
  const players = document.querySelector('#players').valueAsNumber;
  let points = 0;
  let chips = 0;
  const groups = new Map();
  for (const row of rows.rows) {
    const [value, count] = Array.from(row.querySelectorAll('input'), input => input.valueAsNumber);
    if (!groups.has(value)) groups.set(value, { count: 0, rows: [] });
    const group = groups.get(value);
    group.count += count;
    group.rows.push(row);
  }
  for (const [value, group] of groups) {
    const [row, ...otherRows] = group.rows;
    const count = group.count;
    const perPlayer = Math.floor(count / players);
    if (perPlayer) lines.push(japanese ? value + '点 × ' + perPlayer + '枚' : perPlayer + ' × ' + value);
    for (const other of otherRows) {
      other.cells[2].textContent = japanese ? '上の同額面に合算' : italian ? 'Somma sopra' : 'Combined above';
      other.cells[3].textContent = '—';
    }
    row.cells[2].textContent = perPlayer;
    row.cells[3].textContent = count % players;
    points += perPlayer * value;
    chips += perPlayer;
  }
  if (chips) {
    const title = japanese ? players + '人での配分（1人分）' : italian ? 'Fiches a testa (' + players + ' giocatori)' : 'Stack per player (' + players + ' players)';
    const link = 'https://qoo98.github.io/poker-chip-calculator/' + (japanese ? 'ja/' : italian ? 'it/' : '');
    summary.value = [title, ...lines, japanese ? '合計 ' + points + '点' : italian ? 'Totale: ' + points + ' punti' : 'Total: ' + points + ' points', link + fragment + '&invite=1'].join('\n');
    if (shareStack) shareStack.style.display = '';
    copy.style.display = '';
  }
  if (italian) {
    result.textContent = chips ? 'Ogni giocatore riceve ' + chips.toLocaleString('it-IT') + ' fiches per un totale di ' + points.toLocaleString('it-IT') + ' punti.' : 'Non ci sono abbastanza fiches dello stesso valore per distribuirle a tutti.';
    return;
  }
  if (japanese) {
    result.textContent = chips
      ? '1人分は ' + chips.toLocaleString('ja-JP') + '枚、合計 ' + points.toLocaleString('ja-JP') + '点です。'
      : '全員に1枚ずつ配れる額面がありません。参加人数と手持ち枚数を確認してください。';
    return;
  }
  result.textContent = chips ? 'Each player starts with ' + chips.toLocaleString('en-US') + ' chips worth ' + points.toLocaleString('en-US') + ' points.' : 'Too few chips of each value to give every player an identical stack.';
}
form.addEventListener('input', () => {
  clearCopy();
  setLanguageHash('');
  result.textContent = '';
  for (const row of rows.rows) {
    row.cells[2].textContent = '—';
    row.cells[3].textContent = '—';
  }
});
form.addEventListener('submit', event => {
  event.preventDefault();
  calculate();
});
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#chipless')) restoreStack(); });
restoreStack();

// Point-only games without a physical chip set.
const setup = document.querySelector('#setup');
if (setup) {
  const game = document.querySelector('#game');
  const notice = document.querySelector('#notice');
  const depth = document.querySelector('#depth');
  let shareText;
  function choose(bb, legacy=false) {
    for (const button of depth.children) {
      button.setAttribute('aria-pressed', String(Number(button.value) === bb));
    }
    const big = 10000 / bb;
    const label = japanese
      ? '1人10,000点（' + bb + ' BB）。開始時のスモールブラインド ' + big/2 + '点、ビッグブラインド ' + big + '点。'
      : italian ? '10.000 punti a testa (' + bb + ' BB). Piccolo buio: ' + big/2 + ', grande buio: ' + big + '.' : '10,000 points each (' + bb + ' BB). Starting blinds: small ' + big/2 + ', big ' + big + '.';
    const old = japanese
      ? '旧リンクの設定は1人' + bb*10 + '点、ブラインド5点・10点です。以下は同じBB数でアプリ用に換算した例です。'
      : italian ? 'Link originale: ' + bb*10 + ' punti a testa, bui 5/10. Equivalente per l’app: ' : 'Original link: ' + bb*10 + ' points each, blinds 5/10. Equivalent depth for the app: ';
    game.textContent = (legacy ? old : '') + label;
    const fragment = '#chipless-10k-' + bb;
    shareText = label + '\nhttps://qoo98.github.io/poker-chip-calculator/' + (japanese ? 'ja/' : italian ? 'it/' : '') + fragment + '&invite=1';
    notice.textContent = '';
    setLanguageHash(fragment);
  }
  for (const bb of [50,100,200]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = bb;
    button.textContent = bb + ' BB';
    button.onclick = () => choose(bb);
    depth.append(button);
  }
  function openSetup() {
    const match = /^#chipless-(10k-)?(50|100|200)$/.exec(setupHash());
    if (match) choose(Number(match[2]), !match[1]);
    if (match || location.hash === '#chipless') setup.parentElement.scrollIntoView();
  }
  document.querySelector('#invite').onclick = async () => {
    const value = shareText;
    try {
      await navigator.clipboard.writeText(value);
      if (value === shareText) notice.textContent = japanese ? 'コピーしました' : italian ? 'Copiato' : 'Copied';
    } catch {
      if (value === shareText) {
        const box = document.createElement('textarea');
        box.readOnly = true;
        box.rows = 5;
        box.style.width = '100%';
        box.value = value;
        box.setAttribute('aria-label', japanese ? '設定とリンク' : italian ? 'Impostazioni e link' : 'Settings and link');
        notice.replaceChildren(box);
        box.select();
      }
    }
  };
  shareButton(document.querySelector('#invite'), () => shareText, notice,
    japanese ? '開始設定を共有' : italian ? 'Condividi i bui' : 'Share starting blinds');
  setup.hidden = false;
  if (!location.hash.startsWith('#chipless')) {
    const hash = languages[0].hash.replace(/&invite=1$/, '');
    choose(50);
    setLanguageHash(hash);
  } else choose(50);
  openSetup();
  window.addEventListener('hashchange', openSetup);
}
