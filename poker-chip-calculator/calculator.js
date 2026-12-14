'use strict';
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
    input.setAttribute('aria-label', label + ', row ' + (index + 1));
    row.insertCell().append(input);
  }
  row.insertCell();
  row.insertCell();
}
function calculate() {
  const players = document.querySelector('#players').valueAsNumber;
  let points = 0;
  let chips = 0;
  for (const row of rows.rows) {
    const [value, count] = Array.from(row.querySelectorAll('input'), input => input.valueAsNumber);
    const perPlayer = Math.floor(count / players);
    row.cells[2].textContent = perPlayer;
    row.cells[3].textContent = count % players;
    points += perPlayer * value;
    chips += perPlayer;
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
