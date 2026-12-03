// Polimento 009 (Qwen Code) sobre a fonte do 007.
// Toda a animação é função determinística de t (o render busca quadro a quadro).
// Cortes e tempos de legenda/áudio permanecem idênticos ao piloto aprovado.
const sceneNodes = [...document.querySelectorAll('.scene')];
const screens = [...document.querySelectorAll('.screen')];
const phases = [...document.querySelectorAll('.phase')];
const dots = [...document.querySelectorAll('.step-dots span')];
const bubbles = [...document.querySelectorAll('.bubble')];
const cuts = [0, 8, 16, 24, 36, 42];
const wipeCuts = [16, 42];
const clamp = (number, low = 0, high = 1) => Math.min(high, Math.max(low, number));
const out = t => 1 - (1 - clamp(t)) ** 4;                                   // entrada suave (power4.out)
const inout = t => { t = clamp(t); return t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; }; // movimento entre estados
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const back = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }; // pop com overshoot
const pulse = (t, period) => .5 + .5 * Math.sin(t * 2 * Math.PI / period);
const press = (local, at, dur) => { const x = (local - at) / dur; return x >= 0 && x <= 1 ? 1 - .07 * Math.sin(Math.PI * x) : 1; };
const select = selector => document.querySelector(selector);
const setSheen = (el, s) => { if (el) el.style.left = (-60 + 165 * clamp(s)) + '%'; };
const glow = (el, g, base) => { if (el) el.style.boxShadow = base(g); };

const heroArt = select('.hero-art');
const blueprint = select('.blueprint');
const hookCopy = select('#hook .hero-copy');
const sparks = [...document.querySelectorAll('.sparks circle')];
const orbit = select('.hook-orbit');
const hookPointer = select('.hook-pointer');
const phoneBtn = select('.phone-btn');
const phoneSheen = select('.phone-btn .btn-sheen');
const scribble = select('.scribble .draw');
const reveal = select('.reveal');
const revealLine = select('.reveal-line .draw');
const revealBtn = select('.reveal .web-btn');
const revealSheen = select('.reveal .web-btn .btn-sheen');
const demo = select('.demo');
const guide = select('.guide .draw');
const walkPointer = select('.walk-pointer');
const targetBar = select('.service-bar.target');
const formBtn = select('#form .web-btn');
const formSheen = select('#form .web-btn .btn-sheen');
const receipt = select('.receipt');
const receiptCheck = select('.receipt-top svg');
const end = select('.end-frame');
const endCta = select('.end-cta');
const endSheen = select('.end-cta .btn-sheen');
const closingOrbits = select('.closing-orbits');
const caption = select('#caption');
const artProgress = select('#film').style;
const wipePanel = select('#wipe');
const captionCues = window.CAPTIONS || [];
let activeScene = -1;
let activePhase = -1;
let activeCaption = null;

// Vida vetorial: traços pontilhados que caminham e checagem com pop.
[orbit, closingOrbits].forEach(svg => svg && svg.querySelectorAll('ellipse').forEach(e => e.style.strokeDasharray = '10 26'));
if (receiptCheck) { receiptCheck.style.transformBox = 'fill-box'; receiptCheck.style.transformOrigin = 'center'; }
const sparkBase = [820, 700, 900, 860];

function drawFrame(segundo) {
  const t = segundo * 1.5;
  const shot = cuts.findLastIndex(cut => cut <= t);
  const local = t - cuts[shot];
  artProgress.setProperty('--route-travel', String(-t * 13));
  if (shot !== activeScene) {
    sceneNodes.forEach((element, index) => element.classList.toggle('live', index === shot));
    activeScene = shot;
  }

  // Transição por máscara: a cena que entra revela-se da esquerda para a direita (exceto a abertura).
  sceneNodes.forEach((element, index) => {
    if (index === shot && shot > 0) {
      const unveil = inout(local / .5);
      element.style.clipPath = 'inset(0 ' + (100 * (1 - unveil)) + '% 0 0)';
      element.style.transform = 'translateX(' + (28 * (1 - unveil)) + 'px)';
    } else {
      element.style.clipPath = '';
      element.style.transform = '';
    }
  });

  if (shot === 0) {
    const push = out(local / 7.9);
    const hover = out((local - 3.6) / 1.1);
    heroArt.style.transform = 'translate3d(' + (24 - 43 * push) + 'px,' + (-11 * push) + 'px,0) scale(' + (0.97 + .052 * push) + ')';
    blueprint.style.transform = 'translateX(' + (-14 * push) + 'px)';                 // parallax: fundo mais lento
    hookCopy.style.transform = 'translateY(' + (6 * push) + 'px)';
    orbit.style.transform = 'translateX(' + (30 * push) + 'px) rotate(' + (-18 + 7 * push + 2 * Math.sin(t * .35)) + 'deg)';
    orbit.style.strokeDashoffset = String(-(t * 6));
    hookPointer.style.transform = 'translate(' + (-103 * hover) + 'px,' + (-82 * hover) + 'px)';
    hookPointer.style.opacity = String(out((local - 3.1) / .55));
    const click = press(local, 4.5, .5);
    phoneBtn.style.transform = 'scale(' + click + ')';
    glow(phoneBtn, pulse(t, 2.6), g => '0 ' + (10 + 6 * g) + 'px ' + (26 + 10 * g) + 'px rgba(6,95,70,' + (.33 + .2 * g) + '),0 0 0 1px rgba(167,243,208,.2) inset');
    setSheen(phoneSheen, inout((local - 4.1) / 1.3));
    sparks.forEach((c, i) => { c.setAttribute('cy', String(sparkBase[i] - ((t * 22 + i * 55) % 260))); c.setAttribute('opacity', String(.2 + .5 * pulse(t + i, 3))); });
  } else if (shot === 1) {
    scribble.style.strokeDashoffset = String(1 - inout((local - .25) / 3.9));
    bubbles.forEach((element, index) => {
      const shown = out((local - [.02, .75, 1.5][index]) / .68);
      const float = 3 * Math.sin(t * 1.2 + index * 2);
      element.style.transform = 'translate(' + (82 * (1 - shown)) + 'px,' + (35 * (1 - shown) + float) + 'px) rotate(' + ([-7, 4, -4][index] - 8 * (1 - shown)) + 'deg)';
      element.style.opacity = String(shown);
    });
  } else if (shot === 2) {
    const settle = out(local / 1.15);
    const push = smooth(local / 7.9);
    reveal.style.transform = 'translate(' + (64 * (1 - settle) - 25 * push) + 'px,' + (36 * (1 - settle)) + 'px) rotate(' + (-10 + 4 * settle + 3 * push) + 'deg) scale(' + (.92 + .08 * settle + .035 * push) + ')';
    revealLine.style.strokeDashoffset = String(1 - inout((local - .4) / 1.9));
    glow(revealBtn, pulse(t, 2.6), g => '0 ' + (10 + 6 * g) + 'px ' + (26 + 10 * g) + 'px rgba(6,95,70,' + (.33 + .2 * g) + '),0 0 0 1px rgba(167,243,208,.2) inset');
    setSheen(revealSheen, inout((local - 1.6) / 1.6));
  } else if (shot === 3) {
    const phase = Math.min(2, Math.floor(local / 4));
    const beat = local - phase * 4;
    if (phase !== activePhase) {
      screens.forEach((element, index) => element.classList.toggle('live', index === phase));
      phases.forEach((element, index) => element.classList.toggle('live', index === phase));
      dots.forEach((element, index) => element.classList.toggle('active', index === phase));
      activePhase = phase;
    }
    const enter = out(local / .8);
    const inspect = smooth((beat - .28) / 1.65);
    const origins = [[752, 432], [683, 501], [427, 573]];
    const [x, y] = origins[phase];
    demo.style.transform = 'translateX(' + (-32 * (1 - enter)) + 'px) scale(' + (.975 + .025 * enter) + ')';
    phases[phase].style.transform = 'translateY(' + (22 * (1 - out(beat / .36))) + 'px)';
    guide.style.strokeDashoffset = String(1 - inout(local / 1.22));
    walkPointer.style.transform = 'translate(' + (x - 78 * inspect) + 'px,' + (y - 49 * inspect) + 'px)';
    walkPointer.style.opacity = String(out((beat - .1) / .35));
    if (phase === 0) targetBar.style.transform = 'scale(' + press(beat, 2, .45) + ')';
    if (phase === 2) {
      formBtn.style.transform = 'scale(' + press(beat, 2.2, .5) + ')';
      setSheen(formSheen, inout((beat - 2.3) / 1.2));
    }
  } else if (shot === 4) {
    const arrive = out(local / .92);
    receipt.style.transform = 'translateX(' + (160 * (1 - arrive)) + 'px) rotate(' + (12 - 9 * arrive) + 'deg) scale(' + (.91 + .09 * arrive) + ')';
    receipt.style.opacity = String(arrive);
    receiptCheck.style.transform = 'scale(' + back(out((local - .45) / .5)) + ')';
  } else {
    const hold = out(local / 1.1);
    end.style.transform = 'scale(' + (.95 + .05 * hold) + ')';
    const button = back(out((local - .58) / .72));
    endCta.style.transform = 'translateY(' + (26 * (1 - button)) + 'px) scale(' + (.96 + .04 * button) + ')';
    endCta.style.opacity = String(clamp(button));
    glow(endCta, pulse(t, 2.2), g => '0 ' + (14 + 8 * g) + 'px ' + (40 + 14 * g) + 'px rgba(6,78,59,' + (.4 + .22 * g) + '),0 0 0 1px rgba(255,255,255,.35) inset');
    setSheen(endSheen, (t % 3) / 3);
    closingOrbits.style.transform = 'rotate(' + (t * 1.5) + 'deg)';
    closingOrbits.style.strokeDashoffset = String(-(t * 10));
  }

  const wipe = wipeCuts.find(cut => t >= cut - .22 && t <= cut + .25);
  wipePanel.style.visibility = wipe === undefined ? 'hidden' : 'visible';
  if (wipe !== undefined) {
    const position = t <= wipe ? -105 * (1 - smooth((t - (wipe - .22)) / .22)) : 105 * smooth((t - wipe) / .25);
    wipePanel.style.transform = 'translateX(' + position + '%)';
  }

  const cue = captionCues.find(item => segundo >= item.start && segundo < item.end);
  if (cue !== activeCaption) {
    caption.classList.toggle('live', Boolean(cue));
    if (cue) caption.textContent = cue.text;
    activeCaption = cue;
  }
}

const playhead = { value: 0, get time() { return this.value; }, set time(t) { this.value = t; drawFrame(t); } };
const timeline = gsap.timeline({ paused: true });
timeline.to(playhead, { time: 32, duration: 32, ease: 'none' });
window.__timelines[select('#film').dataset.compositionId] = timeline;
window.renderFrame = t => timeline.seek(clamp(t, 0, 32), false);
drawFrame(0);
const requestedTime = new URLSearchParams(location.search).get('t');
if (requestedTime !== null) window.renderFrame(Number(requestedTime));
window.__ready = true;
