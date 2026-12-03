const MAX_BYTES = 64 * 1024;
const EVENTOS = {
  BOOKING_CREATED: 'Demonstração agendada',
  BOOKING_RESCHEDULED: 'Demonstração reagendada',
  BOOKING_CANCELLED: 'Demonstração cancelada',
};
const utf8 = new TextEncoder();
const fuso = new Intl.DateTimeFormat('pt-BR', { timeZone: 'Europe/Lisbon', dateStyle: 'full', timeStyle: 'short' });

function json(corpo, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function lerAte(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES || !request.body) return null;
  const reader = request.body.getReader();
  const dados = new Uint8Array(MAX_BYTES);
  let tamanho = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return dados.subarray(0, tamanho);
      if (tamanho + value.byteLength > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      dados.set(value, tamanho);
      tamanho += value.byteLength;
    }
  } finally { reader.releaseLock(); }
}

function seguro(value, tamanho = 160) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .trim().slice(0, tamanho) : '';
}

function resposta(p, nome) {
  const entrada = p.responses?.[nome];
  return seguro(entrada?.value ?? entrada);
}

function montarAviso(evento, p) {
  const inicio = Date.parse(p.startTime ?? p.start);
  if (!Number.isFinite(inicio)) return null;
  const pessoa = p.attendees?.[0] ?? {};
  const nome = resposta(p, 'name') || seguro(pessoa.name) || 'Nome não informado';
  const email = resposta(p, 'email') || seguro(pessoa.email);
  const telefone = resposta(p, 'phone') || resposta(p, 'whatsapp');
  const titulo = seguro(p.title ?? p.eventTitle);
  const referencia = seguro(p.uid, 70);
  return [EVENTOS[evento], titulo, 'Quando: ' + fuso.format(inicio) + ' (Lisboa)', 'Cliente: ' + nome,
    email && 'E-mail: ' + email, telefone && 'Telefone: ' + telefone, referencia && 'Reserva: ' + referencia,
  ].filter(Boolean).join('\n');
}

export function onRequestGet() {
  return json({ status: 'online', servico: 'agendamento' });
}

export async function onRequestPost({ request, env }) {
  const assinatura = request.headers.get('X-Cal-Signature-256') ?? '';
  if (!/^[\da-f]{64}$/i.test(assinatura)) return json({ erro: 'assinatura_invalida' }, 401);
  const segredo = env.CAL_WEBHOOK_SECRET;
  const bot = env.TELEGRAM_BOT_TOKEN;
  const chat = env.TELEGRAM_CHAT_ID;
  if (!segredo || !/^\d{7,15}:[A-Za-z0-9_-]{20,}$/.test(bot ?? '') || !/^-?\d{5,17}$/.test(chat ?? '')) {
    return json({ erro: 'agendamento_indisponivel' }, 503);
  }
  try {
    const bruto = await lerAte(request);
    if (!bruto) return json({ erro: 'corpo_invalido' }, 413);
    const chave = await crypto.subtle.importKey('raw', utf8.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const bytes = Uint8Array.from(assinatura.match(/../g), (par) => parseInt(par, 16));
    if (!await crypto.subtle.verify('HMAC', chave, bytes, bruto)) return json({ erro: 'assinatura_invalida' }, 401);
    let dados;
    try { dados = JSON.parse(new TextDecoder().decode(bruto)); }
    catch { return json({ erro: 'json_invalido' }, 400); }
    const evento = dados?.triggerEvent;
    if (!Object.hasOwn(EVENTOS, evento)) return json({ status: 'evento_ignorado' });
    const enviado = Date.parse(dados?.createdAt);
    const idade = Date.now() - enviado;
    if (!Number.isFinite(idade) || idade < -300000 || idade > 86400000) return json({ erro: 'evento_fora_do_prazo' }, 422);
    const payload = dados?.payload;
    if (!payload || typeof payload !== 'object') return json({ erro: 'reserva_invalida' }, 422);
    if (env.CAL_BOOKING_SLUG && (payload.type ?? payload.eventType?.slug) !== env.CAL_BOOKING_SLUG) {
      return json({ status: 'evento_ignorado' });
    }
    const aviso = montarAviso(evento, payload);
    if (!aviso) return json({ erro: 'reserva_invalida' }, 422);
    const resposta = await fetch('https://api.telegram.org/bot' + bot + '/sendMessage', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(7000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: aviso, link_preview_options: { is_disabled: true } }),
    });
    const confirmacao = resposta.ok ? await resposta.json() : null;
    if (!confirmacao?.ok) return json({ erro: 'telegram_sem_confirmacao' }, 502);
    return json({ status: 'avisado' });
  } catch {
    // O token passa na URL da API do Telegram. Erros de transporte ficam privados.
    return json({ erro: 'agendamento_indisponivel' }, 502);
  }
}
