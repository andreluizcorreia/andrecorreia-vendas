/* Painel de retenção de vídeos + aviso de visitas no Telegram — Worker Cloudflare + D1 (módulo vendável).
   Eventos anônimos em POST /e; painel com senha em GET /; dados em GET /api/dados.
   Avisos: 1 por visita (página, aparelho, cidade/país aproximados da Cloudflare, origem), alerta forte em
   calculadora/WhatsApp, resumo diário 21h de Brasília (cron 0 0 * * *). Anti-spam: no máx. 1 msg/min,
   o que passa disso junta em 1 mensagem. Robôs e visitas marcadas com ?sou-eu=1 não avisam.
   Segredos (PAINEL_SENHA, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID) só como secrets do Worker.
   Sem IP, nome ou telefone em lugar nenhum. */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const UA_ROBO = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|gtmetrix|uptimerobot|facebookexternalhit|whatsapp|telegrambot|preview|monitor/i;

async function token(env) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.PAINEL_SENHA || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('painel-retencao'));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function autenticado(req, env) {
  if (!env.PAINEL_SENHA) return false;
  const cookie = (req.headers.get('Cookie') || '').match(/painel=([a-f0-9]+)/);
  return !!cookie && cookie[1] === (await token(env));
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, CORS) });
}
function html(corpo, status) {
  return new Response(corpo, { status: status || 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
function ehRobo(req) {
  const ua = req.headers.get('User-Agent') || '';
  if (UA_ROBO.test(ua)) return true;
  const bm = req.cf && req.cf.botManagement;
  if (bm && (bm.verifiedBot || (typeof bm.score === 'number' && bm.score < 30))) return true;
  return false;
}
function diaBrasilia(ts) {
  return new Date(ts - 3 * 3600 * 1000).toISOString().slice(0, 10);
}
async function enviarTelegram(env, texto) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
  const r = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: texto, disable_web_page_preview: true })
  });
  return r.ok;
}
function textoAviso(e, cf) {
  const forte = e.tipo === 'calculadora' || e.tipo === 'clique_whatsapp';
  const cab = forte ? '🔥 ALERTA: ' : '👀 Visita: ';
  const onde = [cf && cf.city, cf && cf.country].filter(Boolean).join(', ') || 'local aproximado indisponível';
  const origem = e.origem ? ' · origem: ' + String(e.origem).slice(0, 80) : '';
  const pag = e.pagina ? ' · página: ' + String(e.pagina).slice(0, 60) : '';
  return cab + (e.device === 'celular' ? 'celular' : 'computador') + ' · ' + onde + pag + origem +
    (forte ? ' · ' + (e.tipo === 'calculadora' ? 'usou a calculadora' : 'clicou no WhatsApp') : '');
}
// Anti-spam: grava na fila e só envia se passou 1 min desde o último envio; o resto junta na próxima.
async function enfileiraAviso(env, texto, agora) {
  await env.DB.prepare('INSERT INTO fila (ts, texto) VALUES (?,?)').bind(agora, texto).run();
  await flushFila(env, agora);
}
async function flushFila(env, agora) {
  const meta = await env.DB.prepare("SELECT valor FROM meta WHERE chave='ultimo_aviso'").all();
  const ultimo = meta.results && meta.results[0] ? +meta.results[0].valor : 0;
  if (agora - ultimo < 60000) return;
  const filas = await env.DB.prepare('SELECT id, texto FROM fila ORDER BY ts').all();
  if (!filas.results || !filas.results.length) return;
  const textos = filas.results.map(r => r.texto);
  const msg = textos.length === 1 ? textos[0] : '📦 ' + textos.length + ' avisos no último minuto:\n' + textos.join('\n');
  const ok = await enviarTelegram(env, msg);
  if (ok) {
    await env.DB.batch(filas.results.map(r => env.DB.prepare('DELETE FROM fila WHERE id=?').bind(r.id)));
    await env.DB.prepare("INSERT INTO meta (chave, valor) VALUES ('ultimo_aviso', ?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(String(agora)).run();
  }
}
async function resumoDiario(env, agora) {
  const dia = diaBrasilia(agora - 24 * 3600 * 1000);
  const ini = Date.parse(dia + 'T03:00:00Z'), fim = ini + 24 * 3600 * 1000;
  const vis = await env.DB.prepare("SELECT COUNT(*) AS n FROM eventos WHERE tipo='visita' AND ts>=? AND ts<?").bind(ini, fim).all();
  const vids = await env.DB.prepare("SELECT video, COUNT(DISTINCT sid) AS n FROM eventos WHERE tipo='segundo' AND ts>=? AND ts<? GROUP BY video ORDER BY n DESC LIMIT 3").bind(ini, fim).all();
  const calcs = await env.DB.prepare("SELECT COUNT(*) AS n FROM eventos WHERE tipo='calculadora' AND ts>=? AND ts<?").bind(ini, fim).all();
  const whats = await env.DB.prepare("SELECT COUNT(*) AS n FROM eventos WHERE tipo='clique_whatsapp' AND ts>=? AND ts<?").bind(ini, fim).all();
  const nvis = vis.results[0].n, ncal = calcs.results[0].n, nwa = whats.results[0].n;
  const tops = (vids.results || []).map(r => r.video + ' (' + r.n + ')').join(', ') || 'nenhum';
  await enviarTelegram(env, '📊 Resumo de ' + dia + ' (Brasília): ' + nvis + ' visitas · vídeos mais vistos: ' + tops + ' · calculadoras: ' + ncal + ' · cliques WhatsApp: ' + nwa);
}

const LOGIN = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Painel de retenção</title>
<style>body{font:15px/1.5 system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:grid;place-items:center;min-height:100vh;margin:0}form{background:#1e293b;padding:2rem;border-radius:1rem;display:grid;gap:1rem;min-width:260px}input{padding:.6rem .8rem;border-radius:.5rem;border:1px solid #475569;background:#0f172a;color:#e2e8f0}button{padding:.6rem;border:0;border-radius:.5rem;background:#10b981;color:#fff;font-weight:700;cursor:pointer}</style></head>
<body><form method="post" action="/entrar"><strong>Painel de retenção dos vídeos</strong><label>Senha<input type="password" name="senha" autocomplete="current-password" required></label><button>Entrar</button></form></body></html>`;

const PANEL = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Painel de retenção</title>
<style>body{font:14px/1.5 system-ui,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:1.5rem}h1{font-size:1.3rem}select{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:.5rem;padding:.4rem .6rem;margin-right:.5rem}table{border-collapse:collapse;width:100%;margin-top:1rem}td,th{border-bottom:1px solid #334155;padding:.45rem .6rem;text-align:left}svg{width:100%;height:260px;background:#1e293b;border-radius:.75rem;margin-top:1rem}.queda{fill:#f87171}.curva{fill:none;stroke:#34d399;stroke-width:2}.eixo{stroke:#475569;stroke-width:1}text{fill:#94a3b8;font:10px system-ui}</style></head>
<body><h1>Retenção segundo a segundo</h1>
<div><select id="video"></select><select id="dia"><option value="">todos os dias</option></select><select id="device"><option value="">celular + computador</option><option value="celular">celular</option><option value="computador">computador</option></select></div>
<svg id="grafico" viewBox="0 0 800 260" preserveAspectRatio="none"></svg>
<p id="resumo"></p><table id="tabela"></table>
<script>
var DADOS=null;
function carrega(){fetch('/api/dados').then(r=>r.json()).then(d=>{DADOS=d;var sv=document.getElementById('video');sv.innerHTML=Object.keys(d.curvas).sort().map(v=>'<option>'+v+'</option>').join('');var sd=document.getElementById('dia');d.dias.forEach(x=>{var o=document.createElement('option');o.textContent=x;sd.appendChild(o)});pinta()}).catch(()=>{document.getElementById('resumo').textContent='sessão expirada; recarregue e entre de novo'})}
function pinta(){if(!DADOS)return;var v=document.getElementById('video').value,dia=document.getElementById('dia').value,dev=document.getElementById('device').value;
var serie=(DADOS.curvas[v]||[]).filter(p=>(!dia||p.dia===dia)&&(!dev||p.device===dev));
var porSeg={};serie.forEach(p=>{porSeg[p.s]=porSeg[p.s]||{a:0,q:0};porSeg[p.s].a+=p.alcancaram;porSeg[p.s].q+=p.desistiram});
var segs=Object.keys(porSeg).map(Number).sort((a,b)=>a-b);var max=Math.max(1,...segs.map(s=>porSeg[s].a));
var svg=document.getElementById('grafico');var W=800,H=260;
var pts=segs.map(s=>[40+(s/Math.max(1,segs[segs.length-1]||1))*(W-60),H-30-(porSeg[s].a/max)*(H-60)]);
var maior=0,ms=null;segs.forEach(s=>{if(porSeg[s].q>maior){maior=porSeg[s].q;ms=s}});
var linha=pts.map(p=>p.join(',')).join(' ');
svg.innerHTML='<line class="eixo" x1="40" y1="'+(H-30)+'" x2="'+(W-20)+'" y2="'+(H-30)+'"/><polyline class="curva" points="'+linha+'"/>'+
 (ms!=null&&maior>0?'<circle class="queda" cx="'+(40+(ms/Math.max(1,segs[segs.length-1]||1))*(W-60))+'" cy="'+(H-30-(porSeg[ms].a/max)*(H-60))+'" r="5"/><text x="'+(40+(ms/Math.max(1,segs[segs.length-1]||1))*(W-60))+ '" y="'+(H-30-(porSeg[ms].a/max)*(H-60)-10)+'">maior queda: '+ms+'s ('+maior+')</text>':'')+
 '<text x="40" y="'+(H-10)+'">0s</text><text x="'+(W-60)+'" y="'+(H-10)+'">'+(segs[segs.length-1]||0)+'s</text><text x="8" y="20">'+max+'</text>';
var t=DADOS.totais[v]||{};document.getElementById('resumo').textContent='Terminaram: '+(t.fim||0)+' · Viram de novo: '+(t.replay||0)+' · Ligaram som: '+(t.som||0)+' · Cliques WhatsApp: '+(t.whatsapp||0);
var rows=Object.keys(DADOS.totais).sort().map(k=>{var x=DADOS.totais[k];return '<tr><td>'+k+'</td><td>'+(x.fim||0)+'</td><td>'+(x.replay||0)+'</td><td>'+(x.som||0)+'</td><td>'+(x.whatsapp||0)+'</td></tr>'}).join('');
document.getElementById('tabela').innerHTML='<tr><th>vídeo</th><th>terminaram</th><th>replay</th><th>som</th><th>whatsapp</th></tr>'+rows}
['video','dia','device'].forEach(id=>document.getElementById(id).addEventListener('change',pinta));
carrega();
</script></body></html>`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method === 'POST' && url.pathname === '/e') {
      let corpo = null;
      try { corpo = await req.json(); } catch (e) { return new Response(null, { status: 204, headers: CORS }); }
      if (!corpo || !Array.isArray(corpo.eventos)) return new Response(null, { status: 204, headers: CORS });
      const robo = ehRobo(req);
      const cf = req.cf || {};
      const agora = Date.now();
      const stmt = env.DB.prepare('INSERT INTO eventos (sid, video, segundo, tipo, device, dia, ts, cidade, pais, origem, pagina) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
      const lote = [];
      for (const e of corpo.eventos.slice(0, 500)) {
        const tipo = String(e.tipo || '').slice(0, 20);
        const dono = e.dono === 1 || e.dono === '1';
        if (robo || dono) continue; // robôs e as visitas do André não avisam nem entram
        lote.push(stmt.bind(
          String(e.sid || '').slice(0, 40), String(e.video || '').slice(0, 40),
          Math.max(0, Math.min(7200, e.segundo | 0)), tipo,
          e.device === 'celular' ? 'celular' : 'computador',
          diaBrasilia(e.ts || agora), e.ts || agora,
          String(cf.city || '').slice(0, 60), String(cf.country || '').slice(0, 4),
          String(e.origem || '').slice(0, 120), String(e.pagina || '').slice(0, 80)));
        if (tipo === 'visita' || tipo === 'calculadora' || tipo === 'clique_whatsapp') {
          await enfileiraAviso(env, textoAviso(e, cf), agora);
        }
      }
      if (lote.length) await env.DB.batch(lote);
      return new Response(null, { status: 204, headers: CORS });
    }
    if (req.method === 'POST' && url.pathname === '/entrar') {
      const f = await req.formData();
      if (env.PAINEL_SENHA && f.get('senha') === env.PAINEL_SENHA) {
        return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': 'painel=' + (await token(env)) + '; HttpOnly; SameSite=Lax; Path=/' } });
      }
      return html(LOGIN, 401);
    }
    if (url.pathname === '/api/dados') {
      if (!(await autenticado(req, env))) return json({ erro: 'nao autenticado' }, 401);
      const curvas = await env.DB.prepare(
        "SELECT video, segundo AS s, dia, device, COUNT(DISTINCT sid) AS alcancaram, 0 AS desistiram FROM eventos WHERE tipo='segundo' GROUP BY video, segundo, dia, device").all();
      const quedas = await env.DB.prepare(
        "SELECT video, segundo AS s, dia, device, COUNT(DISTINCT sid) AS desistiram FROM eventos WHERE tipo IN ('pausa','rolou','saida_aba') GROUP BY video, segundo, dia, device").all();
      const mapa = {};
      (curvas.results || []).forEach(r => { (mapa[r.video] = mapa[r.video] || []).push({ s: r.s, dia: r.dia, device: r.device, alcancaram: r.alcancaram, desistiram: 0 }); });
      (quedas.results || []).forEach(r => { (mapa[r.video] = mapa[r.video] || []).push({ s: r.s, dia: r.dia, device: r.device, alcancaram: 0, desistiram: r.desistiram }); });
      const tot = await env.DB.prepare(
        "SELECT video, tipo, COUNT(DISTINCT sid) AS n FROM eventos WHERE tipo IN ('fim','replay','som_on','clique_whatsapp') GROUP BY video, tipo").all();
      const totais = {};
      (tot.results || []).forEach(r => {
        const t = totais[r.video] = totais[r.video] || {};
        if (r.tipo === 'fim') t.fim = r.n; else if (r.tipo === 'replay') t.replay = r.n;
        else if (r.tipo === 'som_on') t.som = r.n; else t.whatsapp = r.n;
      });
      const dias = await env.DB.prepare('SELECT DISTINCT dia FROM eventos ORDER BY dia').all();
      return json({ curvas: mapa, totais: totais, dias: (dias.results || []).map(r => r.dia) });
    }
    if (!(await autenticado(req, env))) return html(LOGIN);
    return html(PANEL);
  },
  async scheduled(event, env, ctx) {
    const agora = Date.now();
    if (event.cron === '0 0 * * *') ctx.waitUntil(resumoDiario(env, agora));
    else ctx.waitUntil(flushFila(env, agora));
  }
};
