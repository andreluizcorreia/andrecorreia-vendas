"""Divide o Atendimento IA em 3 páginas (decisão do André, 04/12/2026):
- solucao-atendimento.html            -> porta (vitrine) para as duas
- solucao-atendimento-mensagens.html  -> WhatsApp, Instagram, Facebook, Telegram e comentários do YouTube (conteúdo antigo + chat de teste)
- solucao-atendente-voz.html          -> atendente de voz (telefone) com a demo de ligação e 10 negócios
Roda uma vez sobre a versão original (guarda cópia em partes/solucao-atendimento.original.html).
Depois: python ferramentas-site/montar.py  (topo e rodapé iguais em todas).
"""
import json, re, pathlib, html as H
RAIZ = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://agencia.andrecorreia01.com.br/"
WA = "https://wa.me/351933303995?text="
ORIG = RAIZ / "partes" / "solucao-atendimento.original.html"
if not ORIG.exists():
    ORIG.write_text((RAIZ / "solucao-atendimento.html").read_text(encoding="utf-8"), encoding="utf-8")
A = ORIG.read_text(encoding="utf-8")

def wa(msg):
    from urllib.parse import quote
    return WA + quote(msg)

def secao(id_):
    m = re.search(r'\n  <section id="' + id_ + r'".*?\n  </section>\n', A, flags=re.S)
    assert m, id_
    return m.group(0)

cabeca, resto = A.split("<body", 1)
topo = re.search(r"<!-- TOPO:INICIO -->.*?<!-- TOPO:FIM -->", A, flags=re.S).group(0)
rodape = A[A.index("<!-- RODAPE:INICIO -->"):]

def head(titulo, desc, slug, servico, faq=None, css=None, js=None):
    h = cabeca
    h = re.sub(r"<title>.*?</title>", f"<title>{H.escape(titulo)}</title>", h, count=1)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{H.escape(desc)}">', h, count=1)
    h = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{H.escape(titulo)}">', h, count=1)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{H.escape(desc)}">', h, count=1)
    h = h.replace(BASE + "solucao-atendimento.html", BASE + slug)
    ld = {"@context": "https://schema.org", "@type": "Service", "name": servico, "serviceType": servico,
          "provider": {"@type": "ProfessionalService", "name": "André Correia — Soluções Digitais & IA", "url": BASE},
          "areaServed": [{"@type": "Country", "name": "Brasil"}, {"@type": "Country", "name": "Portugal"}], "url": BASE + slug}
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>", h, count=1, flags=re.S)
    if faq is None:
        h = re.sub(r'\s*<script type="application/ld\+json" id="faq-ld">.*?</script>', "", h, count=1, flags=re.S)
    elif faq != "manter":
        f = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": p, "acceptedAnswer": {"@type": "Answer", "text": r}} for p, r in faq]}
        h = re.sub(r'<script type="application/ld\+json" id="faq-ld">.*?</script>', lambda m: '<script type="application/ld+json" id="faq-ld">' + json.dumps(f, ensure_ascii=False) + "</script>", h, count=1, flags=re.S)
    if css is not None:
        h = h.replace('  <link rel="stylesheet" href="/assets/demo-atendimento.css">\n', css)
    if js is not None:
        h = h.replace('  <script src="/assets/demo-atendimento.js" type="module"></script>\n', js)
    return h

def pagina(h, main):
    return h + '<body class="bg-white text-slate-800 antialiased">\n' + topo + "\n  <main>\n" + main + "\n  </main>\n" + rodape

def faq_html(itens, titulo):
    li = "".join(f'<details class="p-4 rounded-2xl bg-white border border-slate-200"><summary class="font-bold text-slate-900 cursor-pointer">{p}</summary><p class="text-sm text-slate-700 mt-2">{r}</p></details>' for p, r in itens)
    return f'''
  <section id="faq" class="py-16 bg-slate-50 border-b border-slate-200/80">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">{titulo}</h2>
      <div class="grid gap-3">{li}</div>
    </div>
  </section>
'''

def lista(itens, ok=True):
    sim = '<span class="text-emerald-600 font-bold">✓</span>' if ok else '<span class="text-red-500 font-bold">✕</span>'
    return "".join(f'<li class="flex gap-2">{sim}<span>{t}</span></li>' for t in itens)

def cartoes(itens):
    return "".join(f'<div class="p-5 rounded-2xl bg-white border border-slate-200"><h3 class="font-bold text-slate-900 mb-1">{t}</h3><p>{d}</p></div>' for t, d in itens)

def final(titulo, texto, botao, msg):
    return f'''
  <section class="py-16 bg-slate-900 text-white">
    <div class="max-w-3xl mx-auto px-4 sm:px-6 text-center">
      <h2 class="text-2xl sm:text-3xl font-extrabold mb-4">{titulo}</h2>
      <p class="text-slate-300 mb-8">{texto}</p>
      <a href="{wa(msg)}" target="_blank" rel="noopener" class="inline-block px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold">{botao}</a>
    </div>
  </section>'''

CALLRAIL = '<a class="text-blue-600 underline underline-offset-2" href="https://www.callrail.com/blog/missed-calls-cost-businesses-more-than-ever" target="_blank" rel="noopener">CallRail 2025, EUA</a>'
OPINION = '<a class="text-blue-600 underline underline-offset-2" href="https://www.agendor.com.br/blog/whatsapp-brasil/" target="_blank" rel="noopener">Opinion Box 2025</a>'
AIACT = '<a class="text-blue-600 underline underline-offset-2" href="https://digital.gov.pt/en/noticias/novas-regras-de-transparencia-ia" target="_blank" rel="noopener">digital.gov.pt</a>'

# ---------------------------------------------------------------- 1) MENSAGENS
m = A
m = m.replace(cabeca, head("Atendimento automático no WhatsApp, Instagram e Facebook com IA",
    "A IA responde na hora no WhatsApp, Instagram, Facebook, Telegram e comentários do YouTube, agenda e chama você quando precisa. Teste a conversa agora.",
    "solucao-atendimento-mensagens.html", "Atendimento por mensagens com IA — WhatsApp, Instagram, Facebook, Telegram e YouTube", faq="manter"), 1)
m = m.replace("Solução 03 · Atendimento IA — WhatsApp, Instagram, Facebook e voz", "Solução 03 · Atendimento IA por mensagens", 1)
m = m.replace('data-termos="WhatsApp | Mensagens | Atendimento por voz"><span class="sr-only">WhatsApp, Mensagens e Atendimento por voz</span>',
              'data-termos="WhatsApp | Instagram | Facebook | Telegram"><span class="sr-only">WhatsApp, Instagram, Facebook e Telegram</span>', 1)
m = m.replace("responde no WhatsApp, no Instagram, no Facebook e no telefone.",
              "responde no WhatsApp, no Instagram, no Facebook, no Telegram e nos comentários do YouTube.", 1)
porta = ('\n  <div class="bg-emerald-50 border-b border-emerald-200"><div class="max-w-4xl mx-auto px-4 sm:px-6 py-3 text-sm text-emerald-900 flex flex-wrap gap-2 items-center">'
         '<a href="solucao-atendimento.html" class="font-bold underline underline-offset-4">Atendimento IA</a><span aria-hidden="true">›</span><strong>Mensagens</strong>'
         '<span class="text-emerald-700" aria-hidden="true">·</span><span>Seu cliente prefere ligar?</span> <a href="solucao-atendente-voz.html" class="font-bold underline underline-offset-4">Veja o Atendente de voz →</a></div></div>\n')
m = m.replace("  <main>\n", "  <main>\n" + porta, 1)
m = re.sub(r'\s*<button type="button" class="demo-voz" data-voz hidden>Falar com a atendente agora</button>',
           '\n        <p class="demo-nota"><a href="solucao-atendente-voz.html#demo-voz" class="font-bold underline underline-offset-4">Quer ouvir a atendente falando? Faça a ligação de teste →</a></p>', m, count=1)
m = m.replace('<p class="demo-nota">Demonstração. A voz aqui é mais simples que a do atendente real que entregamos.</p>',
              '<p class="demo-nota">Demonstração com respostas por escrito. O botão “Ouvir resposta” usa a voz do seu aparelho.</p>', 1)
m = m.replace("O atendente de voz do plano Completo resolve isso.", 'O <a class="text-blue-600 font-bold underline underline-offset-4" href="solucao-atendente-voz.html">Atendente de voz</a> resolve isso.', 1)
(RAIZ / "solucao-atendimento-mensagens.html").write_text(m, encoding="utf-8")

# ---------------------------------------------------------------- 2) VOZ
NEG = [("clinica", "🩺 Clínica", "Clínica Horizonte"), ("odonto", "🦷 Dentista", "Sorriso Pleno Odontologia"),
       ("salao", "💇 Salão e barbearia", "Studio Bella"), ("oficina", "🔧 Oficina", "Auto Center Rota"),
       ("restaurante", "🍝 Restaurante", "Cantina Bom Garfo"), ("imobiliaria", "🏠 Imobiliária", "Lar Certo Imóveis"),
       ("advocacia", "⚖️ Advocacia", "Martins & Rocha Advocacia"), ("academia", "🏋️ Academia", "Pulso Academia"),
       ("petshop", "🐾 Pet shop e veterinária", "Patas & Cia Veterinária"), ("reformas", "🧱 Reformas", "Prumo Reformas")]
chips = "".join(f'<label><input type="radio" name="voz-negocio" value="{v}" data-nome="{H.escape(n)}"{" checked" if i == 0 else ""}><span>{r}</span></label>' for i, (v, r, n) in enumerate(NEG))
FAQV = [
 ("Dá para perceber que é uma IA?", "A voz é natural e a conversa flui, mas a atendente sempre se apresenta como assistente virtual. Na União Europeia isso é obrigatório desde 2026 e, no Brasil, é a forma honesta de começar."),
 ("Preciso trocar o número da empresa?", "Na maioria dos casos, não. Ligamos o desvio de chamadas da sua operadora: quando ninguém atende, está ocupado ou é fora do horário, a ligação passa para a atendente."),
 ("E se o cliente quiser falar com uma pessoa?", "Ela anota o motivo, avisa a sua equipe na hora com o resumo e, se você quiser, transfere a ligação para o número que você escolher."),
 ("As ligações ficam gravadas?", "Só se você quiser e com aviso ao cliente no começo da ligação. Você pode ficar só com o resumo escrito."),
 ("Ela marca horário de verdade?", "Sim, quando ligamos à sua agenda: ela consulta os horários livres, marca e manda a confirmação por WhatsApp ou SMS. Na demonstração deste site, nada é marcado."),
 ("Funciona no Brasil e em Portugal?", "Sim, com número local de cada país. A voz fala português do Brasil e pode ser ajustada para outros idiomas."),
 ("Quanto custa?", "Depende do volume de ligações e das integrações. Fazemos o orçamento sob medida pelo WhatsApp, sem tabela genérica."),
]
v_main = f'''
  <div class="bg-emerald-50 border-b border-emerald-200"><div class="max-w-4xl mx-auto px-4 sm:px-6 py-3 text-sm text-emerald-900 flex flex-wrap gap-2 items-center"><a href="solucao-atendimento.html" class="font-bold underline underline-offset-4">Atendimento IA</a><span aria-hidden="true">›</span><strong>Voz</strong><span class="text-emerald-700" aria-hidden="true">·</span><span>Seu cliente prefere escrever?</span> <a href="solucao-atendimento-mensagens.html" class="font-bold underline underline-offset-4">Veja o atendimento por mensagens →</a></div></div>

  <section class="py-16 bg-slate-50 border-b border-slate-200/80">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      <span class="text-xs font-extrabold px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full">Solução 03 · Atendente de voz com IA</span>
      <div class="agency-heading-solution"><h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4 leading-tight agency-heading">Telefone tocando e ninguém atende? A atendente de voz atende, entende e marca. A qualquer hora.</h1><div class="agency-heading-line"><span class="agency-rotator" data-rotator data-termos="Clínicas | Oficinas | Restaurantes | Imobiliárias | Salões"><span class="sr-only">Clínicas, Oficinas, Restaurantes, Imobiliárias, Salões</span><span class="agency-rotator-word" aria-hidden="true">Clínicas</span></span></div></div>
      <p class="text-slate-600 mt-4 text-lg">Uma IA (inteligência artificial: um programa que entende e fala como gente) atende as ligações do seu negócio com voz natural. Ela tira dúvidas, faz as perguntas certas, marca na sua agenda e avisa você quando o assunto pede uma pessoa. <strong>Faça uma ligação de teste agora, aqui na página.</strong></p>
      <div class="mt-6 flex flex-wrap gap-3">
        <a href="#demo-voz" class="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold">Ligar para a atendente agora</a>
        <a href="{wa("Olá André! Quero ouvir a atendente de voz com o nome do meu negócio.")}" target="_blank" rel="noopener" class="px-6 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold">Quero ouvir com o meu negócio</a>
      </div>
      <div class="grid sm:grid-cols-2 gap-3 mt-8">
        <div class="p-4 rounded-2xl bg-white border border-slate-200"><p class="text-3xl font-extrabold text-emerald-700">78%</p><p class="text-sm text-slate-700 mt-1">dos consumidores já desistiram de uma empresa porque ninguém atendeu o telefone.</p><p class="text-[11px] text-slate-500 mt-2">Fonte: {CALLRAIL}</p></div>
        <div class="p-4 rounded-2xl bg-white border border-slate-200"><p class="text-3xl font-extrabold text-emerald-700">24 h</p><p class="text-sm text-slate-700 mt-1">por dia, inclusive fim de semana e feriado. Sem fila, sem “tecle 1”, sem música de espera.</p></div>
      </div>
    </div>
  </section>

  <section id="demo-voz" class="py-16 bg-white border-b border-slate-200/80" aria-labelledby="voz-titulo">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 voz-demo">
      <div>
        <h2 id="voz-titulo" class="text-2xl sm:text-3xl font-extrabold text-slate-900">Ligue para a atendente agora</h2>
        <p class="text-slate-600 mt-3">Escolha um tipo de negócio, toque em <strong>Ligar</strong> e fale como se fosse cliente: peça um horário, pergunte se atende no sábado, diga que quer um orçamento. A ligação usa o microfone do seu celular ou computador e dura até 1 minuto.</p>
        <fieldset class="voz-negocios"><legend>Escolha um negócio de exemplo</legend>{chips}</fieldset>
        <p class="text-xs text-slate-500 mt-4">Demonstração com empresas fictícias: nada é marcado de verdade. Não diga dados pessoais. A ligação não é gravada.</p>
      </div>
      <div class="voz-fone">
        <div class="voz-tela">
          <span class="voz-rotulo">Atendente virtual</span>
          <strong class="voz-nome" data-nome>Clínica Horizonte</strong>
          <span class="voz-tempo" data-tempo aria-live="off"></span>
          <div class="voz-avatar" data-onda aria-hidden="true">🎧</div>
          <p class="voz-estado" role="status" data-estado>Carregando a demonstração…</p>
          <div class="voz-legenda" data-legenda aria-live="polite" aria-label="O que foi dito na ligação"></div>
          <button type="button" class="voz-botao" data-ligar disabled aria-label="Ligar para a atendente">Ligar</button>
        </div>
      </div>
    </div>
  </section>

  <section id="para-quem" class="py-16 bg-slate-50 border-b border-slate-200/80">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-10">
      <div>
        <h2 class="text-2xl font-extrabold text-slate-900 mb-4">Para quem é</h2>
        <ul class="grid gap-3 text-sm text-slate-700 list-none">{lista([
          "<strong>Clínicas, consultórios e dentistas</strong> — muita gente ainda prefere ligar para marcar.",
          "<strong>Oficinas, reformas e prestadores de serviço</strong> — o telefone toca quando você está com a mão na massa.",
          "<strong>Restaurantes</strong> — reservas e pedidos por telefone no horário de pico.",
          "<strong>Imobiliárias e escritórios</strong> — triagem de quem liga antes de chegar ao corretor ou ao advogado.",
          "<strong>Quem perde ligação fora do horário</strong> — noite, fim de semana e feriado.",
          "<strong>Público mais velho ou com pressa</strong> — quem não gosta de digitar resolve falando."])}</ul>
      </div>
      <div>
        <h2 class="text-2xl font-extrabold text-slate-900 mb-4">Para quem NÃO é</h2>
        <ul class="grid gap-3 text-sm text-slate-700 list-none">{lista([
          "<strong>Quem recebe poucas ligações.</strong> Se o telefone quase não toca, comece pelas <a class=\"text-blue-600 underline\" href=\"solucao-atendimento-mensagens.html\">mensagens</a>.",
          "<strong>Quem quer ligar para listas compradas.</strong> Ligação em massa sem permissão é proibida e queima a marca. Não fazemos.",
          "<strong>Quem precisa de diagnóstico ou parecer pelo telefone.</strong> A atendente faz a triagem e passa para o profissional.",
          "<strong>Quem não quer combinar regras claras.</strong> Ela fala bem do que você ensina: serviços, horários e limites."], ok=False)}</ul>
      </div>
    </div>
  </section>

  <section id="como-funciona" class="py-16 bg-white border-b border-slate-200/80">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-8">Como é a ligação para o seu cliente</h2>
      <ol class="grid gap-4 text-sm text-slate-700 list-none">{"".join(f'<li class="flex gap-3"><span class="w-7 h-7 shrink-0 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">{i}</span><span>{t}</span></li>' for i, t in enumerate([
        "<strong>Atende no primeiro toque</strong>, com o nome do seu negócio, e se apresenta como assistente virtual.",
        "<strong>Entende o que a pessoa fala</strong>, do jeito que ela fala: sem menu de “tecle 1, tecle 2”.",
        "<strong>Responde as dúvidas</strong> de horário, endereço, serviços e formas de pagamento com as informações que você aprovou.",
        "<strong>Faz as perguntas certas</strong> (qual serviço, qual dia, qual bairro) e marca na agenda quando está ligada a ela.",
        "<strong>Manda a confirmação</strong> por WhatsApp ou SMS com data, hora e endereço.",
        "<strong>Passa para uma pessoa</strong> quando o cliente pede ou o assunto exige, e você recebe o resumo escrito de cada ligação."], 1))}</ol>
    </div>
  </section>

  <section id="erros" class="py-16 bg-slate-50 border-b border-slate-200/80">
    <div class="max-w-5xl mx-auto px-4 sm:px-6">
      <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-8">5 erros comuns com atendimento por telefone</h2>
      <div class="grid sm:grid-cols-2 gap-4 text-sm text-slate-700">{cartoes([
        ("1. Menu de “tecle 1”", "O cliente quer falar, não navegar em opções. Metade desliga antes de chegar onde queria."),
        ("2. Voz robótica", "Voz de robô antigo passa descuido. Usamos voz natural, com pausas e entonação de gente."),
        ("3. Não deixar falar com uma pessoa", "Prender o cliente na máquina irrita. Sempre há saída para a equipe, com o histórico."),
        ("4. Esconder que é uma IA", "Além de obrigatório na Europa, enganar o cliente quebra a confiança. Ela se apresenta logo no começo."),
        ("5. Prometer o que a agenda não tem", "Marcar sem consultar a agenda gera conflito e falta. Ou ela consulta a agenda, ou anota o pedido para a equipe confirmar.")])}</div>
      <p class="text-[11px] text-slate-500 mt-4">Aviso obrigatório de IA na União Europeia: {AIACT}.</p>
    </div>
  </section>
{faq_html(FAQV, "Perguntas frequentes sobre o atendente de voz")}
{final("Ouça a atendente com o nome do seu negócio antes de decidir.", "Mande pelo WhatsApp seus serviços e horários. Montamos a atendente de voz com o nome da sua empresa e você liga para testar como se fosse cliente.", "Quero minha demonstração de voz", "Olá André! Quero a demonstração do Atendente de voz com o meu negócio.")}'''
vh = head("Atendente de voz com IA para empresas: atende ligações 24 horas",
          "Atendente virtual por telefone com voz natural: atende no 1º toque, entende o cliente, marca na agenda e passa para a equipe. Faça uma ligação de teste.",
          "solucao-atendente-voz.html", "Atendente de voz com IA por telefone", faq=FAQV,
          css='  <link rel="stylesheet" href="/assets/demo-voz.css">\n', js='  <script src="/assets/demo-voz.js" type="module"></script>\n')
(RAIZ / "solucao-atendente-voz.html").write_text(pagina(vh, v_main), encoding="utf-8")

# ---------------------------------------------------------------- 3) PORTA (VITRINE)
FAQH = [
 ("Qual escolher: mensagens ou voz?", "Veja por onde seus clientes mais chegam hoje. Se a maioria escreve, comece pelas mensagens. Se o telefone toca muito e você perde ligações, comece pela voz. Muitos negócios usam os dois."),
 ("Dá para ter os dois juntos?", "Sim. A mesma IA usa as mesmas informações e a mesma agenda nos dois canais, e você recebe tudo num só lugar."),
 ("Quanto custa?", "Depende dos canais, do volume e das integrações. Fazemos o orçamento sob medida pelo WhatsApp."),
]
canal = lambda href, emoji, titulo, texto, itens, botao: (
    f'<a href="{href}" class="block p-6 rounded-3xl bg-white border-2 border-slate-200 hover:border-emerald-500 transition-colors">'
    f'<span class="text-3xl" aria-hidden="true">{emoji}</span><h2 class="text-2xl font-extrabold text-slate-900 mt-3">{titulo}</h2>'
    f'<p class="text-sm text-slate-600 mt-2">{texto}</p><ul class="grid gap-2 text-sm text-slate-700 list-none mt-4">{lista(itens)}</ul>'
    f'<span class="inline-block mt-5 px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-extrabold">{botao}</span></a>')
h_main = f'''
  <section class="py-16 bg-slate-50 border-b border-slate-200/80">
    <div class="max-w-5xl mx-auto px-4 sm:px-6">
      <span class="text-xs font-extrabold px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full">Solução 03 · Atendimento IA</span>
      <div class="agency-heading-solution"><h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4 leading-tight agency-heading">Seu cliente escreve ou liga. A IA atende nos dois, na hora, até de madrugada.</h1><div class="agency-heading-line"><span class="agency-rotator" data-rotator data-termos="WhatsApp | Instagram | Telefone | Telegram | Facebook"><span class="sr-only">WhatsApp, Instagram, Telefone, Telegram, Facebook</span><span class="agency-rotator-word" aria-hidden="true">WhatsApp</span></span></div></div>
      <p class="text-slate-600 mt-4 text-lg">Escolha por onde começar. Nas duas formas, a IA usa só as informações do seu negócio, marca na sua agenda e chama você quando o assunto pede uma pessoa. <strong>Você testa as duas aqui, agora.</strong></p>
      <div class="grid md:grid-cols-2 gap-4 mt-8">
        {canal("solucao-atendimento-mensagens.html", "💬", "Atendimento por mensagens", "Para quem recebe mensagens o dia todo.", ["WhatsApp", "Instagram (Direct)", "Facebook (Messenger)", "Telegram", "Comentários do YouTube (moderação e respostas)"], "Ver mensagens e testar o chat →")}
        {canal("solucao-atendente-voz.html", "📞", "Atendente de voz", "Para quem perde ligações ou atende muito por telefone.", ["Atende no 1º toque, 24 horas", "Voz natural, sem “tecle 1”", "Marca na agenda e confirma por WhatsApp", "Passa para a equipe com o resumo"], "Ver voz e fazer a ligação de teste →")}
      </div>
    </div>
  </section>

  <section id="demo-atendimento" class="py-12 bg-white border-b border-slate-200/80">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 text-center">
      <h2 class="text-2xl font-extrabold text-slate-900">Teste antes de qualquer conversa</h2>
      <p class="text-slate-600 mt-2">Dois testes ao vivo, com empresas de exemplo:</p>
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <a href="solucao-atendimento-mensagens.html#demo-atendimento" class="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold">💬 Conversar por mensagem</a>
        <a href="solucao-atendente-voz.html#demo-voz" class="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold">📞 Ligar para a atendente</a>
      </div>
      <p class="text-[11px] text-slate-500 mt-4">Pesquisa: 82% dos brasileiros que usam WhatsApp já falaram com empresas pelo app ({OPINION}); 78% dos consumidores já desistiram de uma empresa porque ninguém atendeu o telefone ({CALLRAIL}).</p>
    </div>
  </section>
{secao("canais")}{secao("garantia")}{faq_html(FAQH, "Perguntas frequentes")}
{final("Veja a IA atendendo com o nome do seu negócio antes de pagar.", "Mande pelo WhatsApp seus serviços e horários, do jeito que estiverem. Montamos a demonstração por mensagem, por voz ou pelos dois.", "Quero minha demonstração no WhatsApp", "Olá André! Quero minha demonstração do Atendimento IA.")}'''
hh = head("Atendimento com IA para empresas: mensagens e voz, 24 horas",
          "Atendimento com IA por mensagens (WhatsApp, Instagram, Facebook, Telegram, YouTube) e por telefone. Teste as duas demonstrações ao vivo e escolha por onde começar.",
          "solucao-atendimento.html", "Atendimento IA — mensagens e voz", faq=FAQH, css="", js="")
(RAIZ / "solucao-atendimento.html").write_text(pagina(hh, h_main), encoding="utf-8")
print("ok: 3 páginas")
