"""Aplica a regra de preços do André (03/12/2026) e marca cada preço para trocar de moeda.

€ = preço antigo em R$ ÷ 3 (arredondado para ...9 abaixo de 100 e ...97 acima);
R$ = € × 6 (arredondado para ...7 / ...97); US$ = € + 10%.
Cada preço vira <span data-p="R$|€|US$">R$ novo</span>; assets/moeda.js mostra a moeda do visitante.
Roda UMA vez sobre os preços antigos (confere que ainda não há data-p).
Uso: python ferramentas-site/precos.py
"""
import re, json, math, pathlib
RAIZ = pathlib.Path(__file__).resolve().parent.parent
PAGS = ["index.html"] + sorted(p.name for p in RAIZ.glob("solucao-*.html"))

def perto(x, passo, fim): return max(fim, math.floor((x - fim) / passo + 0.5) * passo + fim)
def regra(antigo):
    x = antigo / 3; e = perto(x, 10, 9) if x < 100 else perto(x, 100, 97)
    y = e * 6; b = perto(y, 100, 97) if y >= 1000 else perto(y, 10, 7)
    return b, e, math.floor(e * 1.1 + 0.5)
def br(n): return f"{n:,}".replace(",", ".")
def val(t): return int(t.replace(".", ""))
def span(antigo):
    b, e, u = regra(antigo); return f'<span data-p="{b}|{e}|{u}">R$ {br(b)}</span>'

def marcar(trecho):
    """Troca 'R$ 97 / 197 / 397' e 'R$ 597' por spans (cada número com o seu símbolo)."""
    def seq(m):
        nums = re.findall(r"[\d.]+", m.group(0))
        return " / ".join(span(val(n)) for n in nums)
    return re.sub(r"R\$ ?\d[\d.]*(?: / \d[\d.]*)*", seq, trecho)

TABELA = {}
def processar(nome):
    p = RAIZ / nome; s = p.read_text(encoding="utf-8")
    assert "data-p=" not in s, f"{nome}: já convertido"
    # linhas 'Portugal: ...' somem (a moeda agora troca sozinha)
    s = re.sub(r'<p class="text-xs text-slate-500 mb-2">Portugal:[^<]*</p>', "", s)
    s = re.sub(r" · Portugal € [\d. /]+(?: \(atualização\))?", "", s)
    s = re.sub(r" \(€ \d[\d.]*\)", "", s)
    # cartões de preço, mensalidades e comparações
    pads = [r'(<p class="text-2xl font-extrabold text-emerald-700">)(.*?)(</p>)',
            r'(<p class="font-bold text-slate-700">)(\+ .*?)(</p>)',
            r'(<strong>Mensalidade[^<]*</strong>)([^<]*)()',
            r'(<p class="text-sm font-extrabold text-emerald-700 mb-3">)(.*?)(</p>)',
            r'(<td>A partir de )(R\$ [\d.]+)(</td>)',
            r'(Mensalidade comparada: plano Simples \()(R\$ \d+)(/mês\))']
    for pad in pads:
        s = re.sub(pad, lambda m: m.group(1) + marcar(m.group(2)) + m.group(3), s)
    # verba de anúncio (não é preço nosso): só câmbio, R$ 6 = € 1
    s = s.replace("verba até R$ 1.500", 'verba até <span data-p="1500|250|275">R$ 1.500</span>')
    # calculadoras: moeda do visitante e mensalidade nova
    s = s.replace("new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })",
                  "{ format: function (n) { return window.Moeda ? Moeda.fmt(n) : 'R$ ' + Math.round(n).toLocaleString('pt-BR'); } }")
    s = s.replace("var vezes = perda / 147;", f"var vezes = perda / (window.Moeda ? Moeda.conv(147) : {regra(147)[0]});")
    s = s.replace("Math.ceil(49 / valor)", f"Math.ceil((window.Moeda ? Moeda.conv(49) : {regra(49)[0]}) / valor)")
    s = re.sub(r"(<label[^>]*>[^<]*?)\(R\$\)", r'\1(<span data-simbolo>R$</span>)', s)
    # JSON-LD e textos sem HTML: valor novo em R$
    def ld(m):
        b = regra(int(m.group(2)))[0]; TABELA.setdefault(nome, []).append((int(m.group(2)), b))
        return m.group(1) + str(b)
    s = re.sub(r'("minPrice": )(\d+)', ld, s)
    s = re.sub(r'("description": "a partir de )R\$ ([\d.]+)', lambda m: m.group(1) + "R$ " + br(regra(val(m.group(2)))[0]), s)
    s = s.replace("com preço “a partir de” em R$ e em € — por exemplo, site a partir de R$ 597 e atendimento IA a partir de R$ 497 + R$ 147/mês.",
                  f"com preço “a partir de” em reais, euros ou dólares, conforme o seu país — por exemplo, site a partir de R$ {br(regra(597)[0])} (€ {regra(597)[1]}) e atendimento IA a partir de R$ {br(regra(497)[0])} + R$ {regra(147)[0]}/mês (€ {regra(497)[1]} + € {regra(147)[1]}/mês). O consumo (mensagens, IA, voz) é pago à parte, a preço de custo.")
    for m in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', s, re.S): json.loads(m)
    # sobrou algum preço nosso sem marca?
    resto = re.findall(r'(?:text-emerald-700[^>]*>|Mensalidade[^<]*</strong>)[^<]*R\$ \d', s)
    assert not resto, (nome, resto[:2])
    p.write_text(s, encoding="utf-8")
    return s.count("data-p=")

if __name__ == "__main__":
    for n in PAGS: print(n, processar(n))
    print("exemplos:", [(v, regra(v)) for v in (597, 497, 147, 49, 1997, 12000)])
