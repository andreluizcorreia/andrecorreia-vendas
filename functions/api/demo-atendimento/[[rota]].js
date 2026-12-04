const destinos = new Set(["/status", "/mensagem", "/voz"]);

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const rota = url.pathname.slice("/api/demo-atendimento".length);
  const origin = request.headers.get("origin") ?? (request.method === "GET" ? url.origin : "");
  const ip = request.headers.get("cf-connecting-ip");
  if (origin !== url.origin) return new Response(null, { status: 403 });
  if (!env.DEMO_ATENDIMENTO || !ip) return Response.json({ erro: "servico_indisponivel" }, { status: 503 });
  if (!destinos.has(rota)) return new Response(null, { status: 404 });
  const headers = new Headers({ origin, "x-demo-client-ip": ip });
  for (const nome of ["content-type", "content-length", "x-demo-dono"]) {
    const valor = request.headers.get(nome);
    if (valor) headers.set(nome, valor);
  }
  try {
    return await env.DEMO_ATENDIMENTO.fetch("https://demo-interna" + rota, {
      method: request.method, headers, body: request.body,
    });
  } catch {
    return Response.json({ erro: "servico_indisponivel" }, { status: 503 });
  }
}
