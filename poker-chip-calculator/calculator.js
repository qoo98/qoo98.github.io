'use strict';
const japanese = document.documentElement.lang === 'ja';
const form = document.querySelector('#calculator');
const rows = document.querySelector('#rows');
const result = document.querySelector('#result');
for (const [index, [value, count]] of [[1, 100], [5, 100], [25, 50], [100, 50], [500, 0]].entries()) {
  const row = rows.insertRow();
  for (const [label, minimum, initial] of [['Chip value', 1, value], ['Chips in set', 0, count]]) {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = minimum;
    input.max = 100000;
    input.step = 1;
    input.required = true;
    input.value = initial;
    input.setAttribute('aria-label', japanese ? (index + 1) + '行目の' + (minimum ? '額面' : '手持ち枚数') : label + ', row ' + (index + 1));
    row.insertCell().append(input);
  }
  row.insertCell();
  row.insertCell();
}
function calculate() {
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
    for (const other of otherRows) {
      other.cells[2].textContent = japanese ? '上の同額面に合算' : 'Combined above';
      other.cells[3].textContent = '—';
    }
    row.cells[2].textContent = perPlayer;
    row.cells[3].textContent = count % players;
    points += perPlayer * value;
    chips += perPlayer;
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
calculate();
