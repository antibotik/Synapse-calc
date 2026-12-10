/* ============================================================
   Synapse · Помощник мини-игры «Снеговик»
   Логика 5×6 (5 рядов, 6 столбцов), 4 золотых кейса, DFS-перебор раскладок.
   ============================================================ */
(function () {
  'use strict';

  var ROWS = 5;
  var COLS = 6;
  var CELLS = ROWS * COLS;
  var GOLDS = 4;
  var TACTIC_MOVES = 6;

  var STATES = [
    { gold: false, adjacent: false, tile: 'is-white tick-white', title: 'Белое · вокруг белое', hint: 'соседи без золота' },
    { gold: false, adjacent: true,  tile: 'is-white tick-gold',  title: 'Белое · рядом золото', hint: 'есть золото рядом' },
    { gold: true,  adjacent: false, tile: 'is-gold tick-white',  title: 'Золото · рядом белое', hint: 'соседей-золота нет' },
    { gold: true,  adjacent: true,  tile: 'is-gold tick-gold',   title: 'Золото · рядом золото', hint: 'есть золото рядом' }
  ];

  var marks = new Array(CELLS).fill(null);
  var chances = new Array(CELLS).fill(0);
  var best = -1;
  var bestCell = -1;
  var layouts = 0;
  var currentCell = null;
  var contradictionShown = false;
  var tacticsCells = [];

  var grid = document.getElementById('scGrid');
  var modal = document.getElementById('scModal');
  var options = document.getElementById('scOptions');
  var markedEl = document.getElementById('scMarked');
  var combosEl = document.getElementById('scCombos');
  var bestEl = document.getElementById('scBest');
  var tipEl = document.getElementById('scTip');
  var tacticsEl = document.getElementById('scTactics');
  var tacticsListEl = document.getElementById('scTacticsList');

  function neighborsOf(index) {
    var r = Math.floor(index / COLS), c = index % COLS, out = [];
    if (r > 0) out.push(index - COLS);
    if (r < ROWS - 1) out.push(index + COLS);
    if (c > 0) out.push(index - 1);
    if (c < COLS - 1) out.push(index + 1);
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

  /* ---------- Выбор лучшего хода ---------- */
  function cellNo(index) { return '№' + (index + 1); }

  function plural(n, one, few, many) {
    var d10 = n % 10, d100 = n % 100;
    if (d10 === 1 && d100 !== 11) return one;
    if (d10 >= 2 && d10 <= 4 && (d100 < 10 || d100 >= 20)) return few;
    return many;
  }

  // Сколько ещё неизвестных клеток «откроет» ход: если клетка белая,
  // все её соседи-кандидаты перестают быть возможным золотом.
  function openScore(index) {
    var ns = NEIGHBORS[index], n = 0;
    for (var i = 0; i < ns.length; i++) {
      if (!marks[ns[i]] && chances[ns[i]] > 0) n++;
    }
    return n;
  }

  // Расстояние до центра поля (для разрешения равенств).
  function distanceToCenter(index) {
    var midR = (ROWS - 1) / 2, midC = (COLS - 1) / 2;
    return Math.abs(Math.floor(index / COLS) - midR) + Math.abs(index % COLS - midC);
  }

  // Среди клеток с максимальным шансом выбираем ту, что открывает
  // больше всего; при равенстве — ближе к центру.
  function pickBestMove() {
    var pool = [], c;
    for (c = 0; c < CELLS; c++) {
      if (!marks[c] && chances[c] >= best - 1e-9) pool.push(c);
    }
    pool.sort(function (a, b) {
      var oa = openScore(a), ob = openScore(b);
      if (oa !== ob) return ob - oa;
      var da = distanceToCenter(a), db = distanceToCenter(b);
      if (da !== db) return da - db;
      return a - b;
    });
    return pool.length ? pool[0] : -1;
  }

  // Порядок вскрытия на старте: больше соседей = больше информации,
  // при равенстве — ближе к центру.
  function openingRank() {
    var all = [];
    for (var i = 0; i < CELLS; i++) all.push(i);
    all.sort(function (a, b) {
      var na = NEIGHBORS[a].length, nb = NEIGHBORS[b].length;
      if (na !== nb) return nb - na;
      var da = distanceToCenter(a), db = distanceToCenter(b);
      if (da !== db) return da - db;
      return a - b;
    });
    return all;
  }

  function renderTactics(list) {
    tacticsCells = list ? list.slice(0, TACTIC_MOVES) : [];
    if (!tacticsEl) return;
    if (!tacticsCells.length) {
      tacticsEl.hidden = true;
      return;
    }
    tacticsEl.hidden = false;
    var pct = Math.round(GOLDS / CELLS * 100);
    tacticsListEl.innerHTML = tacticsCells.map(function (idx, pos) {
      var n = NEIGHBORS[idx].length;
      return '<span class="sc-snowman-tactic' + (pos === 0 ? ' is-first' : '') + '">' +
          '<b>' + (pos + 1) + '</b>' + cellNo(idx) +
          '<small>' + plural(n, 'сосед', 'соседа', 'соседей') + ' · ' + pct + '%</small>' +
        '</span>';
    }).join('');
  }

  /* ---------- Пересчёт и отрисовка ---------- */
  function recalc() {
    var markedCount = 0;
    for (var i = 0; i < CELLS; i++) if (marks[i]) markedCount++;
    markedEl.textContent = markedCount + ' / ' + CELLS;

    chances = new Array(CELLS).fill(0);
    best = -1;
    bestCell = -1;
    layouts = 0;

    if (markedCount === 0) {
      var opening = openingRank();
      var startChance = GOLDS / CELLS * 100;
      best = startChance;
      bestCell = opening[0];
      combosEl.textContent = '—';
      bestEl.textContent = cellNo(bestCell) + ' · ' + Math.round(startChance) + '%';
      tipEl.textContent = 'На старте все клетки равновероятны (' + Math.round(startChance) + '% золота). ' +
        'Начинай с центра: у центральных клеток больше соседей, поэтому ход даст максимум информации.';
      tipEl.classList.remove('is-error');
      contradictionShown = false;
      renderTactics(opening);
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
      renderTactics(null);
      render();
      return;
    }

    renderTactics(null);
    contradictionShown = false;
    tipEl.classList.remove('is-error');
    combosEl.textContent = String(layouts);

    var maxChance = -1;
    for (var c = 0; c < CELLS; c++) {
      if (marks[c]) continue;
      chances[c] = result.counts[c] / layouts * 100;
      if (chances[c] > maxChance) maxChance = chances[c];
    }

    var openCells = CELLS - markedCount;
    if (maxChance > 0) {
      best = maxChance;
      bestCell = pickBestMove();
      var opens = bestCell >= 0 ? openScore(bestCell) : 0;
      var chancePct = Math.round(maxChance);
      bestEl.textContent = cellNo(bestCell) + ' · ' + chancePct + '%';
      if (chancePct >= 100) {
        tipEl.textContent = 'Лучший ход — клетка ' + cellNo(bestCell) + ': по всем раскладкам это золото. Открывайте её.';
      } else {
        tipEl.textContent = 'Лучший ход — клетка ' + cellNo(bestCell) + ': шанс золота ' + chancePct + '%. ' +
          (opens > 0
            ? 'Если она белая, вокруг исключатся до ' + opens + ' ' + plural(opens, 'клетки', 'клеток', 'клеток') + ' — больше всего на поле.'
            : 'Соседние клетки уже отмечены.');
      }
    } else {
      bestEl.textContent = '—';
      tipEl.textContent = openCells > 0
        ? 'Все оставшиеся клетки равновероятны — открывайте любую.'
        : 'Все ячейки отмечены — карта заполнена.';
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
      var isBest = !mark && idx === bestCell;
      // остальные клетки с тем же максимальным шансом (или тактические на старте) подсвечиваем мягче
      var isTop = !mark && !isBest && (
        (hasMarks && best > 0 && chances[idx] >= best - 1e-9) ||
        (!hasMarks && tacticsCells.indexOf(idx) !== -1)
      );

      if (mark) {
        var state = STATES.find(function (s) { return s.gold === mark.gold && s.adjacent === mark.adjacent; });
        cls += mark.gold ? ' is-gold' : ' is-white';
        cls += mark.adjacent ? ' tick-gold' : ' tick-white';
        label += ': ' + (state ? state.title : 'отмечена');
        cell.innerHTML = '<span class="sc-snowman-cell-value"></span>';
      } else {
        cls += ' is-neutral';
        if (isBest) cls += ' is-best';
        else if (isTop) cls += ' is-top';
        if (hasMarks) {
          label += ': шанс ' + Math.round(chances[idx]) + '%' + (isBest ? ' — лучший ход' : '');
          cell.innerHTML = '<span class="sc-snowman-cell-value">' + Math.round(chances[idx]) + '%</span>' +
            (isBest ? '<span class="sc-snowman-best-mark" aria-hidden="true">★</span>' : '');
        } else if (bestCell >= 0) {
          label += ': шанс ' + Math.round(best) + '%' +
            (isBest ? ' — лучший стартовый ход' : (isTop ? ' — тактический ход' : ''));
          cell.innerHTML = '<span class="sc-snowman-cell-value">' + Math.round(best) + '%</span>' +
            (isBest ? '<span class="sc-snowman-best-mark" aria-hidden="true">★</span>' : '');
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
