/* Terceiros (GTM/GA4/Meta/TikTok/Clarity/conversão WhatsApp) carregados depois da
   primeira interação ou do evento load (adendo 1 openbot-020). Mesmos IDs de sempre. */
(function () {
  var carregado = false;
  function injeta(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  window.__carregarTerceiros = function () {
    if (carregado) return; carregado = true;
    injeta('https://www.googletagmanager.com/gtag/js?id=G-ZMHVR96BK0');
  <!-- Google Tag Manager -->
  (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','GTM-M85CFPCR');
  <!-- End Google Tag Manager -->

  <!-- Google Analytics 4 (GA4) -->
  
  
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-ZMHVR96BK0', { 'anonymize_ip': true });
  

  <!-- Meta Pixel (Facebook & Instagram) -->
  
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '4561990923947515');
    fbq('track', 'PageView');
  

  <!-- TikTok Pixel -->
  
    !function (w, d, t) {
      w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
      var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
      ;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};

      ttq.load('DAATUBBC77UES974B8VG');
      ttq.page();
    }(window, document, 'ttq');
  

  <!-- Microsoft Clarity (Mapas de Calor & Gravação de Sessões) -->
  
    (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "y3j0otxoq6");
  

  <!-- Disparo Automático de Conversão (Lead / Contact) ao Clicar no WhatsApp -->
  
    document.addEventListener('click', function(e) {
      var target = e.target.closest('a');
      if (target && target.href && (target.href.includes('wa.me') || target.href.includes('whatsapp.com'))) {
        if (window.fbq) {
          fbq('track', 'Contact', { content_name: 'Clique WhatsApp André Correia' });
          fbq('track', 'Lead', { content_name: 'Lead WhatsApp Portugal' });
        }
        if (window.ttq) {
          ttq.track('Contact', { content_name: 'Clique WhatsApp André Correia' });
        }
      }
    });
  
  

  };
  var g = function () { window.__carregarTerceiros(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, g, { once: true, passive: true, capture: true }); });
  if (document.readyState === 'complete') setTimeout(g, 3500);
  else window.addEventListener('load', function () { setTimeout(g, 3500); });
})();
