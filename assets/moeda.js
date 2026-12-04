/* Preços em R$, € ou US$ conforme o país do visitante (ou a escolha dele).
   Regra do André (03/12/2026): € = preço antigo em R$ ÷ 3; R$ = € × 6; US$ = € + 10%.
   Cada preço no HTML vem como <span data-p="BRL|EUR|USD">R$ ...</span> (gerado por ferramentas-site/precos.py). */
(function () {
  var SIMB = { BRL: 'R$', EUR: '€', USD: 'US$' };
  var IDX = { BRL: 0, EUR: 1, USD: 2 };
  var BR_TZ = /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Maceio|Araguaina|Santarem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Eirunepe|Noronha)$/;

  function detectar() {
    try { var s = localStorage.getItem('moeda'); if (SIMB[s]) return s; } catch (e) {}
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var lang = (navigator.language || '').toLowerCase();
    if (BR_TZ.test(tz)) return 'BRL';
    if (/^(Europe\/|Atlantic\/(Azores|Madeira))/.test(tz)) return 'EUR';
    if (lang === 'pt-br') return 'BRL';
    if (lang.indexOf('pt') === 0) return 'EUR';
    if (/^America\//.test(tz)) return 'USD';
    return 'USD';
  }

  function perto(x, passo, fim) { return Math.max(fim, Math.floor((x - fim) / passo + 0.5) * passo + fim); }
  // Converte um preço antigo em R$ para [R$, €, US$] pela regra do André
  function regra(antigo) {
    var x = antigo / 3, e = x < 100 ? perto(x, 10, 9) : perto(x, 100, 97);
    var y = e * 6, b = y >= 1000 ? perto(y, 100, 97) : perto(y, 10, 7);
    return [b, e, Math.floor(e * 1.1 + 0.5)];
  }

  function num(n) { return Math.round(n).toLocaleString('pt-BR'); }
  var atual = detectar();

  var Moeda = window.Moeda = {
    get cod() { return atual; },
    simbolo: function () { return SIMB[atual]; },
    fmt: function (n) { return SIMB[atual] + ' ' + num(n); },
    // mensalidade/preço antigo (R$) convertido para a moeda atual
    conv: function (antigo) { return regra(antigo)[IDX[atual]]; },
    definir: function (m, salvar) {
      if (!SIMB[m]) return;
      atual = m;
      if (salvar) { try { localStorage.setItem('moeda', m); } catch (e) {} }
      aplicar();
    }
  };

  function aplicar() {
    var i = IDX[atual], s = SIMB[atual];
    document.querySelectorAll('[data-p]').forEach(function (el) {
      var v = el.getAttribute('data-p').split('|')[i];
      el.textContent = s + ' ' + num(+v);
    });
    document.querySelectorAll('[data-simbolo]').forEach(function (el) { el.textContent = s; });
    document.querySelectorAll('[aria-label*="(R$)"],[aria-label*="(€)"],[aria-label*="(US$)"]').forEach(function (el) {
      el.setAttribute('aria-label', el.getAttribute('aria-label').replace(/\((R\$|€|US\$)\)/, '(' + s + ')'));
    });
    document.querySelectorAll('[data-moeda-sel]').forEach(function (sel) { sel.value = atual; });
    document.querySelectorAll('[data-moeda-btn]').forEach(function (b) {
      var on = b.getAttribute('data-moeda-btn') === atual;
      b.setAttribute('aria-pressed', String(on));
      b.className = 'px-3 py-1 rounded-full text-xs font-bold border ' + (on ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-300');
    });
    // recalcula as calculadoras na moeda nova
    document.querySelectorAll('form input[type=range]').forEach(function (r) { r.dispatchEvent(new Event('input', { bubbles: true })); });
    document.dispatchEvent(new CustomEvent('moeda:alterada', { detail: atual }));
  }

  function iniciar() {
    document.querySelectorAll('[data-moeda-sel]').forEach(function (sel) {
      sel.addEventListener('change', function () { Moeda.definir(sel.value, true); });
    });
    // seletor junto de cada tabela de preços
    // (04/12/2026) Sem tabela de preços no site: só aparece se alguma página voltar a ter valores [data-p].
    document.querySelectorAll('#precos h2').forEach(function (h) {
      if (!h.closest('#precos').querySelector('[data-p]')) return;
      var d = document.createElement('div');
      d.className = 'flex flex-wrap items-center gap-2 mb-4 text-xs text-slate-600';
      d.innerHTML = '<span>Ver preços em:</span>' +
        ['BRL', 'EUR', 'USD'].map(function (m) { return '<button type="button" data-moeda-btn="' + m + '">' + { BRL: '🇧🇷 R$', EUR: '🇵🇹 €', USD: '🇺🇸 US$' }[m] + '</button>'; }).join('');
      h.parentNode.insertBefore(d, h.nextSibling);
      d.addEventListener('click', function (e) { var b = e.target.closest('[data-moeda-btn]'); if (b) Moeda.definir(b.getAttribute('data-moeda-btn'), true); });
    });
    aplicar();
  }
  if (document.readyState !== 'loading') iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
