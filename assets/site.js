/* Comportamento comum a todas as páginas: menu do celular, menus suspensos e links externos em nova aba. */
(function () {
  function pronto(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  pronto(function () {
    // Menu de navegação do celular
    var btn = document.getElementById('menu-mobile-btn');
    var menu = document.getElementById('menu-mobile');
    if (btn && menu) {
      var definir = function (aberto) {
        menu.classList.toggle('hidden', !aberto);
        btn.setAttribute('aria-expanded', String(aberto));
        btn.setAttribute('aria-label', aberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
      };
      btn.addEventListener('click', function () { definir(menu.classList.contains('hidden')); });
      menu.addEventListener('click', function (e) { if (e.target.closest('a')) definir(false); });
    }
    // Menus suspensos acessíveis: clique/teclado, Escape fecha, clique fora fecha
    var botoes = Array.prototype.slice.call(document.querySelectorAll('[data-disclosure]'));
    function fecha() {
      botoes.forEach(function (b) {
        var alvo = document.getElementById(b.getAttribute('data-disclosure'));
        if (alvo) { alvo.hidden = true; b.setAttribute('aria-expanded', 'false'); }
      });
    }
    botoes.forEach(function (b) {
      b.addEventListener('click', function () {
        var alvo = document.getElementById(b.getAttribute('data-disclosure'));
        if (!alvo) return;
        var abrir = alvo.hidden;
        fecha();
        alvo.hidden = !abrir;
        b.setAttribute('aria-expanded', String(abrir));
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-disclosure]') && !e.target.closest('#dd-solucoes,#dd-calculadoras,#mb-solucoes,#mb-calculadoras')) fecha();
    });
    // Todo link para fora do site abre em nova aba (o site continua aberto)
    function externo(a) {
      try { var u = new URL(a.getAttribute('href'), location.href); return /^https?:$/.test(u.protocol) && u.host !== location.host; }
      catch (e) { return false; }
    }
    function marcar(raiz) {
      Array.prototype.forEach.call((raiz || document).querySelectorAll('a[href]'), function (a) {
        if (externo(a)) { a.target = '_blank'; a.rel = 'noopener'; }
      });
    }
    marcar();
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && externo(a) && a.target !== '_blank') { a.target = '_blank'; a.rel = 'noopener'; }
    }, true);
  });
})();
