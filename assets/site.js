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
    // Capas dos vídeos só carregam perto da tela (abertura mais rápida no celular)
    var capas = Array.prototype.slice.call(document.querySelectorAll('video[data-poster]'));
    function poeCapa(v) { if (v.dataset.poster) { v.poster = (window.innerWidth < 768 && v.dataset.posterSm) ? v.dataset.posterSm : v.dataset.poster; v.removeAttribute("data-poster"); } }
    if ('IntersectionObserver' in window) {
      var obsCapa = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) { if (e.isIntersecting) { poeCapa(e.target); obsCapa.unobserve(e.target); } });
      }, { rootMargin: '800px 0px' });
      capas.forEach(function (v) { obsCapa.observe(v); });
    } else { capas.forEach(poeCapa); }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && externo(a) && a.target !== '_blank') { a.target = '_blank'; a.rel = 'noopener'; }
    }, true);
  });
})();

/* Compartilhada entre a home e as páginas de solução.
   Sem botão de pausa (decisão do André, 04/12): a animação para sozinha depois de 3 voltas
   (WCAG 2.2.2) e pausa/retoma ao tocar na palavra. Respeita "reduzir movimento". */
(function () {
  var movimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-rotator]').forEach(function (rotator) {
    var palavras = rotator.dataset.termos.split(' | ').map(function (palavra) { return Array.from(palavra); });
    var texto = rotator.querySelector('.agency-rotator-word');
    var atual = 0, tamanho = palavras[0].length, apagando = true, ativo = true, visivel = true, voltas = 0, timer;
    function desenhar() { texto.textContent = palavras[atual].slice(0, tamanho).join(''); }
    function agendar(atraso) {
      clearTimeout(timer);
      if (ativo && visivel && !movimento.matches && !document.hidden) timer = setTimeout(passo, atraso);
    }
    function parar() { ativo = false; atual = 0; tamanho = palavras[0].length; apagando = true; desenhar(); rotator.removeAttribute('data-ativa'); }
    function passo() {
      if (apagando) {
        if (tamanho > 0) { tamanho -= 1; desenhar(); agendar(30); return; }
        atual = (atual + 1) % palavras.length;
        if (atual === 0 && ++voltas >= 3) { tamanho = 0; apagando = false; }
        apagando = false;
      }
      tamanho += 1;
      desenhar();
      apagando = tamanho === palavras[atual].length;
      if (apagando && voltas >= 3 && atual === 0) return parar();
      agendar(apagando ? 2100 : 55);
    }
    function atualizar() {
      if (movimento.matches) { atual = 0; tamanho = palavras[0].length; apagando = true; desenhar(); }
      rotator.toggleAttribute('data-ativa', ativo && !movimento.matches);
      agendar(2100);
    }
    rotator.title = 'Toque para pausar ou continuar';
    rotator.addEventListener('click', function () {
      ativo = !ativo; if (ativo) voltas = 0;
      if (!ativo) { tamanho = palavras[atual].length; apagando = true; desenhar(); }
      atualizar();
    });
    movimento.addEventListener('change', atualizar);
    document.addEventListener('visibilitychange', atualizar);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entradas) {
        visivel = entradas[0].isIntersecting;
        agendar(2100);
      }).observe(rotator);
    }
    atualizar();
  });
})();
