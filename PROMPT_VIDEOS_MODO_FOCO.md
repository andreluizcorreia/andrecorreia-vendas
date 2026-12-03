# Prompt: "Modo foco" dos vídeos da seção "As 8 Soluções" (site da agência)

Melhore a experiência dos 8 vídeos da seção "As 8 Soluções" do site da agência para ter o **mínimo de fricção**. O visitante rola a página e é conduzido como num filme: o vídeo entra em foco, toca, termina e devolve a atenção ao texto seguinte. Prioridade: celular. No computador também deve ficar bonito.

Antes de agir, leia:
- `C:\ImperioDados\indice\INDICE.md` (assunto: sites/agência);
- `C:\Users\zzzAn\Documents\Codex\AGENTS.md` (canônico);
- `C:\Users\zzzAn\Documents\Qwen\RODADAS_NOITE.md` (últimas entradas de 03/12);
- a skill `vi-deos-e-edic-a-o-de-sites` (manter o layout antigo).

Consulte: `C:\Users\zzzAn\Documents\Codex\imperio_contexto.cmd query "site agência As 8 Soluções vídeos R2 prévia"`.

Onde está:
- **Código:** worktree `C:\Users\zzzAn\Documents\Qwen\worktrees-reorg\agencia-layout-antigo` (ramo `layout-antigo-pilares`, último commit 5db81fb). Arquivo `index.html`: blocos `.pilar-bloco` e o script "REPRODUTOR DOS PILARES" no fim da página.
- **Vídeos 4K no R2:** `https://pub-54356e37d0c44c4eb2913cef68b73921.r2.dev/agencia/solucao-0N-*.mp4`.
- **Prévia (não é produção):** `https://previa-solucoes.andrecorreia-vendas.pages.dev`. Publicar nela: `C:\Users\zzzAn\Documents\Qwen\capas\deploy_previa_agencia.py <pasta> previa-solucoes`; a pasta é uma cópia limpa do site, sem `.py`, `.bat`, `.xlsx`, `.md` e `.git`.

## Resultado que eu quero
1. **Ampliar não pausa:** hoje, ao tocar em "tela cheia", o vídeo pausa, porque o vigia de rolagem acha que o vídeo saiu da tela. Em tela cheia, que inclui o modo nativo do iPhone, o vídeo continua tocando. Ao sair da tela cheia, volta ao lugar certo, sem pular de posição.
2. **Modo foco ao rolar:**
   - ao chegar perto de um vídeo, o resto da página escurece suavemente (fundo a ~70–80% de escuro) e o vídeo fica em destaque;
   - a transição acompanha a rolagem: nada de piscar ou saltar;
   - ao sair do vídeo, a luz volta e o texto seguinte fica legível; ao chegar no próximo vídeo, escurece de novo, e assim nos 8.
3. **Fim do vídeo:**
   - o vídeo **não repete sozinho**: termina parado no último quadro, com um botão grande e bonito "▶ Ver de novo";
   - um vídeo que já terminou não volta a tocar sozinho ao rolar de novo por ele, só com clique;
   - ao terminar, o escurecimento desfaz e a leitura segue.
4. **Som automático (decisão do André: sem aviso "Toque para ouvir"):**
   - o vídeo começa a tocar **com som** sozinho quando chega na tela, e **pausa** sozinho quando a pessoa rola para longe (volta de onde parou se ela voltar, se ainda não tinha terminado);
   - regra dos navegadores (Chrome, Safari, iPhone): som automático só é liberado depois que a pessoa toca/clica **em qualquer lugar** da página; rolar não conta. Então: tente tocar com som; se o navegador recusar, toque mudo e **ligue o som no primeiro toque em qualquer parte da página** (não só no vídeo), sem texto de aviso. Pode ficar só um ícone pequeno de alto-falante cortado no canto do vídeo enquanto estiver mudo;
   - liberado uma vez, todos os vídeos seguintes tocam com som;
   - nunca dois vídeos tocando juntos.
   - Os vídeos já estão com o áudio ~12% mais alto, com nomes novos `solucao-0N-*-4k-v2.mp4` no mesmo R2: troque os endereços no `index.html`.
5. **Celular primeiro:**
   - vídeo ocupando a largura útil, cantos arredondados, sem barras pretas estranhas;
   - o texto do bloco não fica escondido atrás de nada; o aviso flutuante segue oculto durante o vídeo;
   - botões grandes o bastante para o dedo.
6. **Computador:**
   - o mesmo modo foco, mais leve (escurecer ~50–60%), porque a tela é grande;
   - o vídeo pode crescer um pouco em foco (escala sutil); o texto ao lado continua legível;
   - avalie se fica melhor só escurecendo as laterais. Escolha, justifique e mostre prints.
7. **Carregamento rápido:**
   - imagem de capa (poster) de cada vídeo, tirada de um quadro bonito, para nunca aparecer quadro preto;
   - carregar só o vídeo que está chegando.
   - Proponha, SEM aplicar, uma versão mais leve para celular servida automaticamente (ex.: 1440p ou 1080p para telas pequenas, 4K para telas grandes), com o ganho estimado em MB e segundos. **Decisão do André**: ele quer 4K, então só aplique com o OK dele.
8. **Nada atrapalha:**
   - o escurecimento nunca bloqueia cliques nem a rolagem;
   - teclado e leitor de tela funcionam;
   - **não** criar exceção para `prefers-reduced-motion` (decisão do André: a animação vale para todos).
9. **Painel de retenção dos vídeos (produto vendável):**
   - medir **cada segundo** de cada vídeo: quantas pessoas chegaram a cada ponto, onde desistem (pausou, rolou para longe, fechou), se ligaram o som, se assistiram até o fim, se viram de novo, se clicaram no WhatsApp depois;
   - eventos anônimos (sem nome, IP ou dado pessoal) enviados em lote para um Worker da Cloudflare + banco D1 (custo ~zero); aviso de cookies/privacidade conforme LGPD e RGPD;
   - painel web protegido por senha (senha só no `vault_seguro`): curva de retenção por vídeo (segundo a segundo), ponto de maior queda marcado, comparação entre os 8 vídeos, celular × computador, por dia;
   - feito como **módulo reutilizável** para oferecer a clientes da agência como serviço extra (descreva em `PAINEL_RETENCAO_VENDA.md`: o que entrega, para quem, como instalar em outro site em minutos);
   - testar com dados simulados e com uma visita real à prévia.
10. **Ideias extras** (lista curta, cada uma com custo e benefício; não aplicar sem OK): legenda ligável, barra de progresso fina, botão "pular para a próxima solução", chamada para o WhatsApp no fim de cada vídeo.

## Decisões já tomadas
- Manter o **layout antigo** do site (só mexer na seção dos vídeos e no reprodutor). Não trocar textos, cores da marca nem a ordem das seções.
- Vídeos 4K continuam no R2, com os mesmos endereços. PT-BR. WhatsApp +351 continua.
- **Não publicar no endereço oficial `agencia.andrecorreia01.com.br`**: só na prévia. A produção só com o OK do André.

## Como trabalhar
- Subagentes de modelo médio ou superior (nunca Haiku), em paralelo:
  - (a) especialista em interface/animação para o modo foco e o fim do vídeo;
  - (b) especialista em vídeo web/iOS para a tela cheia, o som e a capa;
  - (c) testador com navegador em celular emulado (iPhone Safari e Android Chrome) e computador.
  Confira você mesmo o resultado.
- Mudanças pequenas e separadas por commit no ramo `layout-antigo-pilares`, com Co-authored-by conforme o padrão.
- Testes de verdade, com prints antes e depois (celular e computador):
  - tela cheia sem pausar;
  - um vídeo por vez;
  - fim sem loop;
  - som mantido;
  - escurecer e clarear acompanhando a rolagem;
  - nenhum clique bloqueado;
  - nota de desempenho mobile (Lighthouse) antes e depois.
  Diga o que foi testado e o que não foi. Rode um auditor no fim.
- Segredos só no `vault_seguro`; nunca em chat, arquivo, log ou Git.
- Pedir OK antes de: publicar em produção, gastar dinheiro ou trocar os vídeos por outra resolução.
- No final:
  - atualizar a prévia;
  - registrar em `RODADAS_NOITE.md`, nos bancos (grafo + Chroma), no checkpoint de `C:\Users\zzzAn\Documents\Qwen` e na cronologia do dia em `Documents\Cronologia de chats do Claude`.
- Falar comigo em português do Brasil, curto, com o link da prévia e separando o que você fez do que eu preciso fazer.
