/* ==========================================================================
   Matemáticas UNAL · interacciones de la web
   - Tema claro/oscuro, navegación móvil y animaciones de aparición.
   - Renderiza el plan, la ruta, los materiales y la bibliografía de cada curso.
   - Guarda el avance de los temas en localStorage (solo en este navegador).
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.COURSE_DATA || null;
  var STATUSES = ['Pendiente', 'En proceso', 'Dominado'];
  var PROGRESS_PREFIX = 'unal-progress-v1:';
  var THEME_KEY = 'unal-theme';

  /* ---------- Utilidades ---------- */
  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function readStorage(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* El navegador puede bloquear localStorage (modo privado, file://, etc.). */
    }
  }

  function validStatus(value) {
    return STATUSES.indexOf(value) !== -1 ? value : 'Pendiente';
  }

  function svg(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  var ICONS = {
    external: svg('<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
    download: svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>'),
    arrow: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
    play: svg('<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4Z"/>'),
    file: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/>'),
    book: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>'),
    target: svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
    compass: svg('<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z"/>'),
    clipboard: svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h6"/>'),
    search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
    info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
    menu: svg('<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>'),
    close: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    video: svg('<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>')
  };

  /* ---------- Tema, cabecera y navegación ---------- */
  function initChrome() {
    var root = document.documentElement;
    var themeToggle = $('#theme-toggle');

    function syncThemeLabel() {
      if (!themeToggle) return;
      var dark = root.getAttribute('data-theme') === 'dark';
      var label = dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }

    syncThemeLabel();

    if (themeToggle) {
      themeToggle.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try {
          window.localStorage.setItem(THEME_KEY, next);
        } catch (error) { /* sin almacenamiento */ }
        syncThemeLabel();
      });
    }

    var navToggle = $('#nav-toggle');
    var nav = $('#main-nav');

    function closeNav() {
      document.body.classList.remove('nav-open');
      if (navToggle) {
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Abrir menú');
      }
      var menuIcon = navToggle ? $('.icon-menu', navToggle) : null;
      var closeIcon = navToggle ? $('.icon-close', navToggle) : null;
      if (menuIcon) menuIcon.style.display = '';
      if (closeIcon) closeIcon.style.display = 'none';
    }

    function openNav() {
      document.body.classList.add('nav-open');
      if (navToggle) {
        navToggle.setAttribute('aria-expanded', 'true');
        navToggle.setAttribute('aria-label', 'Cerrar menú');
      }
      var menuIcon = navToggle ? $('.icon-menu', navToggle) : null;
      var closeIcon = navToggle ? $('.icon-close', navToggle) : null;
      if (menuIcon) menuIcon.style.display = 'none';
      if (closeIcon) closeIcon.style.display = '';
    }

    if (navToggle && nav) {
      closeNav();
      navToggle.addEventListener('click', function () {
        if (document.body.classList.contains('nav-open')) closeNav();
        else openNav();
      });

      $$('a', nav).forEach(function (link) {
        link.addEventListener('click', closeNav);
      });

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && document.body.classList.contains('nav-open')) closeNav();
      });

      window.addEventListener('resize', function () {
        if (window.innerWidth > 920) closeNav();
      });
    }

    var header = $('#site-header');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-scrolled', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    $$('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ---------- Animación de aparición ---------- */
  var revealObserver = null;

  function initReveal() {
    var elements = $$('.reveal:not([data-reveal-ready])');
    if (!elements.length) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      elements.forEach(function (el) {
        el.setAttribute('data-reveal-ready', '1');
        el.classList.add('is-visible');
      });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
    }

    elements.forEach(function (el) {
      el.setAttribute('data-reveal-ready', '1');
      revealObserver.observe(el);
    });
  }

  /* ---------- Pestañas de curso (vistas) ---------- */
  function initCourseTabs() {
    var tabLinks = $$('.tab-link');
    if (!tabLinks.length) return;

    var pages = tabLinks.map(function (link) {
      return document.querySelector(link.getAttribute('href'));
    }).filter(Boolean);

    if (!pages.length) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function showPage(page, options) {
      if (!page) return;
      options = options || {};

      pages.forEach(function (other) {
        var isCurrent = other === page;
        other.hidden = !isCurrent;
        other.classList.toggle('is-current', isCurrent);
      });

      tabLinks.forEach(function (link) {
        var isCurrent = link.getAttribute('href') === '#' + page.id;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });

      // Las secciones ocultas no pasan por el IntersectionObserver:
      // al mostrarlas, revelamos su contenido directamente.
      page.querySelectorAll('.reveal').forEach(function (el) {
        el.setAttribute('data-reveal-ready', '1');
        el.classList.add('is-visible');
      });

      if (options.push) {
        var hash = '#' + page.id;
        if (window.location.hash !== hash) {
          try {
            window.history.pushState({ page: page.id }, '', hash);
          } catch (error) {
            window.location.hash = hash;
          }
        }
      }

      if (options.scroll) {
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            var header = $('#site-header');
            var tabs = $('#course-tabs');
            var offset = (header ? header.offsetHeight : 0) + (tabs ? tabs.offsetHeight : 0);
            var pageTop = 0;
            var node = page;
            while (node) {
              pageTop += node.offsetTop;
              node = node.offsetParent;
            }
            window.scrollTo({
              top: Math.max(0, pageTop - offset),
              behavior: reduceMotion ? 'auto' : 'smooth'
            });
          });
        });
      }
    }

    function pageFromHash() {
      var hash = window.location.hash;
      if (!hash) return null;
      return pages.filter(function (page) {
        return '#' + page.id === hash;
      })[0] || null;
    }

    tabLinks.forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (typeof event.button === 'number' && event.button !== 0) return;

        var page = document.querySelector(link.getAttribute('href'));
        if (!page) return;

        event.preventDefault();
        showPage(page, { push: true, scroll: true });
      });
    });

    window.addEventListener('popstate', function () {
      showPage(pageFromHash() || pages[0], { scroll: true });
    });

    var initial = pageFromHash();
    showPage(initial || pages[0], initial ? { scroll: true } : {});
  }

  /* ---------- Página de curso ---------- */
  function badgeClass(cross) {
    var value = normalize(cross || '');
    if (value.indexOf('nuevo') !== -1) return 'badge-new';
    if (value.indexOf('adelanto') !== -1) return 'badge-adelanto';
    if (value.indexOf('reubicado') !== -1 || value.indexOf('ajustar') !== -1) return 'badge-reubicado';
    if (value.indexOf('opcional') !== -1 || value.indexOf('ampliacion') !== -1) return 'badge-opcional';
    if (value.indexOf('solapamiento') !== -1) return 'badge-opcional';
    if (value.indexOf('complementado') !== -1) return 'badge-info';
    return 'badge-neutral';
  }

  function bibTagClass(tag) {
    var value = normalize(tag || '');
    if (value.indexOf('texto') !== -1 || value.indexOf('ruta') !== -1) return 'badge-accent';
    if (value.indexOf('programa') !== -1) return 'badge-info';
    if (value.indexOf('indice') !== -1) return 'badge-neutral';
    return 'badge-muted';
  }

  function initCourse(course, data) {
    var unitsEl = $('#plan-units');
    var officialEl = $('#official-block');
    var programEl = $('#program-block');
    var routeEl = $('#route-list');
    var materialsEl = $('#materials-grid');
    var bibliographyEl = $('#bibliography-list');

    var totalTopics = course.units.reduce(function (total, unit) {
      return total + unit.topics.length;
    }, 0);

    /* Estado del avance */
    var storageKey = PROGRESS_PREFIX + course.id;
    var saved = readStorage(storageKey, {});
    if (!saved || typeof saved !== 'object') saved = {};

    var state = Object.create(null);
    course.units.forEach(function (unit) {
      unit.topics.forEach(function (topic) {
        state[topic.num] = validStatus(saved[topic.num]);
      });
    });

    function saveState() {
      var payload = {};
      Object.keys(state).forEach(function (key) {
        if (state[key] !== 'Pendiente') payload[key] = state[key];
      });
      writeStorage(storageKey, payload);
    }

    /* Tarjeta del índice oficial FCEN */
    function renderOfficial() {
      if (!officialEl || !course.official) return;
      var official = course.official;
      var officialTopics = 0;
      official.units.forEach(function (unit) { officialTopics += unit.topics.length; });

      var unitsHtml = official.units.map(function (unit) {
        var topicsHtml = unit.topics.map(function (topic) {
          return '<li><span class="official-topic-num">' + escapeHtml(topic.num) + '</span><span>' + escapeHtml(topic.text) + '</span></li>';
        }).join('');
        return '<div class="official-unit"><h4><span class="official-unit-num">' + escapeHtml(unit.num) + '</span>' + escapeHtml(unit.title) + '</h4><ul>' + topicsHtml + '</ul></div>';
      }).join('');

      var actions = '<a class="btn btn-primary btn-sm" href="' + escapeHtml(official.url) + '" target="_blank" rel="noopener">Ver página oficial ' + ICONS.external + '</a>';
      if (course.site && course.site.url) {
        actions += '<a class="btn btn-ghost btn-sm" href="' + escapeHtml(course.site.url) + '" target="_blank" rel="noopener">Sitio del curso ' + ICONS.external + '</a>';
      }
      if (official.videos) {
        actions += '<a class="btn btn-ghost btn-sm" href="' + escapeHtml(official.videos.url) + '" target="_blank" rel="noopener">' + ICONS.play + ' ' + escapeHtml(official.videos.label) + '</a>';
      }
      actions += '<span class="official-updated">Actualizado: ' + escapeHtml(official.updated) + '</span>';

      officialEl.innerHTML =
        '<article class="official-card reveal">' +
          '<div class="official-card-head">' +
            '<div class="official-copy">' +
              '<p class="eyebrow">Índice oficial · Facultad de Ciencias</p>' +
              '<h3>' + escapeHtml(official.name) + ' <span class="badge badge-outline">' + escapeHtml(official.program) + '</span></h3>' +
              '<p class="official-desc">' + escapeHtml(official.description) + '</p>' +
            '</div>' +
            '<div class="official-actions">' + actions + '</div>' +
          '</div>' +
          '<details class="official-details">' +
            '<summary><span>Ver temario oficial de la FCEN</span><small>' + official.units.length + ' unidades · ' + officialTopics + ' temas</small></summary>' +
            '<div class="official-units">' + unitsHtml + '</div>' +
          '</details>' +
        '</article>';
    }

    /* Tarjeta con objetivo, metodología y evaluación */
    function renderProgram() {
      if (!programEl || !course.program) return;
      var program = course.program;
      var evaluationHtml = program.evaluation.map(function (item) {
        return '<li>' + escapeHtml(item) + '</li>';
      }).join('');

      var meta = '';
      if (program.coordinator) {
        meta = '<div class="program-meta"><span>Coordinación</span><a href="mailto:' + escapeHtml(program.email) + '">' + escapeHtml(program.coordinator) + '</a></div>';
      } else if (course.id === 'fundamentos') {
        meta = '<div class="program-meta"><span>Ruta 2027-1</span> 22 semanas · S1–S4 arranque · S5–S22 semestre · exámenes en S10, S17 y S22</div>';
      }

      programEl.innerHTML =
        '<section class="program-card reveal" aria-label="Datos del plan de estudios">' +
          '<div class="program-grid">' +
            '<div class="program-item"><span class="program-icon">' + ICONS.target + '</span><h3>Objetivo</h3><p>' + escapeHtml(program.objective) + '</p></div>' +
            '<div class="program-item"><span class="program-icon">' + ICONS.compass + '</span><h3>Metodología</h3><p>' + escapeHtml(program.methodology) + '</p></div>' +
            '<div class="program-item"><span class="program-icon">' + ICONS.clipboard + '</span><h3>Evaluación</h3><ul class="eval-list">' + evaluationHtml + '</ul></div>' +
          '</div>' +
          meta +
        '</section>';
    }

    /* Temas y unidades */
    function topicHtml(topic, unit) {
      var status = state[topic.num];
      var badges = '<span class="badge badge-week">' + escapeHtml(topic.when) + '</span>';
      if (topic.tag === 'repaso') badges += '<span class="badge badge-repaso">Repaso</span>';
      if (topic.optional) badges += '<span class="badge badge-opcional">Opcional / ampliación</span>';
      if (topic.cross) badges += '<span class="badge ' + badgeClass(topic.cross) + '">' + escapeHtml(topic.cross) + '</span>';

      var details = [];
      if (topic.source) details.push('<div><dt>Fuente / texto base</dt><dd>' + escapeHtml(topic.source) + '</dd></div>');
      if (topic.week) details.push('<div><dt>Semana OKR 2027-1</dt><dd>' + escapeHtml(topic.week) + '</dd></div>');
      if (topic.indexRef) details.push('<div><dt>Referencia en el índice</dt><dd>' + escapeHtml(topic.indexRef) + '</dd></div>');
      if (topic.cross) details.push('<div><dt>Cruce con el plan</dt><dd>' + escapeHtml(topic.cross) + '</dd></div>');
      if (topic.note) details.push('<div><dt>Nota / ajuste</dt><dd>' + escapeHtml(topic.note) + '</dd></div>');

      var searchText = normalize([
        topic.num, topic.title, topic.when, topic.week, topic.source, topic.indexRef, topic.cross, topic.note
      ].join(' '));

      var options = STATUSES.map(function (option) {
        return '<option value="' + option + '"' + (option === status ? ' selected' : '') + '>' + option + '</option>';
      }).join('');

      return '<article class="topic" data-topic="' + escapeHtml(topic.num) + '" data-status="' + escapeHtml(status) + '" data-optional="' + (topic.optional ? 'true' : 'false') + '" data-search="' + escapeHtml(searchText) + '">' +
        '<div class="topic-main">' +
          '<span class="topic-num">' + escapeHtml(topic.num) + '</span>' +
          '<div class="topic-content">' +
            '<h4 class="topic-title">' + escapeHtml(topic.title) + '</h4>' +
            '<div class="topic-badges">' + badges + '</div>' +
          '</div>' +
          '<div class="status-control">' +
            '<select class="status-select" data-topic-select="' + escapeHtml(topic.num) + '" aria-label="Estado del tema ' + escapeHtml(topic.num) + '">' + options + '</select>' +
          '</div>' +
        '</div>' +
        (details.length ? '<details class="topic-details"><summary>Ver referencia y nota</summary><dl class="topic-dl">' + details.join('') + '</dl></details>' : '') +
      '</article>';
    }

    function unitHtml(unit) {
      var done = unit.topics.filter(function (topic) { return state[topic.num] === 'Dominado'; }).length;
      var pct = unit.topics.length ? Math.round(done / unit.topics.length * 100) : 0;
      var badges = '<span class="badge badge-count">' + unit.topics.length + ' temas</span>';
      if (unit.week) badges = '<span class="badge badge-week">Semana OKR: ' + escapeHtml(unit.week) + '</span>' + badges;
      if (unit.cross) badges += '<span class="badge ' + badgeClass(unit.cross) + '">' + escapeHtml(unit.cross) + '</span>';

      var note = unit.note ? '<p class="unit-note">' + escapeHtml(unit.note) + '</p>' : '';
      var source = unit.source ? '<p class="unit-source"><strong>Fuente:</strong> ' + escapeHtml(unit.source) + '</p>' : '';

      return '<section class="unit" data-unit="' + escapeHtml(unit.num) + '" aria-labelledby="unit-' + escapeHtml(unit.num) + '-title">' +
        '<header class="unit-head">' +
          '<div class="unit-head-main">' +
            '<span class="unit-num">' + escapeHtml(unit.num) + '</span>' +
            '<div>' +
              '<h3 id="unit-' + escapeHtml(unit.num) + '-title">' + escapeHtml(unit.displayTitle) + '</h3>' +
              (unit.subtitle ? '<p class="unit-subtitle">' + escapeHtml(unit.subtitle) + '</p>' : '') +
              '<div class="unit-badges">' + badges + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="unit-progress" data-unit-progress="' + escapeHtml(unit.num) + '">' +
            '<span class="unit-progress-text">' + done + '/' + unit.topics.length + ' dominados</span>' +
            '<span class="unit-progress-bar"><span style="width:' + pct + '%"></span></span>' +
          '</div>' +
        '</header>' +
        note +
        source +
        '<div class="topic-list">' + unit.topics.map(function (topic) { return topicHtml(topic, unit); }).join('') + '</div>' +
      '</section>';
    }

    function renderPlan() {
      if (!unitsEl) return;
      unitsEl.innerHTML = course.units.map(unitHtml).join('');
      updateProgress();
    }

    function updateProgress() {
      var done = 0;
      var inProgress = 0;

      course.units.forEach(function (unit) {
        var unitDone = 0;
        unit.topics.forEach(function (topic) {
          var value = state[topic.num];
          if (value === 'Dominado') { done += 1; unitDone += 1; }
          else if (value === 'En proceso') { inProgress += 1; }
        });

        if (unitsEl) {
          var unitEl = unitsEl.querySelector('.unit[data-unit="' + unit.num + '"]');
          if (unitEl) {
            var textEl = unitEl.querySelector('.unit-progress-text');
            var barEl = unitEl.querySelector('.unit-progress-bar > span');
            var unitPct = unit.topics.length ? Math.round(unitDone / unit.topics.length * 100) : 0;
            if (textEl) textEl.textContent = unitDone + '/' + unit.topics.length + ' dominados';
            if (barEl) barEl.style.width = unitPct + '%';
          }
        }
      });

      var pending = totalTopics - done - inProgress;
      var pct = totalTopics ? Math.round(done / totalTopics * 100) : 0;

      var countEl = $('#progress-count');
      if (countEl) countEl.textContent = String(done);
      var totalEl = $('#progress-total');
      if (totalEl) totalEl.textContent = String(totalTopics);

      var progressBar = $('#progress-bar');
      if (progressBar) {
        progressBar.setAttribute('aria-valuenow', String(pct));
        var fill = progressBar.querySelector('span');
        if (fill) fill.style.width = pct + '%';
      }

      $$('[data-progress="done"]').forEach(function (el) { el.textContent = String(done); });
      $$('[data-progress="progress"]').forEach(function (el) { el.textContent = String(inProgress); });
      $$('[data-progress="pending"]').forEach(function (el) { el.textContent = String(pending); });

      var summary = $('#progress-summary');
      if (summary) summary.textContent = done + ' de ' + totalTopics + ' temas dominados (' + pct + '%)';
    }

    /* Filtros del plan */
    var activeStatus = 'all';
    var searchTerm = '';
    var searchInput = $('#topic-search');
    var searchTimer = null;

    function applyFilters() {
      if (!unitsEl) return;
      var terms = searchTerm ? normalize(searchTerm).split(/\s+/).filter(Boolean) : [];
      var visible = 0;

      course.units.forEach(function (unit) {
        var unitEl = unitsEl.querySelector('.unit[data-unit="' + unit.num + '"]');
        if (!unitEl) return;
        var unitVisible = 0;

        unit.topics.forEach(function (topic) {
          var topicEl = unitEl.querySelector('.topic[data-topic="' + topic.num + '"]');
          if (!topicEl) return;
          var statusOk = activeStatus === 'all' || state[topic.num] === activeStatus;
          var haystack = topicEl.getAttribute('data-search') || '';
          var searchOk = !terms.length || terms.every(function (term) { return haystack.indexOf(term) !== -1; });
          var show = statusOk && searchOk;
          topicEl.hidden = !show;
          if (show) { unitVisible += 1; visible += 1; }
        });

        unitEl.hidden = unitVisible === 0;
      });

      var countEl = $('#filter-count');
      if (countEl) countEl.textContent = 'Mostrando ' + visible + ' de ' + totalTopics + ' temas';
      var emptyEl = $('#plan-empty');
      if (emptyEl) emptyEl.hidden = visible !== 0;
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(function () {
          searchTerm = searchInput.value.trim();
          applyFilters();
        }, 110);
      });

      searchInput.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          searchInput.value = '';
          searchTerm = '';
          applyFilters();
        }
      });

      document.addEventListener('keydown', function (event) {
        if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
        var target = event.target;
        var tag = target && target.tagName ? target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;
        event.preventDefault();
        searchInput.focus();
      });
    }

    $$('[data-status-filter]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.classList.contains('is-active') ? 'true' : 'false');
      button.addEventListener('click', function () {
        activeStatus = button.getAttribute('data-status-filter') || 'all';
        $$('[data-status-filter]').forEach(function (other) {
          var active = other === button;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        applyFilters();
      });
    });

    if (unitsEl) {
      unitsEl.addEventListener('change', function (event) {
        var select = event.target.closest ? event.target.closest('.status-select') : null;
        if (!select) return;
        var num = select.getAttribute('data-topic-select');
        if (!num || !(num in state)) return;
        state[num] = validStatus(select.value);
        saveState();

        var topicEl = select.closest('.topic');
        if (topicEl) topicEl.setAttribute('data-status', state[num]);

        updateProgress();
        applyFilters();
      });
    }

    var resetButton = $('#reset-progress');
    if (resetButton) {
      resetButton.addEventListener('click', function () {
        var confirmed = window.confirm('¿Restablecer el progreso de este curso? Todos los temas volverán a "Pendiente".');
        if (!confirmed) return;
        Object.keys(state).forEach(function (key) { state[key] = 'Pendiente'; });
        saveState();
        renderPlan();
        applyFilters();
      });
    }

    var printButton = $('#print-plan');
    if (printButton) {
      printButton.addEventListener('click', function () { window.print(); });
    }

    /* Ruta semanal */
    var courseRoute = data.route.filter(function (row) {
      return course.id === 'calculo' ? Boolean(row.calcTopics) : Boolean(row.fundTopics);
    });
    var routeFilter = 'all';

    function routeItemHtml(row) {
      var isCalculo = course.id === 'calculo';
      var mainTopics = isCalculo ? row.calcTopics : row.fundTopics;
      var mainRef = isCalculo ? row.calcRef : row.fundRef;
      var otherTopics = isCalculo ? row.fundTopics : row.calcTopics;
      var otherRef = isCalculo ? row.fundRef : row.calcRef;
      var otherName = isCalculo ? 'Fundamentos' : 'Cálculo';

      var head = '<span class="route-stage">' + escapeHtml(row.stage) + '</span>';
      if (row.milestone) head += '<span class="badge badge-milestone">' + escapeHtml(row.milestone) + '</span>';
      if (row.exam) head += '<span class="badge badge-exam">Examen</span>';

      var parallel = otherTopics
        ? '<p class="route-parallel"><strong>En paralelo · ' + otherName + ':</strong> ' + escapeHtml(otherTopics) + ' <span class="route-parallel-ref">· ' + escapeHtml(otherRef) + '</span></p>'
        : '';
      var note = row.note ? '<p class="route-note">' + escapeHtml(row.note) + '</p>' : '';

      return '<li class="route-item" data-stage="' + escapeHtml(row.stageKey) + '" data-exam="' + (row.exam ? 'true' : 'false') + '">' +
        '<div class="route-week">' +
          '<span class="route-week-badge">' + escapeHtml(row.week) + '</span>' +
          '<span class="route-dates">' + escapeHtml(row.dates) + '</span>' +
        '</div>' +
        '<div class="route-card">' +
          '<div class="route-card-head">' + head + '</div>' +
          '<h3>' + escapeHtml(mainTopics) + '</h3>' +
          '<p class="route-ref">' + escapeHtml(mainRef) + '</p>' +
          parallel +
          note +
        '</div>' +
      '</li>';
    }

    function applyRouteFilter() {
      if (!routeEl) return;
      var visible = 0;
      $$('.route-item', routeEl).forEach(function (item) {
        var stage = item.getAttribute('data-stage');
        var isExam = item.getAttribute('data-exam') === 'true';
        var show = true;
        if (routeFilter === 'arranque') show = stage === 'arranque';
        else if (routeFilter === 'semestre') show = stage === 'semestre';
        else if (routeFilter === 'examen') show = isExam;
        item.hidden = !show;
        if (show) visible += 1;
      });
      var countEl = $('#route-count');
      if (countEl) countEl.textContent = 'Mostrando ' + visible + ' de ' + courseRoute.length + ' semanas';
    }

    if (routeEl) {
      routeEl.innerHTML = courseRoute.map(routeItemHtml).join('');
      applyRouteFilter();

      $$('[data-route-filter]').forEach(function (button) {
        button.setAttribute('aria-pressed', button.classList.contains('is-active') ? 'true' : 'false');
        button.addEventListener('click', function () {
          routeFilter = button.getAttribute('data-route-filter') || 'all';
          $$('[data-route-filter]').forEach(function (other) {
            var active = other === button;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          applyRouteFilter();
        });
      });
    }

    /* Materiales */
    function materialCardHtml(material) {
      var isFile = Boolean(material.file);
      var isExternal = Boolean(material.url);
      var isAnchor = Boolean(material.href);
      var href = material.file || material.url || material.href || '#';
      var attrs = '';
      if (isFile) attrs = ' download';
      else if (isExternal) attrs = ' target="_blank" rel="noopener"';

      var icon = isFile ? ICONS.file : isExternal ? ICONS.external : ICONS.arrow;
      var label = material.buttonLabel || (isFile ? 'Descargar PDF' : 'Abrir');
      var meta = [];
      if (material.size) meta.push(material.size);
      if (material.week) meta.push('Semana ' + material.week);
      if (material.license) meta.push(material.license);

      var classes = 'material-card' + (material.featured ? ' is-featured' : '');

      return '<article class="' + classes + ' reveal">' +
        '<div class="material-top">' +
          '<span class="material-tag">' + escapeHtml(material.tag) + '</span>' +
          '<span class="material-icon">' + icon + '</span>' +
        '</div>' +
        '<h3>' + escapeHtml(material.title) + '</h3>' +
        '<p class="material-subtitle">' + escapeHtml(material.subtitle) + '</p>' +
        '<p class="material-desc">' + escapeHtml(material.description) + '</p>' +
        '<div class="material-footer">' +
          '<span class="material-meta">' + escapeHtml(meta.join(' · ')) + '</span>' +
          '<a class="btn btn-sm ' + (material.featured ? 'btn-primary' : 'btn-ghost') + '" href="' + escapeHtml(href) + '"' + attrs + '>' + escapeHtml(label) + ' ' + icon + '</a>' +
        '</div>' +
      '</article>';
    }

    if (materialsEl) {
      var regularMaterials = course.materials.filter(function (material) {
        return material.group !== 'parciales';
      });
      var parcialMaterials = course.materials.filter(function (material) {
        return material.group === 'parciales';
      });

      var materialsHtml = regularMaterials.map(materialCardHtml).join('');
      if (parcialMaterials.length) {
        materialsHtml += '<div class="materials-subhead"><h3>Parciales de años anteriores</h3><p>Exámenes reales del curso para practicar con tiempo y reconocer los temas que más se repiten. Cada archivo incluye el enunciado completo; las soluciones no están publicadas.</p></div>';
        materialsHtml += parcialMaterials.map(materialCardHtml).join('');
      }
      materialsEl.innerHTML = materialsHtml;
    }

    /* Bibliografía */
    function bibItemHtml(book, index) {
      var link = '';
      if (book.file) {
        link = '<a class="bib-link" href="' + escapeHtml(book.file) + '" download>' + escapeHtml(book.linkLabel || 'Descargar PDF') + ' ' + ICONS.download + '</a>';
      } else if (book.url) {
        link = '<a class="bib-link" href="' + escapeHtml(book.url) + '" target="_blank" rel="noopener">' + escapeHtml(book.linkLabel || 'Abrir enlace') + ' ' + ICONS.external + '</a>';
      }

      return '<article class="bib-item reveal">' +
        '<span class="bib-index">' + String(index + 1).padStart(2, '0') + '</span>' +
        '<div class="bib-body">' +
          '<div class="bib-head">' +
            '<h3>' + escapeHtml(book.title) + '</h3>' +
            '<span class="badge ' + bibTagClass(book.tag) + '">' + escapeHtml(book.tag) + '</span>' +
          '</div>' +
          '<p class="bib-author">' + escapeHtml(book.author) + '</p>' +
          '<p class="bib-detail">' + escapeHtml(book.detail) + '</p>' +
          (book.note ? '<p class="bib-note">' + escapeHtml(book.note) + '</p>' : '') +
          link +
        '</div>' +
      '</article>';
    }

    if (bibliographyEl) {
      bibliographyEl.innerHTML = course.bibliography.map(bibItemHtml).join('');
    }

    /* Arranque */
    renderOfficial();
    renderProgram();
    renderPlan();
    applyFilters();
    initReveal();
  }

  /* ---------- Portada ---------- */
  function initHome() {
    if (!DATA || !DATA.courses) return;

    var courses = Object.keys(DATA.courses).map(function (key) { return DATA.courses[key]; });
    var totals = courses.reduce(function (acc, course) {
      acc.topics += course.stats.topics;
      acc.pdfs += course.stats.pdfs;
      acc.materials += course.stats.materials;
      return acc;
    }, { topics: 0, pdfs: 0, materials: 0 });

    function setStat(name, value) {
      $$('[data-stat="' + name + '"]').forEach(function (el) { el.textContent = String(value); });
    }

    setStat('courses', courses.length);
    setStat('topics', totals.topics);
    setStat('pdfs', totals.pdfs);
    setStat('weeks', DATA.route.length);
    setStat('materials', totals.materials);

    $$('[data-course-stat]').forEach(function (el) {
      var parts = el.getAttribute('data-course-stat').split('-');
      var course = DATA.courses[parts[0]];
      var key = parts.slice(1).join('-');
      if (course && course.stats && typeof course.stats[key] !== 'undefined') {
        el.textContent = String(course.stats[key]);
      }
    });
  }

  /* ---------- Arranque global ---------- */
  function boot() {
    initChrome();
    initReveal();

    var courseId = document.body.getAttribute('data-course');
    if (courseId && DATA && DATA.courses && DATA.courses[courseId]) {
      initCourse(DATA.courses[courseId], DATA);
      initCourseTabs();
    } else {
      initHome();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
