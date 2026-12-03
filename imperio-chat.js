(() => {
  const endpoint = 'https://agencia-chat-previa.andreluizlimacorreia.workers.dev/web';
  const booking = 'https://cal.com/andre-luiz-lima-correia-v9ukuc/demonstracao-gratuita-diagnostico-digital-30-min';
  const fotoAndre = '/andre_perfil-96.webp';
  const session = crypto.randomUUID();
  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.createElement('div');
  root.className = 'imperio-chat';
  root.innerHTML = `
    <div class="imperio-chat-launch">
      <span class="imperio-chat-hint" aria-hidden="true" hidden>Tire sua dúvida aqui</span>
      <button type="button" class="imperio-chat-open" aria-label="Fale com nossa equipe" aria-expanded="false" aria-controls="imperio-chat-panel">
        <span class="imperio-chat-open-icon" aria-hidden="true"><i></i><i></i><i></i></span>
        <img class="imperio-chat-open-photo" src="${fotoAndre}" loading="lazy" decoding="async" width="40" height="40" alt="">
        <span class="imperio-chat-open-label">Fale com nossa equipe</span>
      </button>
    </div>
    <section id="imperio-chat-panel" aria-labelledby="imperio-chat-title" hidden>
      <header class="imperio-chat-profile">
        <img src="${fotoAndre}" loading="lazy" decoding="async" width="48" height="48" alt="">
        <div><h2 id="imperio-chat-title">André Correia</h2><p>Assistente virtual da equipe</p></div>
        <button type="button" class="imperio-chat-close" aria-label="Fechar atendimento">×</button>
      </header>
      <div class="imperio-chat-log" role="log" aria-live="polite" aria-label="Mensagens"></div>
      <form class="imperio-chat-form">
        <label class="imperio-chat-label" for="imperio-chat-message">Sua mensagem</label>
        <input id="imperio-chat-message" name="message" maxlength="1000" required placeholder="Escreva sua pergunta" autocomplete="off">
        <button type="submit">Enviar</button>
      </form>
      <div class="imperio-chat-links">
        <a class="imperio-chat-book" href="${booking}" target="_blank" rel="noopener noreferrer">Agendar demonstração</a>
        <a class="imperio-chat-whats" href="https://wa.me/351933303995" target="_blank" rel="noopener noreferrer">Falar agora com o André no WhatsApp</a>
      </div>
      <p class="imperio-chat-notice">Evite enviar dados sensíveis. <a href="/politica-de-privacidade.html">Privacidade</a></p>
    </section>`;
  document.body.append(root);
  const toggle = root.querySelector('.imperio-chat-open');
  const panel = root.querySelector('section');
  const hint = root.querySelector('.imperio-chat-hint');
  const close = root.querySelector('.imperio-chat-close');
  const log = root.querySelector('[role=log]');
  const form = root.querySelector('form');
  const input = form.elements.message;
  const submit = form.querySelector('button');
  let interagiu = false, espera, ocultar;
  try { interagiu = sessionStorage.getItem('agencia-atendimento-aberto') === 'sim'; } catch {}

  function aviso(atraso = 22000) {
    clearTimeout(espera);
    clearTimeout(ocultar);
    hint.hidden = true;
    if (interagiu || movimento.matches || document.hidden) return;
    espera = setTimeout(() => {
      hint.hidden = false;
      ocultar = setTimeout(() => aviso(35000), 3600);
    }, atraso);
  }
  function mensagem(texto, autor) {
    const item = document.createElement('p');
    item.className = autor;
    item.textContent = texto;
    log.append(item);
    log.scrollTop = log.scrollHeight;
  }
  function abrir(visivel) {
    if (visivel) {
      interagiu = true;
      try { sessionStorage.setItem('agencia-atendimento-aberto', 'sim'); } catch {}
      aviso();
    }
    panel.hidden = !visivel;
    toggle.setAttribute('aria-expanded', String(visivel));
    (visivel ? close : toggle).focus({ preventScroll: true });
  }
  mensagem('Olá! Posso tirar dúvidas sobre as soluções da agência e mostrar como agendar uma demonstração.', 'agent');
  toggle.addEventListener('click', () => abrir(panel.hidden));
  close.addEventListener('click', () => abrir(false));
  panel.addEventListener('keydown', event => { if (event.key === 'Escape') abrir(false); });
  movimento.addEventListener('change', () => aviso());
  document.addEventListener('visibilitychange', () => aviso());
  aviso();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || submit.disabled) return;
    mensagem(text, 'visitor');
    input.value = '';
    submit.disabled = true;
    submit.textContent = 'Enviando…';
    try {
      const resposta = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: session, text, pagina: location.pathname }), signal: AbortSignal.timeout(25000) });
      if (!resposta.ok) throw new Error('Resposta indisponível');
      const { reply } = await resposta.json();
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('Resposta indisponível');
      mensagem(reply, 'agent');
    } catch {
      mensagem('A resposta demorou. Tente de novo ou fale com o André pelo WhatsApp.', 'agent');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Enviar';
      if (!panel.hidden && document.activeElement === document.body) input.focus({ preventScroll: true });
    }
  });
})();
