/* ============================================================
   Synapse · Помощник мини-игры «Снеговик»
   Логика 5×5, 4 золотых кейса, DFS-перебор раскладок.
   ============================================================ */
(function () {
  'use strict';

  var SIZE = 5;
  var CELLS = SIZE * SIZE;
  var GOLDS = 4;

  var STATES = [
    { gold: false, adjacent: false, tile: 'is-white tick-white', title: 'Белое · вокруг белое', hint: 'соседи без золота' },
    { gold: false, adjacent: true,  tile: 'is-white tick-gold',  title: 'Белое · рядом золото', hint: 'есть золото рядом' },
    { gold: true,  adjacent: false, tile: 'is-gold tick-white',  title: 'Золото · рядом белое', hint: 'соседей-золота нет' },
    { gold: true,  adjacent: true,  tile: 'is-gold tick-gold',   title: 'Золото · рядом золото', hint: 'есть золото рядом' }
  ];

  var marks = new Array(CELLS).fill(null);
  var chances = new Array(CELLS).fill(0);
  var best = -1;
  var layouts = 0;
  var currentCell = null;
  var contradictionShown = false;

  var grid = document.getElementById('scGrid');
  var modal = document.getElementById('scModal');
  var options = document.getElementById('scOptions');
  var markedEl = document.getElementById('scMarked');
  var combosEl = document.getElementById('scCombos');
  var bestEl = document.getElementById('scBest');
  var tipEl = document.getElementById('scTip');

  function neighborsOf(index) {
    var r = Math.floor(index / SIZE), c = index % SIZE, out = [];
    if (r > 0) out.push(index - SIZE);
    if (r < SIZE - 1) out.push(index + SIZE);
    if (c > 0) out.push(index - 1);
    if (c < SIZE - 1) out.push(index + 1);
    return out;
  }
  var NEIGHBORS = [];
  for (var i = 0; i < CELLS; i++) NEIGHBORS.push(neighborsOf(i));

  /* ---------- Перебор раскладок (DFS / backtracking) ---------- */
  function solve() {
    var fixed = [], available = [];
    for (var i = 0; i < CELLS; i++) {
      var m = marks[i];
      if (!m) available.push(i);
      else if (m.gold) fixed.push(i);
    }

    var need = GOLDS - fixed.length;
    var counts = new Array(CELLS).fill(0);
    if (need < 0 || need > available.length) return { total: 0, counts: counts };

    function isValid(layout) {
      var set = {};
      for (var k = 0; k < layout.length; k++) set[layout[k]] = true;
      for (var idx = 0; idx < CELLS; idx++) {
        var mark = marks[idx];
        if (!mark) continue;
        if ((set[idx] === true) !== mark.gold) return false;
        var adjacentGold = 0;
        var ns = NEIGHBORS[idx];
        for (var n = 0; n < ns.length; n++) if (set[ns[n]] === true) adjacentGold++;
        if (mark.adjacent ? adjacentGold < 1 : adjacentGold > 0) return false;
      }
      return true;
    }

    var total = 0;
    var picked = [];
    function dfs(start, left) {
      if (left === 0) {
        var layout = fixed.concat(picked);
        if (isValid(layout)) {
          total++;
          for (var p = 0; p < picked.length; p++) counts[picked[p]]++;
        }
        return;
      }
      for (var pos = start; pos <= available.length - left; pos++) {
        picked.push(available[pos]);
        dfs(pos + 1, left - 1);
        picked.pop();
      }
    }
    dfs(0, need);
    return { total: total, counts: counts };
  }

  /* ---------- Пересчёт и отрисовка ---------- */
  function recalc() {
    var markedCount = 0;
    for (var i = 0; i < CELLS; i++) if (marks[i]) markedCount++;
    markedEl.textContent = markedCount + ' / ' + CELLS;

    chances = new Array(CELLS).fill(0);
    best = -1;
    layouts = 0;

    if (markedCount === 0) {
      combosEl.textContent = '—';
      bestEl.textContent = '—';
      tipEl.textContent = 'Нажми на ячейку, чтобы отметить её состояние';
      tipEl.classList.remove('is-error');
      contradictionShown = false;
      render();
      return;
    }

    var result = solve();
    layouts = result.total;

    if (layouts === 0) {
      combosEl.textContent = '0';
      bestEl.textContent = '—';
      tipEl.textContent = 'Противоречие: подходящих раскладок нет. Проверь отметки.';
      tipEl.classList.add('is-error');
      if (!contradictionShown && window.SynapseUI) {
        window.SynapseUI.toast('Противоречивые отметки — раскладок не найдено', 'error');
      }
      contradictionShown = true;
      render();
      return;
    }

    contradictionShown = false;
    tipEl.classList.remove('is-error');
    tipEl.textContent = 'Золотая рамка — клетки с максимальным шансом';
    combosEl.textContent = String(layouts);

    var maxChance = -1;
    for (var c = 0; c < CELLS; c++) {
      if (marks[c]) continue;
      chances[c] = result.counts[c] / layouts * 100;
      if (chances[c] > maxChance) maxChance = chances[c];
    }
    if (maxChance > 0) {
      best = maxChance;
      bestEl.textContent = Math.round(maxChance) + '%';
    } else {
      bestEl.textContent = '—';
    }
    render();
  }

  function render() {
    var hasMarks = false;
    for (var i = 0; i < CELLS; i++) if (marks[i]) { hasMarks = true; break; }

    for (var idx = 0; idx < CELLS; idx++) {
      var cell = grid.children[idx];
      var mark = marks[idx];
      var cls = 'sc-snowman-cell';
      var label = 'Ячейка ' + (idx + 1);

      if (mark) {
        var state = STATES.find(function (s) { return s.gold === mark.gold && s.adjacent === mark.adjacent; });
        cls += mark.gold ? ' is-gold' : ' is-white';
        cls += mark.adjacent ? ' tick-gold' : ' tick-white';
        label += ': ' + (state ? state.title : 'отмечена');
        cell.innerHTML = '<span class="sc-snowman-cell-value"></span>';
      } else {
        cls += ' is-neutral';
        if (hasMarks) {
          if (best > 0 && Math.abs(chances[idx] - best) < 1e-9) cls += ' is-best';
          cell.innerHTML = '<span class="sc-snowman-cell-value">' + Math.round(chances[idx]) + '%</span>';
          label += ': шанс ' + Math.round(chances[idx]) + '%';
        } else {
          cell.innerHTML = '<span class="sc-snowman-cell-value"></span>';
        }
      }
      cell.className = cls;
      cell.setAttribute('aria-label', label);
    }
  }

  /* ---------- Модальное окно ---------- */
  function buildOptions() {
    options.innerHTML = STATES.map(function (state, index) {
      return '<button class="sc-snowman-option" type="button" data-sc-state="' + index + '">' +
          '<span class="sc-snowman-mini ' + state.tile + '"></span>' +
          '<span><strong>' + state.title + '</strong><small>' + state.hint + '</small></span>' +
        '</button>';
    }).join('');
  }

  function openModal(index) {
    currentCell = index;
    document.getElementById('scCellNumber').textContent = '#' + (index + 1);
    Array.prototype.forEach.call(options.children, function (btn) {
      var state = STATES[Number(btn.getAttribute('data-sc-state'))];
      var mark = marks[index];
      btn.classList.toggle('is-current', !!mark && mark.gold === state.gold && mark.adjacent === state.adjacent);
    });
    modal.hidden = false;
  }

  function closeModal() {
    modal.hidden = true;
    currentCell = null;
  }

  /* ---------- События ---------- */
  grid.addEventListener('click', function (e) {
    var cell = e.target.closest('.sc-snowman-cell');
    if (!cell) return;
    openModal(Number(cell.getAttribute('data-index')));
  });

  options.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-sc-state]');
    if (!btn || currentCell === null) return;
    var state = STATES[Number(btn.getAttribute('data-sc-state'))];
    marks[currentCell] = { gold: state.gold, adjacent: state.adjacent };
    closeModal();
    recalc();
  });

  document.getElementById('scClearCell').addEventListener('click', function () {
    if (currentCell === null) return;
    marks[currentCell] = null;
    closeModal();
    recalc();
  });

  modal.addEventListener('click', function (e) {
    if (e.target.closest('[data-sc-close]')) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  document.getElementById('scReset').addEventListener('click', function () {
    marks = new Array(CELLS).fill(null);
    recalc();
    if (window.SynapseUI) window.SynapseUI.toast('Карта сброшена', 'success');
  });

  /* ---------- Старт ---------- */
  grid.innerHTML = Array.from({ length: CELLS }, function (_, i) {
    return '<button class="sc-snowman-cell is-neutral" type="button" role="gridcell" data-index="' + i + '"></button>';
  }).join('');
  buildOptions();
  recalc();
})();
