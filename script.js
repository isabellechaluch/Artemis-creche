/* =====================================================================
   ÁRTEMIS · CRECHE · HOTEL — script.js
   JavaScript puro (sem dependências). Cada função tem um papel único.
   Princípios de motion: movimentos lentos e suaves, nada de "pulos";
   tudo é desligado quando o usuário prefere menos movimento.
   ===================================================================== */

(function () {
  'use strict';

  // Contato oficial do cliente (usado em todos os CTAs gerados por JS)
  var WHATSAPP = '5598987811784';
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Marca que o JS está ativo: só então os elementos começam ocultos para o reveal
  document.documentElement.classList.add('js');

  /* ------------------------------------------------------------------
     1. HEADER — fica sólido ao rolar e se esconde ao descer
        (reaparece ao subir), liberando espaço de leitura.
     ------------------------------------------------------------------ */
  function initHeader() {
    var header = document.querySelector('.site-header');
    var waFloat = document.querySelector('.wa-float');
    if (!header) return;
    var lastY = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 24);
      var menuOpen = document.body.classList.contains('menu-open');
      // Só esconde depois de passar do hero, e nunca com o menu aberto
      header.classList.toggle('is-hidden', !menuOpen && y > lastY && y > 600);
      if (waFloat) waFloat.classList.toggle('is-visible', y > 400);
      lastY = y;
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------
     2. MENU MOBILE — botão com aria-expanded, fecha com Esc,
        ao clicar num link e prende o foco dentro do painel.
     ------------------------------------------------------------------ */
  function initMobileNav() {
    var toggle = document.querySelector('.nav__toggle');
    var menu = document.getElementById('menu-principal');
    if (!toggle || !menu) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      menu.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      if (open) {
        var first = menu.querySelector('a');
        if (first) setTimeout(function () { first.focus(); }, 300);
      }
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setOpen(false); toggle.focus(); }
      // Prende o Tab entre o botão de fechar e os links do menu
      if (e.key === 'Tab') {
        var items = [toggle].concat(Array.prototype.slice.call(menu.querySelectorAll('a')));
        var firstEl = items[0];
        var lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      }
    });
    // Volta ao estado normal se a tela crescer com o menu aberto
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     2b. SUBMENU "SERVIÇOS" — o item não é link, só abre o submenu.
         Clique alterna aria-expanded; Esc, clique fora ou sair com o
         Tab fecham. No desktop também abre no hover (via CSS).
     ------------------------------------------------------------------ */
  function initSubmenu() {
    document.querySelectorAll('.nav__item--has-sub').forEach(function (item) {
      var toggle = item.querySelector('.nav__sub-toggle');
      function setOpen(open) { toggle.setAttribute('aria-expanded', String(open)); }
      toggle.addEventListener('click', function () {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
      });
      item.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
          e.stopPropagation(); setOpen(false); toggle.focus();
        }
      });
      item.addEventListener('focusout', function (e) {
        if (!item.contains(e.relatedTarget)) setOpen(false);
      });
      document.addEventListener('click', function (e) {
        if (!item.contains(e.target)) setOpen(false);
      });
    });
  }

  /* ------------------------------------------------------------------
     3. TÍTULOS PALAVRA A PALAVRA — divide o texto em <span>s mantendo
        o texto original acessível (aria-label no título).
     ------------------------------------------------------------------ */
  function splitWords() {
    document.querySelectorAll('[data-split]').forEach(function (el) {
      var index = 0;
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      // Percorre os nós para preservar <span class="accent"> e <br>
      function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType === 3) {
            var frag = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
              var w = document.createElement('span');
              w.className = 'word';
              w.setAttribute('aria-hidden', 'true');
              var inner = document.createElement('span');
              inner.textContent = part;
              inner.style.setProperty('--w', index++);
              w.appendChild(inner);
              frag.appendChild(w);
            });
            node.replaceChild(frag, child);
          } else if (child.nodeType === 1 && child.tagName !== 'BR') {
            walk(child);
          }
        });
      }
      walk(el);
      el.classList.add('split');
    });
  }

  /* ------------------------------------------------------------------
     4. REVEAL AO ROLAR — IntersectionObserver adiciona .is-visible
        uma única vez. Filhos com [data-stagger] ganham atraso em cascata.
     ------------------------------------------------------------------ */
  function initReveal() {
    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, i) {
        if (!child.hasAttribute('data-reveal')) child.setAttribute('data-reveal', '');
        child.style.setProperty('--i', i);
      });
    });

    var targets = document.querySelectorAll('[data-reveal], .split, .steps');
    if (prefersReduced || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     5. PARALLAX SUAVE — elementos com data-parallax="0.08" se movem
        uma fração do scroll. Interpolação (lerp) evita trancos.
     ------------------------------------------------------------------ */
  function initParallax() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    if (!items.length || prefersReduced) return;
    var state = items.map(function () { return { cur: 0 }; });

    function frame() {
      var vh = window.innerHeight;
      items.forEach(function (el, i) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return; // fora da tela: não calcula
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.08;
        var target = (rect.top + rect.height / 2 - vh / 2) * -speed;
        state[i].cur += (target - state[i].cur) * 0.08; // lerp
        el.style.setProperty('--py', state[i].cur.toFixed(2) + 'px');
      });
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------
     6. CONTADORES — números sobem até o valor final quando aparecem.
        Ex.: <span data-count="24" data-suffix="h">24h</span>
     ------------------------------------------------------------------ */
  function initCounters() {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length) return;
    function run(el) {
      var end = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var prefix = el.getAttribute('data-prefix') || '';
      var decimals = (String(end).split('.')[1] || '').length;
      var start = null;
      var dur = 1600;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = prefix + (end * eased).toFixed(decimals).replace('.', ',') + suffix;
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }
    if (prefersReduced || !('IntersectionObserver' in window)) return; // mantém o valor final do HTML
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     7. FAQ (ACORDEÃO) — botões com aria-expanded/aria-controls.
        Abre um por vez para manter a leitura calma.
     ------------------------------------------------------------------ */
  function initAccordion() {
    document.querySelectorAll('.faq').forEach(function (faq) {
      var buttons = faq.querySelectorAll('.faq__btn');
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var isOpen = btn.getAttribute('aria-expanded') === 'true';
          buttons.forEach(function (other) {
            other.setAttribute('aria-expanded', 'false');
            other.closest('.faq__item').classList.remove('is-open');
          });
          if (!isOpen) {
            btn.setAttribute('aria-expanded', 'true');
            btn.closest('.faq__item').classList.add('is-open');
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------
     8. FORMULÁRIO → WHATSAPP — valida campos obrigatórios, mostra erros
        acessíveis (aria-invalid + aria-describedby) e abre o WhatsApp
        com a mensagem já montada. Não há envio para servidor.
     ------------------------------------------------------------------ */
  function initForm() {
    var form = document.getElementById('form-reserva');
    if (!form) return;
    var status = form.querySelector('.form-status');

    function setError(field, msg) {
      var err = document.getElementById(field.id + '-erro');
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
    }

    function validate() {
      var firstInvalid = null;
      form.querySelectorAll('[required]').forEach(function (field) {
        var msg = '';
        if (!field.value.trim()) msg = 'Preencha este campo.';
        else if (field.type === 'tel' && field.value.replace(/\D/g, '').length < 10) msg = 'Informe um telefone com DDD.';
        else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) msg = 'Informe um e-mail válido.';
        setError(field, msg);
        if (msg && !firstInvalid) firstInvalid = field;
      });
      // Check-out não pode ser antes do check-in
      var ci = form.querySelector('#checkin');
      var co = form.querySelector('#checkout');
      if (ci && co && ci.value && co.value && co.value < ci.value) {
        setError(co, 'A saída deve ser depois da entrada.');
        if (!firstInvalid) firstInvalid = co;
      }
      return firstInvalid;
    }

    // Limpa o erro assim que o usuário corrige o campo
    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) setError(e.target, '');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = validate();
      if (invalid) {
        status.textContent = 'Revise os campos destacados.';
        invalid.focus();
        return;
      }
      var data = new FormData(form);
      var fmt = function (d) { return d ? d.split('-').reverse().join('/') : ''; };
      var lines = [
        'Olá, Ártemis! Gostaria de fazer uma reserva.',
        '',
        '*Tutor(a):* ' + data.get('nome'),
        '*Telefone:* ' + data.get('telefone'),
        data.get('email') ? '*E-mail:* ' + data.get('email') : '',
        '*Pet:* ' + data.get('pet') + (data.get('porte') ? ' (porte ' + data.get('porte') + ')' : ''),
        data.get('qtd') && data.get('qtd') !== '1' ? '*Quantidade de cães:* ' + data.get('qtd') : '',
        '*Serviço:* ' + data.get('servico'),
        data.get('checkin') ? '*Entrada:* ' + fmt(data.get('checkin')) : '',
        data.get('checkout') ? '*Saída:* ' + fmt(data.get('checkout')) : '',
        data.get('mensagem') ? '*Mensagem:* ' + data.get('mensagem') : ''
      ].filter(function (l, i) { return l !== '' || i === 1; });
      var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
      status.textContent = 'Tudo certo! Abrindo o WhatsApp com sua mensagem…';
      window.open(url, '_blank', 'noopener');
    });

    // Data mínima = hoje
    var today = new Date();
    var iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.querySelectorAll('input[type="date"]').forEach(function (d) { d.min = iso; });
  }

  /* ------------------------------------------------------------------
     9. LINHA DO TEMPO (Serviços) — o fio dourado se preenche conforme
        a rotina do dia passa pela tela.
     ------------------------------------------------------------------ */
  function initTimeline() {
    var tl = document.querySelector('.timeline');
    if (!tl) return;
    var bar = tl.querySelector('.timeline__progress');
    if (prefersReduced) { bar.style.setProperty('--p', 1); return; }
    function update() {
      var r = tl.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.65 - r.top) / r.height;
      bar.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    }
    window.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------
     10. CONTADOR DE CÃES (− 1 +) — botões acessíveis que ajustam o
         campo numérico respeitando min/max.
     ------------------------------------------------------------------ */
  function initStepper() {
    document.querySelectorAll('.stepper').forEach(function (stepper) {
      var input = stepper.querySelector('input');
      stepper.querySelectorAll('[data-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var min = parseInt(input.min, 10) || 1;
          var max = parseInt(input.max, 10) || 10;
          var next = (parseInt(input.value, 10) || min) + parseInt(btn.getAttribute('data-step'), 10);
          input.value = Math.max(min, Math.min(max, next));
        });
      });
    });
  }

  /* ------------------------------------------------------------------
     11. ANO ATUAL no rodapé
     ------------------------------------------------------------------ */
  function setYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  // Inicialização
  document.addEventListener('DOMContentLoaded', function () {
    splitWords();
    initHeader();
    initMobileNav();
    initSubmenu();
    initReveal();
    initParallax();
    initCounters();
    initAccordion();
    initForm();
    initTimeline();
    initStepper();
    setYear();
  });
})();
