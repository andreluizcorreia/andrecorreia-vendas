# Painel de Retenção de Vídeos — módulo vendável da agência

## O que entrega
- Curva de retenção **segundo a segundo** de cada vídeo: quantas pessoas chegaram a cada ponto.
- Ponto de **maior queda** marcado no gráfico (onde o público desiste: pausou, rolou para longe, fechou a aba).
- Comparação entre os vídeos do site; recorte **celular × computador** e **por dia**.
- Contadores: terminaram o vídeo, viram de novo, ligaram o som, clicaram no WhatsApp depois.
- Painel web protegido por senha; eventos **anônimos** (id aleatório por visita; sem nome, IP ou dado pessoal),
  com aviso de privacidade LGPD/RGPD na primeira visita.

## Para quem
Clientes da agência com vídeos no site (institucional, soluções, anúncios em página): donos de negócio
que precisam saber **onde o vídeo perde o público** para cortar ou regravar o trecho — e provar ROI de vídeo.
Oferecer como serviço extra mensal ("relatório de retenção + ajuste de roteiro do trecho que perde gente").

## Como instalar em outro site em minutos
1. Copiar a pasta `painel-retencao/` para o site (ou publicar só o Worker).
2. `npx wrangler d1 create <nome>-db` → colocar o `database_id` no `wrangler.toml`.
3. `npx wrangler d1 execute <nome>-db --remote --file=schema.sql`.
4. `npx wrangler deploy` (na pasta) e `npx wrangler secret put PAINEL_SENHA` (digitar a senha; nunca em arquivo/Git).
5. No site, antes do player: `<script>window.RETENCAO_URL="https://<worker>.<subdominio>.workers.dev"</script>`
   e `<script src="painel-retencao/retencao.js"></script>`; no player, chamar
   `window.RetencaoVideos.iniciar(blocos, estado)` (lista de blocos com `<video>` e mapa de estado `{terminou}`).
   Fora deste site, o módulo aceita qualquer lista de elementos com `video` e botão `.pilar-replay` opcional.
6. Abrir o endereço do Worker, entrar com a senha, ler as curvas.

## Custo
Franquia grátis da Cloudflare (Workers 100 mil req/dia + D1 5 GB/leituras grátis): ~zero para sites de
pequeno/médio tráfego. Sem IA, sem tokens. Eventos em lote a cada 5 s + `sendBeacon` ao sair.

## Limites honestos
- Medição por visita anônima: não identifica pessoas (de propósito, LGPD/RGPD).
- "Chegou ao segundo X" = reproduziu aquele segundo; pausas contam como queda no ponto.
- Sem cookie de rastreio: só `sessionStorage` (id da visita) e `localStorage` (aviso visto).
