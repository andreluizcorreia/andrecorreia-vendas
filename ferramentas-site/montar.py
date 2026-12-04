"""Monta o MESMO topo, rodapé e chat em todas as páginas públicas do site.

Fonte única: partes/topo.html e partes/rodape.html. Cada página tem marcadores
<!-- TOPO:INICIO --> ... <!-- TOPO:FIM --> e <!-- RODAPE:INICIO --> ... <!-- RODAPE:FIM -->.
Na 1ª execução (--extrair), cria as partes a partir do index.html e põe os marcadores.
Uso: python ferramentas-site/montar.py [--extrair]
"""
import re, sys, pathlib
RAIZ = pathlib.Path(__file__).resolve().parent.parent
PARTES = RAIZ / "partes"
PAGINAS = ["index.html", "calculadoras.html", "politica-de-privacidade.html", "termos-de-uso.html", "sitemap.html"] + \
          sorted(p.name for p in RAIZ.glob("solucao-*.html"))
BLOG = "https://andrecorreia01.com.br"
CABECA = ('  <link rel="stylesheet" href="/imperio-chat.css">\n'
          '  <script src="/assets/site.js" defer></script>\n'
          '  <script src="/imperio-chat.js" defer></script>\n')

def ler(p): return p.read_text(encoding="utf-8")
def gravar(p, s): p.write_text(s, encoding="utf-8")

def extrair():
    s = ler(RAIZ / "index.html")
    ini = s.index("  <!-- BARRA DE TOPO AVISO DISPONIBILIDADE -->")
    fim = s.index("</header>", ini) + len("</header>")
    topo = s[ini:fim]
    # correções do topo
    topo = topo.replace('</span>\n              <a href="solucao-dados.html"', '</span></a>\n              <a href="solucao-dados.html"')
    topo = topo.replace("Banco de dados & Painéis</span></a></a>", "Banco de dados & Painéis</span></a>")
    topo = topo.replace('<a href="solucao-dados.html" class="block p-2.5 rounded-xl hover:bg-emerald-50 transition-colors"><span class="block text-xs font-bold text-slate-900">10. Banco de dados & Painéis</span></a>\n          </div>\n        </div>\n        <a href="#como-funciona"',
                        '<a href="calculadoras.html#calc-10" class="block p-2.5 rounded-xl hover:bg-emerald-50 transition-colors"><span class="block text-xs font-bold text-slate-900">10. Banco de dados & Painéis</span></a>\n          </div>\n        </div>\n        <a href="#como-funciona"', 1)
    topo = topo.replace('<a href="solucao-dados.html" class="block py-2 px-3 rounded-lg hover:bg-emerald-50 text-sm font-semibold text-slate-700">10. Banco de dados & Painéis</a>\n        </div>\n        <a href="#como-funciona"',
                        '<a href="calculadoras.html#calc-10" class="block py-2 px-3 rounded-lg hover:bg-emerald-50 text-sm font-semibold text-slate-700">10. Banco de dados & Painéis</a>\n        </div>\n        <a href="#como-funciona"', 1)
    topo = topo.replace('href="#como-funciona"', 'href="index.html#como-funciona"').replace('href="#sobre"', 'href="index.html#sobre"')
    topo = topo.replace('href="blog.html"', f'href="{BLOG}" target="_blank" rel="noopener"')
    topo = re.sub(r'(<div class="flex items-center gap-2\.5 sm:gap-3 min-w-0">)', r'<a href="index.html" class="flex items-center gap-2.5 sm:gap-3 min-w-0" aria-label="André Correia — início">', topo, count=1)
    topo = topo.replace('</span>\n        </div>\n      </div>\n      \n      <nav', '</span>\n        </div>\n      </a>\n      \n      <nav', 1)
    assert topo.count("<a ") == topo.count("</a>"), (topo.count("<a "), topo.count("</a>"))
    ri = s.index("  <footer"); rf = s.index("</footer>", ri) + len("</footer>")
    rod = s[ri:rf]
    rod = re.sub(r'<!-- Coluna 3: Blog & Dicas para Negócios -->.*?</ul>\s*</div>',
        '<!-- Coluna 3: Blog -->\n        <div>\n          <h4 class="text-xs font-bold uppercase tracking-widest text-white mb-4">Blog &amp; Recursos</h4>\n'
        '          <ul class="space-y-3 text-xs text-slate-400">\n'
        f'            <li><a href="{BLOG}" target="_blank" rel="noopener" class="hover:text-emerald-400 transition-colors"><span class="text-white font-medium block mb-0.5">Blog do André Correia</span><span class="text-[10px] text-emerald-400 font-semibold">Ler artigos →</span></a></li>\n'
        '            <li><a href="calculadoras.html" class="hover:text-emerald-400 transition-colors"><span class="text-white font-medium block mb-0.5">Calculadoras</span><span class="text-[10px] text-emerald-400 font-semibold">Fazer a conta →</span></a></li>\n'
        '          </ul>\n        </div>', rod, count=1, flags=re.S)
    rod = rod.replace('href="#servicos"', 'href="index.html#servicos"').replace('href="#demonstracao"', 'href="calculadoras.html"').replace('>Simulador<', '>Calculadoras<')
    rod = rod.replace('href="blog.html"', f'href="{BLOG}" target="_blank" rel="noopener"')
    rod = rod.replace('href="https://wa.me/351933303995" target="_blank" class=', 'href="https://wa.me/351933303995" target="_blank" rel="noopener" class=')
    assert "#blog" not in rod
    PARTES.mkdir(exist_ok=True)
    gravar(PARTES / "topo.html", topo + "\n"); gravar(PARTES / "rodape.html", rod + "\n")
    # marcadores no index
    s = s[:ini] + "<!-- TOPO:INICIO -->\n<!-- TOPO:FIM -->" + s[fim:]
    ri = s.index("  <footer"); rf = s.index("</footer>", ri) + len("</footer>")
    s = s[:ri] + "<!-- RODAPE:INICIO -->\n<!-- RODAPE:FIM -->" + s[rf:]
    # menus agora vêm do assets/site.js
    s = re.sub(r'\s*<script>\s*// Menu de navegação do celular.*?</script>', '', s, count=1, flags=re.S)
    s = re.sub(r'\s*<script>\s*// Menus suspensos acessíveis.*?</script>', '', s, count=1, flags=re.S)
    s = re.sub(r'\s*<!-- =+ -->\s*<!-- WIDGET NATIVO FLUTUANTE OFICIAL DIFY\.AI\s*-->\s*<!-- =+ -->\s*<link rel="stylesheet" href="/imperio-chat\.css">\s*<script src="/imperio-chat\.js" defer></script>', '', s, count=1)
    assert "imperio-chat.js" not in s
    # seção do blog de exemplo sai da home
    s = re.sub(r'\s*<section id="blog".*?</section>', '', s, count=1, flags=re.S)
    gravar(RAIZ / "index.html", s)
    # demais páginas: troca o header/footer próprios por marcadores
    for nome in PAGINAS[1:]:
        p = RAIZ / nome; t = ler(p)
        if "<!-- TOPO:INICIO -->" not in t:
            t = re.sub(r'\s*<header\b.*?</header>', '\n<!-- TOPO:INICIO -->\n<!-- TOPO:FIM -->', t, count=1, flags=re.S)
            t = re.sub(r'\s*<footer\b.*?</footer>', '\n<!-- RODAPE:INICIO -->\n<!-- RODAPE:FIM -->', t, count=1, flags=re.S)
        gravar(p, t)

def montar():
    topo, rod = ler(PARTES / "topo.html"), ler(PARTES / "rodape.html")
    for nome in PAGINAS:
        p = RAIZ / nome; t = ler(p)
        assert "<!-- TOPO:INICIO -->" in t and "<!-- RODAPE:INICIO -->" in t, nome
        t = re.sub(r"<!-- TOPO:INICIO -->.*?<!-- TOPO:FIM -->", lambda m: "<!-- TOPO:INICIO -->\n" + topo + "<!-- TOPO:FIM -->", t, flags=re.S)
        t = re.sub(r"<!-- RODAPE:INICIO -->.*?<!-- RODAPE:FIM -->", lambda m: "<!-- RODAPE:INICIO -->\n" + rod + "<!-- RODAPE:FIM -->", t, flags=re.S)
        if "/assets/site.js" not in t:
            t = t.replace("</head>", CABECA + "</head>", 1)
        if "/assets/moeda.js" not in t:
            t = t.replace("</head>", '  <script src="/assets/moeda.js" defer></script>\n</head>', 1)
        if "painel-retencao/retencao.js" not in t:
            t = t.replace("</body>", '  <script>window.RETENCAO_URL = "https://imperio-retencao.andreluizlimacorreia.workers.dev";</script>\n  <script src="painel-retencao/retencao.js" defer></script>\n</body>', 1)
        assert t.count("<header class=\"sticky") == 1 and t.count("<footer") == 1, (nome, t.count("<header"), t.count("<footer"))
        gravar(p, t)
    print("montadas:", len(PAGINAS), "páginas")

if __name__ == "__main__":
    if "--extrair" in sys.argv: extrair()
    montar()
