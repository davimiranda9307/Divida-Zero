(function () {
  'use strict';

  /* =====================================================
     CONFIGURE AQUI os links do checkout da Kiwify
     ===================================================== */
  var CHECKOUT_URL = 'https://pay.kiwify.com.br/PggHTV1';
  // Link com o cupom LIVRE30 já aplicado (o cupom precisa estar criado na Kiwify).
  var CHECKOUT_CUPOM_URL = 'https://pay.kiwify.com.br/PggHTV1?coupon=LIVRE30';

  /* Repassa UTMs / fbclid da página para o checkout (rastreio dos anúncios). */
  function withParams(url) {
    var qs = window.location.search.slice(1);
    if (!qs) return url;
    return url + (url.indexOf('?') === -1 ? '?' : '&') + qs;
  }

  document.querySelectorAll('[data-checkout]').forEach(function (a) {
    a.href = withParams(CHECKOUT_URL);
  });
  document.querySelectorAll('[data-checkout-cupom]').forEach(function (a) {
    a.href = withParams(CHECKOUT_CUPOM_URL);
  });

  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* Vídeo de demonstração: só baixa quando a pessoa chega perto da seção (página abre mais rápido). */
  var demo = document.querySelector('video[data-src]');
  if (demo) {
    var carregarDemo = function () {
      if (demo.getAttribute('src')) return;
      demo.muted = true;
      demo.src = demo.getAttribute('data-src');
      var p = demo.play();
      // Se o celular bloquear o autoplay (ex.: modo economia do iPhone), mostra os controles.
      if (p && p.catch) p.catch(function () { demo.controls = true; });
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting) { carregarDemo(); io.disconnect(); }
      }, { rootMargin: '400px 0px' });
      io.observe(demo);
    } else {
      carregarDemo();
    }
  }

  /* Quem clicou pra comprar não vê o pop-up. Dispara InitiateCheckout se o pixel existir. */
  var foiProCheckout = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-checkout], [data-checkout-cupom]');
    if (!a) return;
    foiProCheckout = true;
    if (typeof window.fbq === 'function') window.fbq('track', 'InitiateCheckout');
  });

  /* =====================================================
     POP-UP DE SAÍDA: aparece uma vez por visitante
     ===================================================== */
  var popup = document.getElementById('popup');
  if (!popup) return;

  var KEY = 'dz_popup_visto';
  var mostrouAgora = false;
  var focoAnterior = null;
  var inicio = Date.now();

  function jaViu() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function marcarVisto() {
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* modo privado */ }
  }

  function abrir() {
    if (mostrouAgora || foiProCheckout || jaViu()) return;
    mostrouAgora = true;
    marcarVisto();
    focoAnterior = document.activeElement;
    popup.hidden = false;
    requestAnimationFrame(function () { popup.classList.add('is-open'); });
    document.body.style.overflow = 'hidden';
    var cta = popup.querySelector('.btn');
    if (cta) cta.focus({ preventScroll: true });
  }

  function fechar() {
    popup.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () { popup.hidden = true; }, 200);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus({ preventScroll: true });
  }

  popup.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) fechar();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !popup.hidden) fechar();
  });

  var ehToque = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  if (!ehToque) {
    /* Computador: mouse sai pela parte de cima (indo fechar a aba). */
    document.addEventListener('mouseout', function (e) {
      if (e.relatedTarget || e.clientY > 10) return;
      if (Date.now() - inicio < 4000) return;
      abrir();
    });
  } else {
    /* Celular: depois de ~40s, ou ao rolar de volta pro topo rápido. */
    setTimeout(abrir, 40000);

    var ultimoY = window.scrollY;
    var ultimoT = Date.now();
    var maxY = 0;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var t = Date.now();
      if (y > maxY) maxY = y;
      var dt = t - ultimoT;
      if (dt > 0 && y < ultimoY) {
        var velocidade = (ultimoY - y) / dt; // px por ms
        if (velocidade > 2 && maxY > 1200 && y < 600) abrir();
      }
      ultimoY = y;
      ultimoT = t;
    }, { passive: true });
  }

  /* Pra testar: abra a página com #teste-popup no fim do endereço. */
  if (window.location.hash === '#teste-popup') {
    try { localStorage.removeItem(KEY); } catch (e) {}
    setTimeout(abrir, 800);
  }
})();
