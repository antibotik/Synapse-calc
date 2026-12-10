/* ============================================================
   Synapse · Загадки Снеговика
   Данные задаются массивом RIDDLES ниже. Одна загадка — одна карточка.
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     СПИСОК ЗАГАДОК. Замените демо-записи своим большим списком.

     Поля:
       zone   — название зоны/локации (необязательно)
       img    — ссылка на скриншот зоны на карте (необязательно)
       hint   — подсказка, куда кинуть болт (обязательно)
       answer — точное место/координаты (необязательно, скрыто по умолчанию)
       note   — примечание (необязательно)

     Пример:
     { zone: 'Малиновка', img: 'https://...', hint: '...', answer: '...', note: '' }
     ------------------------------------------------------------ */
  var RIDDLES = [
    {
      zone: 'Пример зоны',
      img: '',
      hint: 'Демо-подсказка: кинь болт туда, где дорога уходит к лесу.',
      answer: 'Демо-ответ: рядом с поворотом',
      note: 'Демонстрационная карточка — замените её своей загадкой.'
    },
    {
      zone: '',
      img: '',
      hint: 'Демо-подсказка: ищи отметку на восточной окраине.',
      answer: '',
      note: ''
    }
  ];

  var searchEl = document.getElementById('rdSearch');
  var clearEl = document.getElementById('rdSearchClear');
  var toggleEl = document.getElementById('rdToggleAnswers');
  var countEl = document.getElementById('rdCount');
  var listEl = document.getElementById('rdList');

  var query = '';
  var answersHidden = true;
  var hasAnswers = false;

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  // Пускаем только http(s) и локальные пути — без javascript: и т.п.
  function safeImage(url) {
    var u = String(url || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^\.{0,2}\//.test(u)) return u;
    if (/^[\w\-./]+\.(png|jpe?g|gif|webp|svg)$/i.test(u)) return u;
    return '';
  }

  // Поддержка старых имён полей, если список придёт в старом формате.
  function field(item, name, oldName) {
    return item[name] != null && item[name] !== '' ? item[name] : (item[oldName] || '');
  }

  function matches(item) {
    if (!query) return true;
    return [field(item, 'hint', 'q'), field(item, 'answer', 'a'),
            field(item, 'zone', 'title'), item.note].join(' ').toLowerCase().indexOf(query) !== -1;
  }

  function cardHTML(item, index) {
    var num = String(index + 1).padStart(2, '0');
    var zone = field(item, 'zone', 'title');
    var hint = field(item, 'hint', 'q');
    var answer = field(item, 'answer', 'a');
    var img = safeImage(item.img);

    var html = '<article class="sc-riddle-card site-glass">' +
        '<header class="sc-riddle-card__head">' +
          '<span class="sc-riddle-card__num">' + num + '</span>' +
          (zone ? '<span class="sc-riddle-card__zone">' + escapeHTML(zone) + '</span>' : '') +
        '</header>';

    if (img) {
      html += '<a class="sc-riddle-card__img" href="' + escapeHTML(img) + '" target="_blank" rel="noopener noreferrer">' +
          '<img src="' + escapeHTML(img) + '" alt="Зона на карте — загадка №' + num + '" loading="lazy">' +
          '<span class="sc-riddle-card__zoom" aria-hidden="true">↗</span>' +
        '</a>';
    }

    html += '<p class="sc-riddle-card__hint">' + escapeHTML(hint) + '</p>';

    if (answer) {
      html += '<div class="sc-riddle-card__answer">' +
          '<span class="sc-riddle-card__answer-label">Ответ</span>' +
          '<span class="sc-riddle-card__answer-text">' + escapeHTML(answer) + '</span>' +
        '</div>';
    }

    if (item.note) {
      html += '<p class="sc-riddle-card__note">' + escapeHTML(item.note) + '</p>';
    }
    return html + '</article>';
  }

  function render() {
    var visible = [];
    for (var i = 0; i < RIDDLES.length; i++) {
      if (matches(RIDDLES[i])) visible.push({ item: RIDDLES[i], index: i });
    }

    countEl.textContent = 'Показано ' + visible.length + ' из ' + RIDDLES.length;

    if (!visible.length) {
      listEl.innerHTML = '<div class="sc-riddle-empty">' +
          '<div class="sc-riddle-empty__icon">🔍</div>' +
          '<strong>Ничего не найдено</strong>' +
          '<span>Попробуйте другой запрос.</span>' +
        '</div>';
    } else {
      listEl.innerHTML = visible.map(function (entry) {
        return cardHTML(entry.item, entry.index);
      }).join('');
    }

    clearEl.hidden = !query;
    toggleEl.hidden = !hasAnswers;
    listEl.classList.toggle('is-answers-hidden', answersHidden);
    toggleEl.textContent = answersHidden ? 'Показать ответы' : 'Скрыть ответы';
  }

  searchEl.addEventListener('input', function () {
    query = searchEl.value.trim().toLowerCase();
    render();
  });

  clearEl.addEventListener('click', function () {
    searchEl.value = '';
    query = '';
    searchEl.focus();
    render();
  });

  toggleEl.addEventListener('click', function () {
    answersHidden = !answersHidden;
    render();
  });

  hasAnswers = RIDDLES.some(function (r) { return !!(r.answer || r.a); });
  render();
})();
