/* ==========================================================================
   Резюме — Кирилл Мелюх
   main.js · темы, анимации, интерактив
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------------------------------------------------------------------
     1. Тема (тёмная / светлая)
     --------------------------------------------------------------------- */
  var themeToggle = $('#themeToggle');
  var themeMeta = $('meta[name="theme-color"]');

  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? '#1e1e1e' : '#fafafa');
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
      themeToggle.setAttribute('title', theme === 'dark' ? 'Светлая тема' : 'Тёмная тема');
    }
    if (persist) {
      try { localStorage.setItem('resume-theme', theme); } catch (e) {}
    }
  }

  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
    });
  }

  /* ---------------------------------------------------------------------
     2. Появление блоков при прокрутке
     --------------------------------------------------------------------- */
  var revealItems = $$('[data-reveal]');

  function revealAll() {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    revealAll();
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealItems.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------------------------------------------------------------------
     3. Печатающийся текст в hero
     --------------------------------------------------------------------- */
  var typedEl = $('#typed');
  var phrases = [
    'Разрабатываю на Python',
    'Делаю API на FastAPI',
    'Работаю с базами данных и SQL',
    'Обрабатываю большие объёмы информации',
    'Контролирую версии кода в Git'
  ];

  if (typedEl) {
    if (reduceMotion.matches) {
      typedEl.textContent = phrases[0];
    } else {
      var pIndex = 0;
      var cIndex = 0;
      var deleting = false;
      var timer = null;

      typedEl.textContent = '';

      var typeStep = function () {
        var current = phrases[pIndex];
        if (!deleting) {
          cIndex += 1;
          typedEl.textContent = current.slice(0, cIndex);
          if (cIndex === current.length) {
            deleting = true;
            timer = window.setTimeout(typeStep, 2100);
            return;
          }
          timer = window.setTimeout(typeStep, 52 + Math.random() * 38);
        } else {
          cIndex -= 1;
          typedEl.textContent = current.slice(0, cIndex);
          if (cIndex === 0) {
            deleting = false;
            pIndex = (pIndex + 1) % phrases.length;
            timer = window.setTimeout(typeStep, 380);
            return;
          }
          timer = window.setTimeout(typeStep, 24);
        }
      };

      timer = window.setTimeout(typeStep, 1100);

      doc.addEventListener('visibilitychange', function () {
        if (doc.hidden && timer) {
          window.clearTimeout(timer);
          timer = null;
        } else if (!doc.hidden && !timer) {
          timer = window.setTimeout(typeStep, 500);
        }
      });
    }
  }

  /* ---------------------------------------------------------------------
     4. Прогресс прокрутки и кнопка «наверх»
     --------------------------------------------------------------------- */
  var progressBar = $('#progressBar');
  var toTop = $('#toTop');

  var ticking = false;

  function updateOnScroll() {
    ticking = false;
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    var docHeight = doc.documentElement.scrollHeight - window.innerHeight;

    if (toTop) toTop.classList.toggle('is-visible', y > 650);

    if (progressBar) {
      var ratio = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  updateOnScroll();

  /* ---------------------------------------------------------------------
     5. Копирование контактов + всплывающее уведомление
     --------------------------------------------------------------------- */
  var toast = $('#toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  function fallbackCopy(text) {
    var area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    doc.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(area);
    return ok;
  }

  $$('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var text = button.getAttribute('data-copy') || '';
      var done = function (ok) {
        if (!ok) {
          showToast('Не удалось скопировать — выделите вручную');
          return;
        }
        button.classList.add('is-copied');
        showToast('Скопировано: ' + text);
        window.setTimeout(function () { button.classList.remove('is-copied'); }, 1900);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    });
  });

  /* ---------------------------------------------------------------------
     6. «Прожектор», следующий за курсором на карточках
     --------------------------------------------------------------------- */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (finePointer.matches && !reduceMotion.matches) {
    $$('[data-spot]').forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
        card.style.setProperty('--my', ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
      });
    });
  }

  /* ---------------------------------------------------------------------
     7. Печать: перед печатью показать все скрытые анимацией блоки
     --------------------------------------------------------------------- */
  window.addEventListener('beforeprint', revealAll);
})();
