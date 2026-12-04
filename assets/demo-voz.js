// Acesso de dono: o link com ?dono=... guarda a chave neste navegador e libera os testes do André.
const DONO = (() => { try { const q = new URLSearchParams(location.search).get("dono");
  if (q) { localStorage.setItem("demo-dono", q); history.replaceState(null, "", location.pathname + location.hash); }
  return localStorage.getItem("demo-dono") || ""; } catch { return ""; } })();
// Demo do Atendente de voz: o visitante escolhe um negócio e fala com a atendente pelo microfone (até 1 min).
const ROOT = "/api/demo-atendimento";
const SDK_VAPI = "/assets/vendor/vapi-web-3.1.1.js";
const ERROS = {
  limite_diario: "A demonstração chegou ao limite de hoje. Volte amanhã.",
  limite_visitante: "Você já usou as ligações de teste de hoje.",
  sessao_encerrada: "A ligação expirou. Escolha um negócio e ligue de novo.",
  voz_indisponivel: "A ligação não abriu. Confira a permissão do microfone e tente de novo.",
  NotAllowedError: "Precisamos da permissão do microfone para a ligação. Libere no navegador e tente de novo.",
};

function iniciar(em) {
  const q = s => em.querySelector(s);
  const botao = q("[data-ligar]");
  const estado = q("[data-estado]");
  const tempo = q("[data-tempo]");
  const nome = q("[data-nome]");
  const legenda = q("[data-legenda]");
  const onda = q("[data-onda]");
  const opcoes = [...em.querySelectorAll('input[name="voz-negocio"]')];
  let perfil = opcoes.find(o => o.checked)?.value || "clinica";
  let chamada = null, microfone = null, relogio = null, fim = null, inicio = 0;

  const mostrar = t => { estado.textContent = t; };
  const travar = on => opcoes.forEach(o => { o.disabled = on; });
  function escolher() {
    perfil = opcoes.find(o => o.checked).value;
    nome.textContent = opcoes.find(o => o.checked).dataset.nome;
    legenda.replaceChildren();
  }
  opcoes.forEach(o => o.addEventListener("change", escolher));

  function fala(quem, texto) {
    const classe = quem === "user" ? "voz-eu" : "voz-ia";
    const ultimo = legenda.lastElementChild;
    if (ultimo?.className === classe) { ultimo.textContent += " " + texto; return; }
    const p = document.createElement("p");
    p.className = classe;
    p.textContent = (quem === "user" ? "Você: " : "Atendente: ") + texto;
    legenda.append(p);
    while (legenda.children.length > 4) legenda.firstChild.remove();
  }

  function encerrar(aviso) {
    const anterior = chamada;
    chamada = null;
    clearInterval(relogio); clearTimeout(fim);
    microfone?.stop(); microfone = null;
    em.classList.remove("em-ligacao", "conectando");
    onda.style.setProperty("--nivel", 0);
    botao.textContent = "Ligar";
    botao.setAttribute("aria-label", "Ligar para a atendente");
    travar(false);
    if (aviso) mostrar(aviso);
    if (anterior) void anterior.stop().catch(() => undefined);
  }

  botao.addEventListener("click", async () => {
    if (chamada || em.classList.contains("conectando")) return encerrar("Ligação encerrada.");
    em.classList.add("conectando");
    travar(true);
    botao.textContent = "Desligar";
    botao.setAttribute("aria-label", "Desligar a ligação");
    legenda.replaceChildren();
    mostrar("Chamando…");
    try {
      const permissao = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      microfone = permissao.getAudioTracks()[0];
      const modulo = await import(SDK_VAPI);
      const Vapi = modulo.default?.default ?? modulo.default;
      const r = await fetch(ROOT + "/voz", {
        method: "POST", headers: { "content-type": "application/json", ...(DONO ? { "x-demo-dono": DONO } : {}) },
        body: JSON.stringify({ perfil, sessao: crypto.randomUUID() }), signal: AbortSignal.timeout(20000),
      });
      const reserva = await r.json();
      if (!r.ok) throw Error(reserva.erro);
      if (!em.classList.contains("conectando")) return; // desligou antes de atender
      const local = new Vapi("demo-browser", undefined, undefined, { audioSource: microfone });
      chamada = local;
      local.on("call-start", () => {
        if (chamada !== local) return;
        em.classList.remove("conectando"); em.classList.add("em-ligacao");
        inicio = Date.now();
        mostrar("Em ligação · fale normalmente");
        relogio = setInterval(() => {
          const s = Math.floor((Date.now() - inicio) / 1000);
          tempo.textContent = "0:" + String(s).padStart(2, "0");
        }, 250);
      });
      local.on("volume-level", v => onda.style.setProperty("--nivel", Math.min(1, v * 2.5).toFixed(2)));
      local.on("message", m => {
        if (m?.type === "transcript" && m.transcriptType === "final" && m.transcript) fala(m.role, m.transcript);
      });
      local.on("call-end", () => { if (chamada === local) encerrar("Ligação encerrada."); });
      local.on("error", () => { if (chamada === local) encerrar(ERROS.voz_indisponivel); });
      fim = setTimeout(() => encerrar("Fim do teste de 1 minuto."), (reserva.segundos || 60) * 1000);
      await local.reconnect(reserva, { clientSideNoiseCancellationEnabled: false });
    } catch (erro) {
      const codigo = erro?.name === "Error" ? erro?.message : erro?.name;
      encerrar((ERROS[codigo] ?? ERROS.voz_indisponivel) + (codigo && !ERROS[codigo] ? " (código: " + codigo + ")" : ""));
    }
  });

  window.addEventListener("pagehide", () => encerrar());

  fetch(ROOT + "/status").then(r => r.json()).then(c => {
    if (c.voz === true && navigator.mediaDevices?.getUserMedia) { botao.disabled = false; mostrar("Escolha um negócio e toque em Ligar"); }
    else mostrar("A ligação de teste está indisponível agora. Fale com a gente no WhatsApp.");
  }).catch(() => mostrar("A ligação de teste está indisponível agora."));
}

const em = document.querySelector("#demo-voz");
if (em) iniciar(em);
