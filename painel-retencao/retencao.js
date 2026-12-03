/* Módulo de retenção de vídeos (anônimo, vendável). Liga no player via window.RetencaoVideos.iniciar(blocos, estado).
   Endpoint: window.RETENCAO_URL ou ?ret_url= (teste). Sem endpoint, não mede nada.
   Sem nome, sem IP, sem dado pessoal: só um id aleatório por visita (sessionStorage). */
(function () {
  var URL_BASE = new URLSearchParams(location.search).get('ret_url') || window.RETENCAO_URL || '';
  if (!URL_BASE) return;
  var sid = sessionStorage.getItem('ret_sid');
  if (!sid) {
    sid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 's' + Date.now() + Math.random().toString(36).slice(2);
    sessionStorage.setItem('ret_sid', sid);
  }
  var device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'celular' : 'computador';
  // Visita do André: ?sou-eu=1 grava a marca no navegador; as seguintes não avisam no Telegram.
  if (new URLSearchParams(location.search).get('sou-eu') === '1') localStorage.setItem('ret_dono', '1');
  var dono = localStorage.getItem('ret_dono') === '1' ? 1 : 0;
  var fila = [];
  function envia(video, segundo, tipo) {
    fila.push({ sid: sid, video: video, segundo: segundo | 0, tipo: tipo, device: device, ts: Date.now(), dono: dono });
  }
  function origem() {
    var p = new URLSearchParams(location.search);
    var utm = ['utm_source', 'utm_medium', 'utm_campaign'].map(function (k) { return p.get(k); }).filter(Boolean).join('/');
    return utm || document.referrer || '';
  }
  function flush(beacon) {
    if (!fila.length) return;
    var corpo = JSON.stringify({ eventos: fila.splice(0, fila.length) });
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon(URL_BASE + '/e', corpo); return; }
    fetch(URL_BASE + '/e', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true }).catch(function () {});
  }
  setInterval(flush, 5000);
  window.addEventListener('pagehide', function () { flush(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(true); });

  // Uma mensagem de visita por sessão: página, aparelho e origem (a cidade/país vêm da Cloudflare no Worker).
  envia('visita', 0, 'visita');
  fila[fila.length - 1].pagina = location.pathname;
  fila[fila.length - 1].origem = origem();
  flush();

  // Aviso de privacidade (LGPD/RGPD): medição anônima de audiência, sem cookies de rastreio.
  if (!localStorage.getItem('ret_aviso')) {
    var d = document.createElement('div');
    d.setAttribute('role', 'note');
    var estreito = window.innerWidth < 640;
    /* fica à esquerda e longe do botão 'Fale com nossa equipe' (canto inferior direito) */
    d.style.cssText = 'position:fixed;left:1rem;right:' + (estreito ? '1rem' : '17rem') + ';bottom:' + (estreito ? '4.75rem' : '1rem') + ';max-width:44rem;z-index:60;background:#0f172a;color:#e2e8f0;padding:.75rem 1rem;border-radius:.75rem;font:12px/1.45 system-ui,sans-serif;display:flex;gap:.75rem;align-items:center;justify-content:space-between';
    var t = document.createElement('span');
    t.textContent = 'Medimos de forma anônima quantas pessoas assistem a cada trecho dos vídeos, para melhorar o conteúdo. Nenhum nome, IP ou dado pessoal é guardado (LGPD/RGPD).';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Entendi';
    b.style.cssText = 'background:#047857;color:#fff;border:0;border-radius:.5rem;padding:.4rem .8rem;font-weight:700;cursor:pointer';
    b.addEventListener('click', function () { localStorage.setItem('ret_aviso', '1'); d.remove(); });
    d.appendChild(t); d.appendChild(b);
    document.body.appendChild(d);
  }

  window.RetencaoVideos = {
    evento: function (video, segundo, tipo) { envia(video, segundo, tipo); },
    iniciar: function (blocos, estado) {
      blocos.forEach(function (b, i) {
        var v = b.querySelector('video');
        if (!v) return;
        var nome = 'solucao-0' + (i + 1);
        var ultimo = -1, tocando = false;
        v.addEventListener('timeupdate', function () {
          var s = Math.floor(v.currentTime);
          if (s !== ultimo) { ultimo = s; if (tocando) envia(nome, s, 'segundo'); }
        });
        v.addEventListener('play', function () { tocando = true; envia(nome, Math.floor(v.currentTime), 'play'); });
        v.addEventListener('pause', function () {
          if (v.ended) return;
          tocando = false;
          var r = b.getBoundingClientRect();
          var vh = window.innerHeight || 1;
          var vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.max(1, r.height);
          envia(nome, Math.floor(v.currentTime), document.hidden ? 'saida_aba' : (vis < 0.5 ? 'rolou' : 'pausa'));
        });
        v.addEventListener('ended', function () { tocando = false; envia(nome, Math.floor(v.duration || v.currentTime), 'fim'); });
        var rp = b.querySelector('.pilar-replay');
        if (rp) rp.addEventListener('click', function () { envia(nome, 0, 'replay'); });
        v.addEventListener('volumechange', function () { if (!v.muted) envia(nome, Math.floor(v.currentTime), 'som_on'); });
      });
      document.addEventListener('click', function (e) {
        if (e.target.closest('a[href*="wa.me"], a[href*="whatsapp"]')) envia('whatsapp', 0, 'clique_whatsapp');
      });
    }
  };
})();
