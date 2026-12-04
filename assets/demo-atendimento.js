// Acesso de dono: o link com ?dono=... guarda a chave neste navegador e libera os testes do André.
const DONO = (() => { try { const q = new URLSearchParams(location.search).get("dono");
  if (q) { localStorage.setItem("demo-dono", q); history.replaceState(null, "", location.pathname + location.hash); }
  return localStorage.getItem("demo-dono") || ""; } catch { return ""; } })();
const exemplos = {
  clinica: ["Clínica Horizonte", "CH", "Olá! Quer saber o horário ou simular uma primeira avaliação?", "Tem horário pela manhã?"],
  reformas: ["Prumo Reformas", "PR", "Olá! Posso te orientar com um orçamento de exemplo. Qual é a reforma?", "Como funciona o orçamento?"],
  loja: ["Casa Nativa", "CN", "Olá! Quer saber sobre retirada na loja ou procurar uma peça de decoração?", "Dá para retirar na loja?"],
};

const ROOT = "/api/demo-atendimento";
const SDK_VAPI = "/assets/vendor/vapi-web-3.1.1.js";
const mensagensDeErro = {
  limite_diario: "A demonstração chegou ao limite de hoje. Volte amanhã.",
  limite_visitante: "Você chegou ao limite desta conversa de teste.",
  sessao_encerrada: "A conversa expirou. Escolha um negócio para iniciar outra.",
  nao_ouvi: "Não deu para ouvir a gravação. Fale mais perto do microfone e tente de novo.",
  voz_indisponivel: "A chamada por voz não abriu. Você ainda pode escrever no chat.",
};

function emBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let texto = "";
  for (let inicio = 0; inicio < bytes.length; inicio += 8192) {
    texto += String.fromCharCode(...bytes.subarray(inicio, inicio + 8192));
  }
  return btoa(texto);
}

async function reduzirFoto(file) {
  if (!/^image\/(?:jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const escala = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .78));
    if (!jpeg || jpeg.size > 350_000) throw Error();
    return emBase64(await jpeg.arrayBuffer());
  } finally {
    bitmap.close();
  }
}

async function paraWav(blob, decoder) {
  const amostra = await decoder.decodeAudioData(await blob.arrayBuffer());
  const quantidade = Math.min(320_000, Math.floor(amostra.duration * 16000));
  if (quantidade < 3200) throw Error();
  const reamostrador = new OfflineAudioContext(1, quantidade, 16000);
  const fonte = reamostrador.createBufferSource();
  fonte.buffer = amostra;
  fonte.connect(reamostrador.destination);
  fonte.start();
  const pcm = (await reamostrador.startRendering()).getChannelData(0);
  const dados = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const palavra = (pos, nome) => [...nome].forEach((letra, i) => dados.setUint8(pos + i, letra.charCodeAt(0)));
  palavra(0, "RIFF");
  dados.setUint32(4, dados.byteLength - 8, true);
  palavra(8, "WAVEfmt ");
  dados.setUint32(16, 16, true);
  dados.setUint16(20, 1, true);
  dados.setUint16(22, 1, true);
  dados.setUint32(24, 16000, true);
  dados.setUint32(28, 32000, true);
  dados.setUint16(32, 2, true);
  dados.setUint16(34, 16, true);
  palavra(36, "data");
  dados.setUint32(40, pcm.length * 2, true);
  pcm.forEach((s, i) => dados.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32767), true));
  return emBase64(dados.buffer);
}

export async function ligarDemo(em) {
  const buscar = selector => em.querySelector(selector);
  const form = buscar("form");
  const campo = form.elements.mensagem;
  const entradaFoto = buscar("#demo-foto");
  const log = buscar('[role="log"]');
  const radios = [...em.querySelectorAll('input[type="radio"]')];
  const gravar = buscar("[data-mic]");
  const foto = buscar("[data-foto]");
  const chamar = buscar("[data-voz]");
  const sugestao = buscar("[data-sugestao]");
  const enviar = buscar('button[type="submit"]');
  const feedback = buscar("[data-feedback]");
  const fala = window.speechSynthesis;
  fala?.getVoices(); // Edge carrega a lista de vozes neurais de forma assíncrona
  const microfone = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext);
  let perfil = radios.find(r => r.checked).value;
  let sessao = crypto.randomUUID();
  let ativo = false;
  let ocupado = false;
  let preparandoAudio = false;
  let recorder, tempoGravacao, stream;
  let chamada, tempoLigacao, microfoneChamada;
  let casoExemplo = false;
  const historico = [];
  const avisar = texto => { feedback.textContent = texto; };

  const telaCompacta = matchMedia("(max-width: 639px)");
  let quadroDaPosicao;
  function ajustarAtalho() {
    if (quadroDaPosicao) return;
    quadroDaPosicao = requestAnimationFrame(() => {
      quadroDaPosicao = null;
      const { top, bottom } = form.getBoundingClientRect();
      const altura = document.documentElement.clientHeight;
      const cruzaAtalho = telaCompacta.matches && top < altura - 10 && bottom > altura - 66;
      document.body.classList.toggle("demo-atalho-elevado", cruzaAtalho);
    });
  }
  window.addEventListener("scroll", ajustarAtalho, { passive: true });
  window.addEventListener("resize", ajustarAtalho);
  window.addEventListener("pageshow", ajustarAtalho);
  new ResizeObserver(ajustarAtalho).observe(em);
  ajustarAtalho();

  function travar() {
    radios.forEach(r => { r.disabled = ocupado || preparandoAudio || Boolean(recorder || chamada); });
    foto.disabled = !ativo || ocupado || preparandoAudio || Boolean(recorder || chamada);
    campo.disabled = enviar.disabled = sugestao.disabled = foto.disabled;
    gravar.disabled = !ativo || ocupado || preparandoAudio || !microfone || Boolean(chamada);
    if (chamar) chamar.disabled = ocupado || preparandoAudio || Boolean(recorder);
  }

  function mensagem(texto, visitante = false, comVoz = false) {
    const balao = document.createElement("div");
    balao.className = "demo-balao" + (visitante ? " visitante" : "");
    const legenda = document.createElement("p");
    legenda.textContent = texto;
    balao.append(legenda);
    if (comVoz && fala) {
      const ouvir = document.createElement("button");
      ouvir.type = "button";
      ouvir.className = "demo-escutar";
      ouvir.textContent = "Ouvir resposta";
      ouvir.onclick = () => {
        // Preferência: vozes neurais da Microsoft (Edge) > Google > qualquer pt-BR do aparelho.
        const masculina = /daniel|ant[oô]nio|donato|f[aá]bio|humberto|j[uú]lio|nicolau|val[eé]rio|felipe|ricardo|male\b/i;
        const vozes = fala.getVoices().filter(v => /^pt[-_]br$/i.test(v.lang) && !masculina.test(v.name));
        const preferida = [/thalita/i, /francisca/i, /natural/i, /google/i, /maria|luciana|vit[oó]ria|fernanda|female/i];
        const voz = preferida.map(r => vozes.find(v => r.test(v.name))).find(Boolean) || vozes[0];
        if (!voz) {
          avisar("A voz brasileira não está disponível neste dispositivo. Você pode ler a resposta acima.");
          return;
        }
        fala.cancel();
        const recado = new SpeechSynthesisUtterance(texto);
        recado.voice = voz;
        recado.lang = "pt-BR";
        recado.onerror = event => {
          if (!["canceled", "interrupted"].includes(event.error)) avisar("Não deu para reproduzir a resposta neste dispositivo.");
        };
        fala.speak(recado);
      };
      balao.append(ouvir);
    }
    log.append(balao);
    log.scrollTop = log.scrollHeight;
  }

  function abrirPerfil() {
    perfil = radios.find(r => r.checked).value;
    sessao = crypto.randomUUID();
    historico.length = 0;
    fala?.cancel();
    const [nome, iniciais, inicio, pergunta] = exemplos[perfil];
    buscar("[data-nome]").textContent = nome;
    buscar("[data-iniciais]").textContent = iniciais;
    sugestao.textContent = pergunta;
    log.replaceChildren();
    mensagem(inicio);
    if (ativo) avisar(casoExemplo ? "Respostas de exemplo nesta prévia." : "");
  }

  async function pedido(rota, corpo) {
    const resposta = await fetch(ROOT + rota, {
      method: corpo ? "POST" : "GET",
      ...(corpo ? { headers: { "content-type": "application/json", ...(DONO ? { "x-demo-dono": DONO } : {}) }, body: JSON.stringify({ perfil, sessao, ...corpo }) } : {}),
      signal: AbortSignal.timeout(35_000),
    });
    const dados = await resposta.json();
    if (!resposta.ok) throw Error(dados.erro);
    return dados;
  }

  async function enviarMensagem(corpo, legenda) {
    if (!ativo || ocupado) return;
    ocupado = true;
    travar();
    mensagem(legenda, true);
    avisar("A atendente está respondendo…");
    try {
      const dados = await pedido("/mensagem", { ...corpo, historico: historico.slice(-2) });
      if (typeof dados.reply !== "string" || !dados.reply.trim()) throw Error();
      if (dados.transcricao) mensagem("Seu áudio: " + dados.transcricao, true);
      mensagem(dados.reply, false, true);
      historico.push({
        pergunta: (corpo.texto ?? dados.transcricao ?? legenda).slice(0, 220),
        resposta: dados.reply.slice(0, 220),
      });
      avisar(dados.exemplo ? "Resposta de exemplo." : "");
    } catch (erro) {
      avisar(mensagensDeErro[erro.message] ?? "A resposta não chegou. Tente mais uma vez.");
    } finally {
      ocupado = false;
      travar();
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const texto = campo.value.trim();
    if (!texto || ocupado || !ativo) return;
    campo.value = "";
    void enviarMensagem({ tipo: "texto", texto }, texto);
  });
  sugestao.addEventListener("click", () => {
    campo.value = sugestao.textContent;
    form.requestSubmit();
  });
  radios.forEach(r => r.addEventListener("change", abrirPerfil));
  foto.addEventListener("click", () => entradaFoto.click());
  entradaFoto.addEventListener("change", async () => {
    const file = entradaFoto.files[0];
    entradaFoto.value = "";
    if (!file || ocupado || recorder || chamada) return;
    ocupado = true;
    travar();
    avisar("Preparando a foto…");
    try {
      const arquivo = await reduzirFoto(file);
      ocupado = false;
      await enviarMensagem({ tipo: "foto", arquivo }, "Foto de exemplo");
    } catch {
      avisar("Escolha uma foto JPEG, PNG ou WebP de até 10 MB.");
    } finally {
      ocupado = false;
      travar();
    }
  });

  gravar.addEventListener("click", async () => {
    if (recorder) {
      if (recorder.state === "recording") recorder.stop();
      return;
    }
    preparandoAudio = true;
    travar();
    let decoder;
    try {
      decoder = new AudioContext();
      await decoder.resume();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      recorder = new MediaRecorder(stream);
      const partes = [];
      recorder.ondataavailable = ({ data }) => { if (data.size) partes.push(data); };
      recorder.onstop = async () => {
        clearTimeout(tempoGravacao);
        stream?.getTracks().forEach(t => t.stop());
        const tipo = recorder.mimeType;
        recorder = stream = null;
        gravar.setAttribute("aria-label", "Gravar áudio");
        gravar.setAttribute("aria-pressed", "false");
        ocupado = true;
        travar();
        try {
          avisar("Preparando o áudio…");
          const arquivo = await paraWav(new Blob(partes, { type: tipo }), decoder);
          ocupado = false;
          await enviarMensagem({ tipo: "audio", arquivo }, "Áudio de exemplo");
        } catch {
          avisar("A gravação ficou muito curta ou não pôde ser lida. Tente gravar de novo.");
        } finally {
          await decoder.close().catch(() => undefined);
          ocupado = false;
          travar();
        }
      };
      recorder.start();
      gravar.setAttribute("aria-label", "Parar gravação e enviar");
      gravar.setAttribute("aria-pressed", "true");
      avisar("Gravando por até 20 s. Toque no microfone para enviar.");
      tempoGravacao = setTimeout(() => { if (recorder?.state === "recording") recorder.stop(); }, 20_000);
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      recorder = stream = null;
      await decoder?.close().catch(() => undefined);
      avisar("Permita o microfone no navegador ou escreva sua mensagem.");
    } finally {
      preparandoAudio = false;
      travar();
    }
  });

  function encerrarLigacao(aviso) {
    const anterior = chamada;
    chamada = null;
    microfoneChamada?.stop();
    microfoneChamada = null;
    clearTimeout(tempoLigacao);
    if (chamar) chamar.textContent = "Falar com a atendente agora";
    if (aviso) avisar(aviso);
    travar();
    if (anterior) void anterior.stop().catch(() => undefined);
  }
  chamar?.addEventListener("click", async () => {
    if (chamada) return encerrarLigacao("Chamada encerrada.");
    preparandoAudio = true;
    travar();
    fala?.cancel();
    try {
      avisar("Conectando o microfone…");
      const permissao = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      microfoneChamada = permissao.getAudioTracks()[0];
      if (!microfoneChamada) throw Error();
      const modulo = await import(SDK_VAPI);
      const Vapi = modulo.default?.default ?? modulo.default;
      if (typeof Vapi?.prototype?.reconnect !== "function") throw Error();
      const reserva = await pedido("/voz", {});
      const local = new Vapi("demo-browser", undefined, undefined, { audioSource: microfoneChamada });
      chamada = local;
      local.on("call-start", () => {
        if (chamada !== local) return;
        chamar.textContent = "Encerrar chamada";
        avisar("Microfone ligado. A chamada dura até 45 s.");
      });
      local.on("call-end", () => { if (chamada === local) encerrarLigacao("Chamada encerrada."); });
      local.on("error", () => { if (chamada === local) encerrarLigacao(mensagensDeErro.voz_indisponivel); });
      tempoLigacao = setTimeout(() => encerrarLigacao("Tempo da demonstração encerrado."), reserva.segundos * 1000);
      await local.reconnect(reserva, { clientSideNoiseCancellationEnabled: false });
    } catch (erro) {
      encerrarLigacao(mensagensDeErro[erro.message] ?? mensagensDeErro.voz_indisponivel);
    } finally {
      preparandoAudio = false;
      travar();
    }
  });
  window.addEventListener("pagehide", () => {
    stream?.getTracks().forEach(t => t.stop());
    if (chamada || microfoneChamada) encerrarLigacao();
    fala?.cancel();
  });

  travar();
  try {
    const config = await pedido("/status");
    ativo = config.chat === true;
    casoExemplo = config.exemplo === true;
    if (chamar) chamar.hidden = !(config.voz === true && navigator.mediaDevices?.getUserMedia);
    if (casoExemplo) buscar("[data-modo]").textContent = "Conversa simulada · exemplo";
    abrirPerfil();
    if (!ativo) avisar("A demonstração está temporariamente indisponível.");
  } catch {
    avisar("A demonstração está temporariamente indisponível.");
  } finally {
    travar();
  }
}

const em = document.querySelector("#demo-atendimento");
if (em) void ligarDemo(em);
