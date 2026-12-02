// Avaliador visual headless dos motions (video-*.html) — sem dependências externas.
// Usa Chrome/Edge local via CDP (Node >= 22 tem WebSocket e fetch nativos).
// Uso: node motion/eval_visual.mjs
// Saída: prints em motion/_evals/ + tabela verde/vermelho no console e em _evals/relatorio.md
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, mkdir, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SAIDA = path.join(AQUI, '_evals');
const MOMENTOS = [2, 15, 30, 45];
const LARGURAS = [{ w: 390, h: 844 }, { w: 1280, h: 800 }];
const NAVEGADORES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];
const navegador = NAVEGADORES.find(existsSync);
if (!navegador) { console.error('Nenhum Chrome/Edge encontrado.'); process.exit(1); }

const espera = ms => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.id = 0; this.pendentes = new Map(); this.ouvintes = [];
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pendentes.has(m.id)) {
        const { resolve, reject } = this.pendentes.get(m.id);
        this.pendentes.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      } else if (m.method) {
        for (const o of this.ouvintes) o(m);
      }
    });
    this.ws = ws;
  }
  enviar(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pendentes.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
      setTimeout(() => { if (this.pendentes.has(id)) { this.pendentes.delete(id); reject(new Error('timeout CDP: ' + method)); } }, 20000);
    });
  }
  aoEvento(fn) { this.ouvintes.push(fn); }
}

async function conectar(porta) {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${porta}/json/version`);
      const j = await r.json();
      const ws = new WebSocket(j.webSocketDebuggerUrl);
      await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
      return new CDP(ws);
    } catch { await espera(200); }
  }
  throw new Error('navegador headless não respondeu na porta ' + porta);
}

async function avaliarArquivo(cdp, arquivo) {
  const base = path.basename(arquivo, '.html');
  const res = { arquivo: base, errosConsole: [], dur: null, cenas: null, cortes: { 390: [], 1280: [] }, prints: 0, falha: null };
  const { targetId } = await cdp.enviar('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.enviar('Target.attachToTarget', { targetId, flatten: true });
  const erros = res.errosConsole;
  cdp.aoEvento(m => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'exceção');
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  });
  try {
    await cdp.enviar('Page.enable', {}, sessionId);
    await cdp.enviar('Runtime.enable', {}, sessionId);
    for (const { w, h } of LARGURAS) {
      await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w === 390 }, sessionId);
      const carregou = new Promise(resolver => {
        const fn = m => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { resolver(); cdp.ouvintes = cdp.ouvintes.filter(o => o !== fn); } };
        cdp.aoEvento(fn);
        setTimeout(resolver, 10000);
      });
      await cdp.enviar('Page.navigate', { url: pathToFileURL(arquivo).href }, sessionId);
      await carregou;
      await espera(400);

      const estrutura = await cdp.enviar('Runtime.evaluate', {
        expression: `(() => { const cs=[...document.querySelectorAll('.cena')]; return JSON.stringify({ dur: typeof DUR!=='undefined'?DUR:Math.max(...cs.map(c=>+c.dataset.out)), cenas: cs.length }); })()`,
        returnByValue: true,
      }, sessionId);
      const e = JSON.parse(estrutura.result.value);
      res.dur = e.dur; res.cenas = e.cenas;

      const cortes = await cdp.enviar('Runtime.evaluate', {
        expression: `(() => {
          tocando = false;
          document.querySelectorAll('.cena,[data-at]').forEach(el => el.classList.add('on'));
          const ruins = [];
          for (const el of document.querySelectorAll('h1,p,.tag,.cta,.fluxo div,.hud span,.rotulo,button')) {
            const r = el.getBoundingClientRect();
            if (!r.width && !r.height) continue;
            const nome = el.tagName.toLowerCase() + (el.className ? '.' + el.className : '');
            if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) ruins.push(nome + ' fora da tela');
            else if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) ruins.push(nome + ' com texto cortado');
          }
          return JSON.stringify(ruins);
        })()`,
        returnByValue: true,
      }, sessionId);
      res.cortes[w] = JSON.parse(cortes.result.value);

      for (const t of MOMENTOS) {
        await cdp.enviar('Runtime.evaluate', { expression: `t = ${t}; pinta();` }, sessionId);
        await espera(850); // transições de .7s assentam antes do print
        const foto = await cdp.enviar('Page.captureScreenshot', { format: 'png' }, sessionId);
        await writeFile(path.join(SAIDA, `${base}_${w}_t${String(t).padStart(2, '0')}.png`), Buffer.from(foto.data, 'base64'));
        res.prints++;
      }
    }
  } catch (err) {
    res.falha = err.message;
  } finally {
    await cdp.enviar('Target.closeTarget', { targetId }).catch(() => {});
  }
  return res;
}

function linhaVerde(verde) { return verde ? '🟢' : '🔴'; }

async function main() {
  await mkdir(SAIDA, { recursive: true });
  const arquivos = (await readdir(AQUI)).filter(f => /^video-.*\.html$/.test(f)).sort().map(f => path.join(AQUI, f));
  if (!arquivos.length) { console.error('Nenhum video-*.html em ' + AQUI); process.exit(1); }

  const porta = 9300 + Math.floor(Math.random() * 500);
  const perfil = await mkdtemp(path.join(tmpdir(), 'eval-visual-'));
  const proc = spawn(navegador, [
    '--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank',
  ], { stdio: 'ignore' });

  const resultados = [];
  try {
    const cdp = await conectar(porta);
    for (const a of arquivos) resultados.push(await avaliarArquivo(cdp, a));
    try { await cdp.enviar('Browser.close'); } catch {}
  } finally {
    proc.kill();
    await rm(perfil, { recursive: true, force: true }).catch(() => {});
  }

  const cab = '| arquivo | console | duração 40–50 s | 4 cenas | 390 px | 1280 px | prints |';
  const sep = '|---|---|---|---|---|---|---|';
  const linhas = resultados.map(r => {
    const okDur = r.dur >= 40 && r.dur <= 50;
    const okCenas = r.cenas === 4;
    const ok390 = !r.falha && r.cortes[390].length === 0;
    const ok1280 = !r.falha && r.cortes[1280].length === 0;
    const okConsole = !r.falha && r.errosConsole.length === 0;
    const okPrints = r.prints === MOMENTOS.length * LARGURAS.length;
    return `| ${r.arquivo} | ${linhaVerde(okConsole)} ${r.errosConsole.length} erro(s) | ${linhaVerde(okDur)} ${r.dur ?? '?'} s | ${linhaVerde(okCenas)} ${r.cenas ?? '?'} | ${linhaVerde(ok390)} ${r.cortes[390].length} corte(s) | ${linhaVerde(ok1280)} ${r.cortes[1280].length} corte(s) | ${linhaVerde(okPrints)} ${r.prints}/8 |`;
  });
  const tabela = [cab, sep, ...linhas].join('\n');
  console.log(tabela);
  for (const r of resultados) {
    if (r.falha) console.log(`🔴 ${r.arquivo}: falha — ${r.falha}`);
    for (const w of [390, 1280]) for (const c of r.cortes[w]) console.log(`🔴 ${r.arquivo} @${w}px: ${c}`);
    for (const e of r.errosConsole) console.log(`🔴 ${r.arquivo} console: ${e}`);
  }
  const tudoVerde = resultados.every(r => !r.falha && !r.errosConsole.length && r.dur >= 40 && r.dur <= 50 && r.cenas === 4 && !r.cortes[390].length && !r.cortes[1280].length && r.prints === 8);
  await writeFile(path.join(SAIDA, 'relatorio.md'), `# Avaliação visual dos motions\n\nData: ${new Date().toISOString()}\nNavegador: ${navegador}\n\n${tabela}\n\nResultado geral: ${tudoVerde ? '🟢 tudo verde' : '🔴 há vermelhos'}\n`);
  process.exit(tudoVerde ? 0 : 1);
}

main().catch(e => { console.error('Falha geral:', e.message); process.exit(1); });
