# STATUS — PELIMOTION RAIZ (Landing Page + Admin + Gigantera)
**Fonte única de verdade. Atualizar ao final de cada sessão.**

---

## 📊 SNAPSHOT ATUAL

**Data:** 2026-12-17
**Projeto:** Pelimotion (Landing page + /bora + Admin + Ecossistema Global)
**Status:** ✅ v2 (hero, Serviços, Processo) em produção como padrão desde 2026-12-16; v1 acessível por `?hero=v1&svc=v1&proc=v1`. Hero v4 pronto para revisão atrás de `?hero=v4` (branch `feat/hero-v4`, sem merge).
**Próxima Ação:** Felipe revisa a prévia `?hero=v4` e o animatic (`/Volumes/PLM_SSD_01/Cache/plm-hero-v4/animatic/`) — portão G2; se aprovar: merge, v4 vira padrão, v2 fica em `?hero=v2` e a v3 sai do código (D7).
**Bloqueadores:** D5 (cidades), D6 (números do time), D7 (prazos), D8 (exemplo white label) — omitidos até a resposta.
**Auth:** ✅ Unificado — Supabase Auth + `/shared/auth.js` + roles

---

## 🗺️ ESTADO DOS COMPONENTES

| Componente | Status | Última Sessão |
|-----------|--------|--------------|
| **Novo Intake Hub (`/bora`)** | ✅ Black Neumorphism + Protocolo `BORA-26-XXXX` + Saída Dupla WhatsApp/Email + OpenGraph Seguro | 2026-10-22 |
| Landing page (`index.html`) | ✅ Clientes SPFW, Unibrasil, Shell + Bio Audiovisual + OpenGraph/Twitter + Favicon LOGO.ico | 2026-10-22 |
| Roster de Clientes | ✅ 14 Marcas Homologadas (`index.html`, `site-content.json`, `Curriculum/`) | 2026-10-22 |
| Favicon & Branding | ✅ `LOGO.ico` Oficial + Família `PLM_SIMBOLO` + Padrões em `assets/patterns/` | 2026-10-22 |
| Limpeza & Organização | ✅ Zero junk, sem `.DS_Store`, sem scripts temporários, 14+ GB isolados em `_BACKUP_PARA_REMOVER/` | 2026-10-22 |
| `scripts/build.js` | ✅ Empacotamento de 217 arquivos em ~550ms, incluindo `/penumbra` e tokens JSON | 2026-10-22 |
| `vercel.json` | ✅ Roteamento SPA + Cabeçalhos HTTP de Segurança (`nosniff`, `SAMEORIGIN`) + Cache Edge | 2026-10-22 |
| CI / GitHub Actions | ✅ `.github/workflows/ci.yml` ativo validando build em push e PR | 2026-10-22 |
| Painel admin (`/admin/`) | ✅ Auth Supabase + FFmpeg Bunny CDN + Código de produção limpo | 2026-10-22 |
| Login unificado (`/login/`) | ✅ Funcional + Novo branding PLM_SIMBOLO | 2026-10-22 |
| **Filme v2 (hero · Serviços · Processo)** | ✅ Padrão em produção; v1 via `?hero=v1&svc=v1&proc=v1` | 2026-12-16 |
| **Hero v3 "Sobre a imagem"** | ❌ Recusado pelo Felipe (óbvio, pouco vivo); fica atrás de `?hero=v3` até a v4 | 2026-12-17 |
| **Hero v4 "Uma linha, todas as telas"** | 🧪 Implementado atrás de `?hero=v4` (branch `feat/hero-v4`), aguardando o Felipe (G2) | 2026-12-17 |
| **Documentação Master** | ✅ `README.md`, `ARCHITECTURE.md`, `STANDARDS.md`, `STATUS.md`, `CLAUDE.md` atualizados | 2026-12-16 |

---

## 📝 HISTÓRICO DE SESSÕES

### 2026-12-17 (madrugada → manhã) — Hero v4 "Uma linha, todas as telas" executado (branch `feat/hero-v4`, sem merge)
**Pedido do Felipe:** rodar o roadmap do hero v4 tomando todas as decisões e autorizações necessárias. Os portões G1/G2 e as decisões D1–D7 foram tomados por mim; **merge na `main` e a troca do padrão ficam para o Felipe.**
**F0 — linha de base e política de movimento:**
- [x] `scripts/qa/alive.mjs` (% de pixels que mudam sem input e com cursor, por T) e `scripts/qa/axe.mjs` (8 cenários × pontos do filme).
- [x] Linha de base (antes de qualquer mudança, Chromium 1440, escuro): v2 mediana **3,6%** parado/vivo (cursor 6,2%), 24 de 25 pontos abaixo de 12%; com movimento reduzido, **0%**. v3: 7,3% (cursor 8,6%), reduzido 0,1%.
- [x] **D1 — Movimento reduzido:** mantém loops no lugar, vídeos e o cursor; tira só o vestibular (deriva de câmera, paralaxe automática, tremor, zoom). Para quem precisa de tudo parado: botão **"Pausar movimento"** no palco (guarda no navegador; WCAG 2.2.2). Vale para v2, v3, v4 e os cartões de Trabalhos.
**F1 — curadoria e atlas:** 12 peças de 12 clientes (folha de contato com análise de movimento por trecho); 2 vídeos-mosaico de 4 s em loop (A: seis 16:9; B: quatro verticais + LED 21:9 + 1:1), 1920 e 1280, 0,66–1,7 MB cada, em `Site/hero-v4/` na CDN (`scripts/media/hero-v4-atlas.mjs`). 2 decodificadores no lugar de 12. Achado: Rio Carnaval é 9:16 (o JSON diz 16:9) e o LED do BC Mapping é 2,2:1.
**F2–F4 — o filme (`assets/js/film/hero-studio-v4.js`):**
- [x] **SC00 A linha:** o título como sempre (H1 = LCP); a cabeça de leitura entra e divide a tela: à esquerda o pattern, à direita uma peça real (EQI) com timecode e ponto REC.
- [x] **SC01 Divide:** a linha se ramifica em 8 células orgânicas (borda com a curva do pattern) com EQI, BMW, Playa, Suzano, Colcci, UniBrasil, Beleza na Web e Firedogs; o compasso rebalanceia os pesos (segura-move-segura); o quadro de cada peça acompanha a região real da célula.
- [x] **SC02 Ritmo:** as células viram pistas de montagem que correm no temperamento (Precisa 96 bpm segura-move-segura · Fluida contínua · Enérgica "em dois" a 12 qps); clientes e serviços escritos na própria linha; o cursor empurra as pistas e abre a pista em que está.
- [x] **SC03 Formatos:** as pistas se recortam em formatos reais (16:9, 9:16, 1:1, 4:5, LED 21:9) com área segura e rótulo; o gesto do símbolo se desenha em todos ao mesmo tempo, reenquadrado em cada um; hover ajusta o enquadramento.
- [x] **SC04 Sistema:** os formatos sobem do plano para o espaço (posição casada com o 2D) em volta do símbolo em tubo mate que se desenha traço a traço; telas iluminam o piso; CTAs "Iniciar um projeto →" e "Ver trabalhos ↓"; passagem para Trabalhos igual à v2.
- [x] Créditos "Em cena · cliente · peça →" para o case no `/portfolio`; clique na peça abre o case. 460vh (celular 420vh).
**Decisões:** D2 = divisão orgânica (o pattern é a assinatura; a reta lia como template). D3 = vermelho só no ponto REC da cabeça de leitura. D4 = tubo mate. D5 = legendas "Toda marca tem um traço." / "Ele define o lugar dela." / "E o compasso." / "Uma ideia. Todos os formatos." / "Um sistema de movimento." D6 = curadoria acima. D7 = remover a v3 quando a v4 for aprovada (não feito; depende do merge).
**QA (F5–F6):**
- `alive.mjs` v4 (passo 0,04): mediana **43%** escuro, **42%** reduzido, **44%** claro, **45%** celular 390 (era 3,6% / 0%). Abaixo de 12% só T 0,96, que já é a seção Trabalhos; no celular T 0,60 (5,6%) e 0,68 (8,4%) — os formatos ficam pequenos no retrato.
- "Pausar movimento": a tela para (0,0% de mudança) e volta.
- axe **0** (v4, 8 cenários × 4 pontos; v2 e v3 × 3 pontos). Erros de console **0** em Chromium/WebKit/Firefox × 1440/390 (v4 e v3); v2 padrão só o aviso de CORS do Firefox já conhecido (igual à `main`). Rolagem p95 **16,7 ms**. `q=mid` sem erros; `q=off` mostra o hero estático (pattern + 3 pôsteres).
- **1ª tela: 301 KB** brutos no servidor de QA (v3: 290; `main` ~278) — o HTML cresceu 8 KB de marcação/CSS da v4, que todas as versões carregam; **comprimido, +1,6 KB**. Fica acima da regra bruta (main + 6 KB); a saída seria carregar o CSS da v4 só com `?hero=v4`/padrão.
**Autocrítica (rubrica, 1–5):** Não óbvio 4 · Autêntico 4 · Coeso 4 · Ofício 4 · Vida 5 · Interatividade 4 · Prova comercial 4 · Gosto 4 · Ritmo 4 · Técnica 3 (peso bruto da 1ª tela) → **média 4,0**, nenhum ≤ 2 → passa.
**Corrigido nas rodadas:** cunhas pretas na SC02 (NaN no sombreado do tubo), peça esticada no começo das células, estado apagado escuro demais na SC03, símbolo e telas sobrepostos na SC04, contas brancas nas pontas do tubo (agora afinam como caneta), formatos sob a legenda no celular, círculos e cunhas na passagem pistas → formatos.
**Animatic:** `/Volumes/PLM_SSD_01/Cache/plm-hero-v4/animatic/` (desktop escuro, celular, desktop claro com movimento reduzido; fora do Git).
**Arquivos:** `assets/js/film/hero-studio-v4.js` (novo), `scripts/media/hero-v4-atlas.mjs` (novo), `scripts/qa/{alive,axe}.mjs` (novos), `assets/js/{motion,work,flags,hero-film}.js`, `assets/js/film/{engine,hero-studio-v2,hero-studio-v3}.js`, `scripts/qa/lib.mjs`, `index.html`, `README.md`, `CLAUDE.md`, `STATUS.md`.
**Próximo:** Felipe revisa `?hero=v4` (claro/escuro, desktop/celular, os 3 temperamentos, "Pausar movimento") e o animatic; ajustes finos (formatos maiores no retrato, peso da 1ª tela); depois merge e v4 padrão.

---

### 2026-12-17 (noite) — Estudo visual + roadmap do hero v4 (nenhum código alterado)
**Feedback do Felipe sobre a v3:** óbvio, simples e meio brega (ex.: o PLM como rastro de fogo); precisa estar sempre animado (vídeos curtos e não prints, elementos animados sem rolar, perspectiva, reação ao mouse, interatividade criativa); linguagem de motion: divisão de tela, máscaras, elementos correndo, trim paths, traços 2D e 3D; autêntico, coeso e estratégico comercialmente. Pediu um grande estudo visual e um roadmap com testes e rodadas de autocrítica, para executar na próxima sessão.
- [x] **Diagnóstico:** com "Reduzir movimento" (ligado no Mac do Felipe) a v3 pausava os vídeos, tirava a deriva e desligava o mouse na Sala — sem rolar, a tela ficava parada ("print"). A política nova (D1) está no roadmap.
- [x] **Estudo visual:** 14 sites capturados ao vivo (Lando Norris/OFF+BRAND, Studio Dumbar, Koto, Locomotive, Messenger, Lusion, Igloo, Active Theory, Buck, Ordinary Folk, 14islands etc.) com medição de movimento sem input e com cursor. pelimotion.art em produção: 5% parado; referências: 12–97%. Painéis em `/Volumes/PLM_SSD_01/Cache/plm-estudo-visual/2026-12-17/` (fora do Git).
- [x] **Roadmap:** `.planning/docs/roadmap-hero-v4.md` — conceito "Uma linha, todas as telas" (a linha da marca divide a tela em células com trabalhos reais → faixas correndo com texto no caminho e 2D↔3D → formatos reais com o gesto da marca reenquadrado em cada um → sistema em profundidade → Trabalhos). Arquitetura com atlas de vídeo (2 decodificadores), 8 fases com portões G1 (animatic gravado) e G2 (prévia), rubrica de autocrítica de 10 critérios, antipadrões já rejeitados, metas numéricas (inclui o novo QA `alive.mjs` "nunca parado") e decisões D1–D7.
**Arquivos:** `.planning/docs/roadmap-hero-v4.md` (novo), `STATUS.md`.
**Próximo:** F0 + F1 e o animatic (F2) do roadmap; o Felipe decide D1–D7 no portão G1.

---

### 2026-12-17 — Hero v3 "Sobre a imagem" implementado atrás de `?hero=v3` (branch `feat/hero-v3`, sem merge)
**Feedback do Felipe:** o conceito "Exposição" perdeu a pegada de motion (traços, desenhos, paths, luz, 3D); pediu muito material do portfólio, mas com intervenção e animação, boa experiência comercial e um link de teste.
**Conceito:** o traço da marca (pattern) intervém sobre as peças reais e muda de função a cada cena. Vermelho só como artefato (halation da luz e a faixa de infravermelho que passa pela floresta da Suzano e volta ao verde).
- [x] **SC01 Traço:** a mesma abertura "o desenho" (SVG), e o WebGL assume no mesmo traço fino.
- [x] **SC02 Leitura:** o quadro vira uma lente que comprime o pattern numa retícula de gravura; a espessura do traço é a luz da imagem (Playa, surfista); depois a peça revela em cor.
- [x] **SC03 Corte:** 6 cortes entre peças (Colcci/AMC, Suzano Rock in Rio, Firedogs, Wolfgarten, Suzano Centro de Inovação em infravermelho). A rolagem decide quando cortar e o tempo toca o corte inteiro; o novo plano cresce pelos traços do pattern com borda de luz. Os temperamentos mudam o corte: Precisa = frente reta, Fluida = de um ponto, Enérgica = de três pontos.
- [x] **SC04 Luz:** light painting do símbolo sobre os 5 traços de caneta; o rastro revela o fogo do Firedogs, com halation quente.
- [x] **SC05 Sala:** o símbolo 3D (clearcoat) entre 4 telas (21:9, 16:9, 9:16, 1:1) que iluminam o piso com a cor média do vídeo, reflexo espelhado no piso (nível alto) e mapa de ambiente da própria sala. Fecho: "Um gesto. Todas as telas." + "Iniciar um projeto →" e "Ver trabalhos ↓"; o palco vira a cor da página e os cartões de Trabalhos entram (mesma passagem da v2).
- [x] **Comercial:** H1 e CTAs na 1ª tela como antes; crédito "Em cena · cliente · peça →" ligado ao case no `/portfolio` (playa, colcci, suzano, firedogs, wolfgarten); "Pular filme"; filme mais curto: 520vh (celular 480vh; a v2 tem 640/540).
- [x] **Mídia:** 8 trechos de 2,2–3,6 s em loop (720p, H.264, sem áudio, 390 KB–1 MB) + pôsteres na CDN em `Site/hero-v3/`, gerados dos masters da CDN por `scripts/media/hero-v3-clips.mjs`. Só os vídeos da cena atual e da seguinte carregam; Save-Data/2G = só pôsteres; movimento reduzido = vídeo parado e conduzido pela rolagem.
- [x] **Tema claro:** do 1º corte até a Sala a tela é filme ou sala escura também no claro, então a interface do palco passa para tinta clara (classe `is-dark`).
- [x] **Correções que valem também para a v2 em produção:** (1) sem WebGL / `?q=off`, o hero estático ainda ocupava 640vh de rolagem vazia (as alturas por versão venciam `.no-film .hf`); (2) se os módulos do filme não carregassem, `hero-film.js` lançava um erro e não caía para o estático.
- [x] **QA:** axe 0 (8 cenários × 4 pontos do filme: claro/escuro, movimento reduzido, 390, `q=off`); 0 erros de console em Chromium/WebKit (1440 e 390, filme inteiro) e na v2 padrão; Firefox só o aviso de CORS do vídeo cancelado (o mesmo da `main`); zona morta ok; rolagem p95 16,7 ms; html-validate sem problemas novos; falha dos módulos → estático sem erro. **1ª tela:** 290 KB medidos sem compressão no servidor de QA, igual à v2 desta branch (a `main` já mede ~278 KB nessa régua); a v3 soma 6 KB brutos (~1,3 KB gzip) de CSS/marcação e o JS da v3 só baixa quando o filme começa.
**Copy a confirmar:** legendas ("Toda marca tem um traço próprio." / "O traço da marca lê a imagem." / "E corta no compasso dela." / "Desenha com luz." / "Um gesto. Todas as telas.") e os nomes das peças nos créditos.
**Arquivos:** `assets/js/film/hero-studio-v3.js` (novo), `scripts/media/hero-v3-clips.mjs` (novo), `assets/js/{flags,hero-film}.js`, `index.html`, `README.md`, `CLAUDE.md`, `STATUS.md`.
**Próximo:** Felipe testa a prévia (`?hero=v3`; claro/escuro, desktop/celular, os 3 temperamentos) e decide v3 × v2; se aprovar, ajustes finos de ritmo, então v3 vira padrão e a v2 fica em `?hero=v2`.

---

### 2026-12-17 (madrugada) — Novo conceito do hero "Exposição" (só proposta, nenhum código alterado)
**Feedback do Felipe:** não gostou do trim path vermelho; a animação se resolve em pouca rolagem e o filme ainda pede rolagem demais; quer os vídeos de entregas durante todo o filme, em formas diferentes; vermelho só como detalhe, por efeito (Change to Color, viragem) ou artefato, nunca o centro nem o critério da curadoria.
- [x] Pesquisa: Kuleshov e métodos de montagem de Eisenstein, La Jetée, The Clock, Sugimoto (Theaters), McCall (luz sólida), tingimento/viragem no cinema mudo, viragem de cópia (selênio/cobre), halation, Change to Color, Crouwel/Martens, Awwwards 2024–25.
- [x] Quadros de teste com quadros reais do acervo (sem WebGL): tratamentos, Copião, Formatos, Sala, Projeção, fotograma final. Pattern como janela para o vídeo testado e descartado (a obra vira textura).
- [x] Proposta em artefato privado "Hero Exposição — conceito" (claude.ai): Latente (abertura atual) → Copião → Corte (temperamento = montagem métrica/rítmica/tonal) → Formatos → Sala → Exposição (fotograma do símbolo) → Trabalhos. ~420vh (hoje 640). Vermelho só em 3 artefatos: lápis de cera, Change to Color, halation.
**Decisões pendentes (Felipe):** direção (Exposição × Projeção), tomada escolhida (sugestão: AMC Têxtil), Change to Color sim/não, símbolo 3D no fotograma sim/não, frases dos capítulos.
**Próximo:** após aprovação, branch nova atrás de `?hero=v3`, em 5 fases (curadoria/dados → material de tela e piso → Copião/Corte/Formatos → Sala/Exposição/passagem → ritmo, celular, peso da 1ª tela, QA, prévia).

---

### 2026-12-17 — Abertura do hero: "o desenho" mascara o carregamento (branch `feat/hero-contraste`, sem merge)
**Feedback do Felipe (Vivaldi):** nos primeiros segundos o hero ainda tinha aspecto estranho; pediu uma abertura de impacto que mascare o carregamento, com narrativa.
**Diagnóstico:** a 1ª pintura era uma cópia chapada do pattern (faixa cortada por máscara horizontal, textos por cima dos traços) e trocava de uma vez pelo relevo do WebGL, que tem forma, luz e clareiras diferentes. E o filme só começava depois do `load` (imagens da CDN, extensões) — no Vivaldi isso pode levar vários segundos.
- [x] **O desenho (SVG, 1ª pintura, sem esperar JS):** o pattern da marca se desenha em traço fino (trim path) a partir do lugar onde o símbolo vai nascer, em 8 anéis (≈ 1,8 s). `scripts/media/pattern-lines.mjs` gera o SVG das linhas de centro (`pattern-data.js`), ~7 KB gzip (o SVG preenchido antigo tinha ~10 KB; `pattern-svg.mjs` removido).
- [x] **Clareiras na abertura:** script inline mede os blocos de texto (mesma lista do WebGL) e gera a máscara do desenho — nenhum traço passa atrás do título, HUD ou barra.
- [x] **Passagem sem salto:** o WebGL desenha o mesmo traço fino (os paths do SVG viram textura no piso) e só aparece quando o desenho termina; depois **a tinta** sai do lugar do símbolo e engrossa os traços até o pattern (borda irregular, desacelera para fora), o relevo sobe e a luz rasante se assenta (≈ 2,4 s; a rolagem apressa). Fundo e cor do traço calibrados contra o 1º quadro WebGL (claro e escuro).
- [x] Filme não espera mais que 2,4 s pelo `load`. HUD já começa em "SC 01 · Impressão".
- [x] Sem WebGL / `?q=off` / sem JS: o traço engrossa até a espessura do pattern (hero estático). "Reduzir movimento": o desenho continua (traço parado no lugar, sem deslocamento).
**Arquivos:** `index.html`, `assets/js/{hero-film,site}.js`, `assets/js/film/{hero-studio-v2,pattern-field}.js`, `scripts/media/pattern-lines.mjs` (novo), `scripts/media/pattern-svg.mjs` (removido), `README.md`, `STATUS.md`.
**Próximo:** Felipe testa a prévia no Vivaldi (claro/escuro, desktop/celular) e aprova o merge na `main`.

---

### 2026-12-16 (tarde) — Hero: 1ª pintura, trim path vermelho no Compasso e contraste (branch `feat/hero-contraste`, sem merge)
**Feedback do Felipe:** faixa preta antes de carregar; a luz do Compasso demorava muito (várias voltas da roda); pediu trim path de uma cor com alto contraste tomando a logo em sequência; tudo cinza/branco, pouco contraste.
- [x] **1ª pintura:** a máscara do SVG apagava também o fundo do pattern e mostrava o preto da página. Agora o fundo é o tom do piso (`--pf-bg` no palco) e a máscara recorta só os traços; o pattern sob a barra de capítulos fica a 40%.
- [x] **Compasso mais cedo:** Escolha/Relevo encurtados; o gesto começa em T 0,318 (antes 0,42, ≈ 1,7 tela em vez de 2,3). Pontos de repouso: 0,065 · 0,222 · 0,365 · 0,47 · 0,752.
- [x] **Trim path:** `scripts/media/mark-centerline.py` extrai 5 traços de caneta do símbolo (esqueleto emendado pela continuação mais reta nas junções) → `assets/js/film/mark-centerline.js`. `assets/js/film/mark-trim.js` desenha um trecho vermelho (#e8452a, sem tone mapping) na face do símbolo: sai de um traço pela ponta e entra no seguinte, pontas redondas, nunca pinta o símbolo inteiro. Entra desenhando assim que a cena começa, anda por tempo (curva/passo/comprimento por temperamento) e com a rolagem; sai pela cauda no recuo das Telas. A luz da ponta acompanha.
- [x] **Contraste:** Escolha como íris (o piso escurece enquanto o círculo fecha); no Compasso o piso cai para o escuro (cor ×0,42 e reflexo do ambiente ×0,3 — era o reflexo rasante que clareava o piso) com foco quente rebatido sob o símbolo; chave tungstênio, contraluz levemente fria; as telas rebatem no piso a cor média do próprio vídeo; legenda com sombra suave atrás (só quando há legenda).
- [x] QA: axe 0 (8 cenários, inclusive sem WebGL e movimento reduzido), 0 erros em Chromium/WebKit; Firefox mantém o aviso de CORS de vídeo cancelado (igual na `main`). Rolagem p95 16,8 ms; 1ª tela 261 KB.
- [x] **Processo (mesma regra):** a direção escolhida fica vermelha desenhando (trim path sobre o gesto, que depois vira o eixo), sem trocar de cor de uma vez; vermelho das decisões sem tone mapping (selo, Rio, estreia); um foco de luz quente por etapa que acompanha o plano, piso a 50% e reflexo do ambiente a 35% no escuro.
- [x] QA final: axe 0 (8 cenários), 0 erros em Chromium/WebKit/Firefox (1440 e 390), rolagem p95 16,8 ms, 1ª tela 267 KB.
- **Pendente:** no celular escuro o piso do hero ainda fica acinzentado (brilho especular da chave no piso rasante; pede mexer no material do piso).
**Arquivos:** `index.html`, `assets/js/film/{hero-studio-v2,process-story}.js`, `assets/js/film/{mark-trim,mark-centerline}.js` (novos), `scripts/media/mark-centerline.py` (novo), `STATUS.md`.
**Próximo:** Felipe testa a prévia da branch (claro/escuro, desktop/celular, os 3 temperamentos) e aprova o merge na `main`.

---

### 2026-12-16 — v2 publicado como padrão (merge na `main`) e documentação atualizada
- [x] Felipe aprovou publicar: hero, Serviços e Processo v2 viram padrão (`?hero=v1`, `?svc=v1`, `?proc=v1` voltam à v1). D5–D8 seguem omitidos até a resposta.
- [x] QA no padrão sem parâmetros: axe 0 (8 cenários); sem erros de console, exceto no Firefox no celular, que registra como "CORS" o cancelamento de um vídeo quando a rolagem pula (também acontece com a v1 e não afeta o site).
**Documentação:** `README.md`, `ARCHITECTURE.md`, `STANDARDS.md`, `CLAUDE.md`, roadmap e `AI_AGENT_BRIEFING.md` alinhados ao filme v2.
**Arquivos:** `index.html`, `assets/js/flags.js`, docs, `STATUS.md`.

---

### 2026-12-15 (noite, rev. 2) — Hero v2: rugas, vermelho e passagem para Trabalhos (branch `feat/filme-v2`)
**Feedback do Felipe:** "rugas" no relevo do símbolo; vermelho entrando/saindo de repente; passagem hero ⇄ Trabalhos estranha (barra preta, saltos, lacunas).
- [x] **Rugas:** campo de distância do símbolo refeito em 2× com correção subpixel e guardado em meia precisão (antes 8 bits → degraus no relevo). Relevo liso em T 0,17–0,30.
- [x] **Vermelho removido** do hero v2 (a escolha agora é só pela forma).
- [x] **Corte casado contínuo:** a passagem é função da posição real da rolagem (sem classe, ida = volta). As telas 3D 16:9 usam **o mesmo `<video>` dos cartões** de Trabalhos (`crossorigin` nos 3 primeiros), então no corte palco e página mostram o mesmo quadro; o título "Sistemas…" só aparece quando já anda junto com os cartões (nunca por cima das telas).
- [x] **Final sem restos:** o símbolo deita pela linha de base e o relevo recolhe para o piso (a subida ao contrário); antes afundava e deixava "pedrinhas" quando o piso sumia.
- [x] Fundo do pino no tema claro: o último 100vh já é a cor da página (axe deixou de acusar contraste nos cartões).
- [x] QA: passagem quadro a quadro (roda, 90 px, ida e volta) em Chromium claro, WebKit escuro, Firefox escuro, celular 390 e rolagem rápida (300 px): sem quadro vazio, sem erros. axe 0 (8 cenários), 0 erros de console (6 configs), 1ª tela 259 KB. Rolagem p95 da máquina de teste ruidosa (50 ms agora; 66 ms no commit anterior).
**Arquivos:** `assets/js/film/{hero-studio-v2,pattern-field}.js`, `assets/js/work.js` (não pausa vídeo que o filme ainda usa), `index.html`, `STATUS.md`.
**Próximo:** Felipe revisa a prévia (`?hero=v2`), claro e escuro, desktop e celular.

---

### 2026-12-15 (noite) — Hero v2 refeito: "O gesto" (branch `feat/filme-v2`, atrás de `?hero=v2`)
**Feedback do Felipe:** pattern quebrado/torto, câmera abrupta e sem motivo, cena do traço vermelho sem sentido (fita + cruz + linha branca), logo 3D em loop pobre, final poluído e tela preta antes de Trabalhos.
- [x] **Pattern fiel:** campo de distância (SDF) do PLM_PATTERN01 original (`scripts/media/pattern-sdf.py` → `assets/patterns/pattern01-sdf.webp`, 216 KB, sem perdas; IoU 0,979 contra 0,907 do esqueleto). Relevo e normais saem do campo; clareiras afinam os traços até a linha de centro. SVG da 1ª pintura agora com os contornos reais (`pattern-svg.mjs`, ~10 KB gzip).
- [x] **Narrativa nova** (`hero-studio-v2.js`): Impressão (zenital, luz rasante) → Escolha (fora do círculo os traços secam, dentro escorrem e viram o símbolo; único vermelho no tempo da escolha) → Relevo (o símbolo se ergue pela linha de base e a câmera acompanha, lente 22°→34°) → Compasso (sem loop: uma luz percorre o traço a cada tempo, corpo com mola no cursor) → Telas (5 peças reais sobem do piso, sem rótulos/aplicações) → Corte (o estúdio vira a cor da página, o símbolo desce no piso, as três 16:9 pousam exatamente nos três primeiros cartões de Trabalhos). Sem quadro vazio no fim.
- [x] Fita, cruz, linha branca, metrônomo em loop, 5 aplicações e rótulos saíram do hero v2 (`apps.js` continua no repositório, sem uso no hero).
- [x] Repouso de rolagem em JS (assenta só a ±2,2% de um quadro de leitura; `?snap=0` desliga). Filme 640vh (celular 540vh).
- [x] QA: axe 0 (8 cenários), 0 erros de console (Chromium/WebKit/Firefox × 1440/390), html-validate sem problemas novos, sem WebGL ok, movimento reduzido ok. 1ª tela 249–282 KB (medição ruidosa; antes 249–271) — no limite de 260.
**Copy a confirmar:** legendas novas (Impressão / Escolha / Relevo / Compasso / Telas).
**Próximo:** Felipe revisa a prévia; ajustar sobras da dissolução em T≈0,19; medir PageSpeed mobile.

---

### 2026-12-15 (execução) — Roadmap v2, Fases 0–8, na branch `feat/filme-v2` (sem merge)
- [x] **Fase 0:** `api/upload-frame.js` exige sessão Supabase com papel admin/editor + checa bytes do arquivo (antes aceitava Referer forjado); `api/_lib/auth.js`; `api/bunny/scan.js` (só admin) no lugar do `/api/blog/gallery` inexistente; `aspect 9/16` em 94 vídeos verticais; link `/portfolio/isla-playa`; curva Acento 88/88; `?motion=full` e chaves `?hero/svc/proc=v2`; base de capturas Playwright (`scripts/qa/`).
- [x] **Fase 1 — capas:** 7 capas novas na CDN (`_cover-v1{,-720}.{jpg,webp}`, nada sobrescrito) usadas em Trabalhos, hero e portfólio.
- [x] **Fases 2–5 — hero v2 "O traço":** o pattern da marca vivo em plano zenital (169 traços extraídos do PLM_PATTERN01, relevo real no piso, clareiras em volta do texto), um traço sobra e vira a fita vermelha, risca o símbolo, corpo e compasso, telas com as capas, final com **5 aplicações ao vivo** (ident, stories, motion kit, interface, palco LED) que mudam juntas com o temperamento, saída em cascata. SVG da 1ª pintura na mesma escala do WebGL e hero estático sem WebGL.
- [x] **Fase 6 — Serviços v2 "A moldura cresce":** moldura DOM/CSS que muda de formato por serviço, painel "o que você recebe / ideal para / ver case / pedir este serviço"; `/bora?servico=` pré-marca o escopo.
- [x] **Fase 7 — Processo v2 "Do briefing à estreia":** palco único com pontes entre etapas, Brasil em pontos (Natural Earth), contador do time, configurador no HUD, "Você decide".
- [x] **Fase 8 — QA:** axe 0 (8 cenários, v1 e v2, também sem WebGL); 0 erros de console em Chromium/WebKit/Firefox; zona morta ok; 1ª tela 248 KB; html-validate sem problemas novos. **Lighthouse mobile local ruidoso e ~5 pontos abaixo da v1** (desktop 98) → medir no PageSpeed da prévia.
- **Decisões tomadas sem o Felipe:** D1 = A "A digital", D2 = as 5 aplicações, D3 = ao vivo, D4 = capas escolhidas por pontuação + revisão. **D5–D8 não inventados** (ver roadmap, seção "Execução" e seção 11 "Copy a confirmar").
- **Não tocado (sagrado):** `shared/auth.js`, `shared/roles.js` (ainda manda editores para `/blog-generator`), `vercel.json`, `package.json`.
**Arquivos novos:** `api/_lib/auth.js`, `api/bunny/scan.js`, `assets/js/{flags,services}.js`, `assets/js/film/{hero-studio-v2,pattern-floor,pattern-data,apps,process-story,brazil-dots}.js`, `lab/apps/index.html`, `scripts/media/{frame-candidates.mjs,score-frames.py,upload-covers.mjs,pattern-centerlines.py,pattern-svg.mjs}`, `scripts/data/brazil-dots.mjs`, `scripts/qa/{lib,capture,check}.mjs`, `scripts/qa/dead-zone.py`.
**Arquivos modificados:** `index.html`, `assets/js/{site,motion,hero-film,process}.js`, `assets/js/film/hero-studio.js`, `api/upload-frame.js`, `admin/admin-v4.js`, `bora/index.html`, `site-content.json`, `design-tokens.json`, `legacy/V1/portfolio/index.html`, `scripts/build.js`, `robots.txt`, `.planning/docs/roadmap-filme-servicos-processo.md`.

---

### 2026-12-15 — Roadmap v2: abertura/final do hero, capas, Serviços e Processo (só planejamento)
- [x] Diagnóstico + roadmap em `.planning/docs/roadmap-filme-servicos-processo.md` (9 fases, decisões D1–D8, invariantes, critérios de aceite).
- Conceito proposto: "O traço" — a abertura vira o pattern da marca vivo em plano zenital que se desfaz num traço vermelho; final com 5 aplicações diferentes geradas ao vivo (ident, stories, motion kit, interface, palco LED); saída em cascata; Serviços como "moldura que cresce"; Processo num palco único com mapa do Brasil (time 1 → 20+). Nova curva "Acento" 88/88 = `cubic-bezier(0.88,0,0.12,1)`.
- Encontrado: **`api/upload-frame.js` aceita upload sem login só com Referer forjado** (corrigir na Fase 0); `/portfolio/isla` (hero) não existe; `aspect` errado em 3 vídeos verticais no `site-content.json`; Media Scanner do admin chama endpoint inexistente.
- Capas: formatos corretos; o problema é a escolha do quadro (análise por cartão no roadmap).
**Nenhum código alterado.** Próximo: Felipe responde D1–D8 e aprova a Fase 0.

---

### 2026-12-08 (noite) — Search Console, Bing e IndexNow
- [x] **Google Search Console:** propriedade de domínio `pelimotion.art` verificada (TXT automático via Cloudflare); sitemap enviado (status inicial "Não foi possível buscar" — arquivo validado: 200, XML ok, deve atualizar); indexação solicitada para `/` (já no Google), `/?lang=en` e `/portfolio`.
- [x] **Bing Webmaster:** site importado do GSC (login Google), sitemap enviado (em processamento).
- [x] **IndexNow:** chave `425f7a8c4dbb9bf1b374b194f80769f4.txt` na raiz; 38 URLs aceitas (HTTP 202).
- **Como o agente controla o navegador:** a extensão Claude in Chrome não funciona no Vivaldi (grupos de abas incompatíveis). Usar Chromium com perfil próprio no SSD e porta de depuração: `open -na /Applications/Chromium.app --args --user-data-dir=/Volumes/PLM_SSD_01/Cache/claude-browser-profile --remote-debugging-port=9333`, e Playwright `connectOverCDP('http://127.0.0.1:9333')`. O perfil já tem login no Google/Bing.

---

### 2026-12-08 (tarde) — Novo final do hero ("Corte final"), blog removido, testes Windows/Android
**Feedback do Felipe:** o final do hero era um zoom no vídeo da Suzano (baixa resolução) que escurecia até o preto — pouco impacto, sem fechamento narrativo.
**O que foi feito:**
- [x] **Corte final (T ≥ 0,865):** num tempo forte, todas as telas cortam juntas dos trabalhos para *monitores ao vivo do set* — a mesma marca 3D, cada formato com o próprio enquadramento (16:9 plano médio, 9:16 detalhe vertical, 1:1 plongée em 3/4, LED 21:9 plano geral com teleobjetiva). Os monitores são render-to-texture em HDR (tone mapping na passagem principal = mesma luz do set); o cursor/arraste move o refletor e muda todas as telas ao mesmo tempo; o metrônomo bate em todas. A grua sobe e recua até o plano geral do estúdio — sem zoom, sem véu preto. Cartão final: "Uma marca, todos os enquadramentos, o mesmo compasso." + "Ver os trabalhos" / "Começar um projeto" (dica de interação por mouse ou toque).
- [x] Custo: monitores só renderizam depois do corte (nível médio: quadro sim, quadro não), sombra calculada uma vez por quadro, variações de shader pré-compiladas na abertura (Firefox: pico no corte 183 → 83 ms em software; Chromium médio 4× CPU: 16,8 ms máx.). Celular: layout retrato ajustado (9:16 não cobre mais o 16:9).
- [x] **Blog removido:** `en/blog/*` apagado; rewrites do blog saíram do `vercel.json` e entraram 301 `/blog*` → `/` e `/en/blog*` → `/?lang=en`; `build.js`, `design-tokens.json` (blog_assets), Deploy Hub do admin, README e CLAUDE.md atualizados; pasta local `blog/` (só assets, ignorada) movida para `_BACKUP_PARA_REMOVER/blog-local-assets`.
- [x] **Testes de dispositivo (locais):** Windows sem GPU (SwiftShader) e GPU bloqueada → hero estático, sem erros; Android médio emulado (412 px, 4× CPU) → nível médio, 60 qps; QA 6 configurações (Chromium claro/escuro/reduzido/mobile, WebKit, Firefox) axe 0, sem erros de JS; html-validate ok.
**Pendências:** `shared/roles.js` (sagrado, não tocado) ainda manda editores para `/blog-generator`, que não está publicado — decidir destino. Media Scanner do admin chama `/api/blog/gallery`, que não existe (já quebrado antes desta sessão).
**Arquivos:** `assets/js/film/hero-studio.js`, `assets/js/hero-film.js`, `index.html`, `vercel.json`, `scripts/build.js`, `design-tokens.json`, `admin/admin-v4.js`, `README.md`, `CLAUDE.md`, `en/blog/*` (removidos), `STATUS.md`.

---

### 2026-12-08 — Bateria de desempenho, SEO, mobile e realismo do render
**Auditoria inicial (produção):** Lighthouse mobile 55 (TBT 6,3 s; `getPointAtLength` × 1.800 travava 4,6 s), CSS de fontes do Google bloqueando a renderização, JS sem versão sob cache imutável de 1 ano, sitemap com URLs 404 do blog, www e sem-www duplicados, `/portfolio` sem canonical.
**O que foi feito:**
- [x] **Desempenho:** amostragem do contorno reescrita (4,6 s → 2 ms); fontes hospedadas no domínio (woff2 + preload); entrada do hero em CSS puro (LCP sem esperar JS); filme 3D começa após o load em ociosidade; inicialização do WebGL em etapas (`scheduler.yield`) e shaders com `compileAsync`; geometria do símbolo compartilhada e normais com chave numérica; probe de GPU em cache; relógio só conta perto do contato.
- [x] **Cache:** `scripts/stamp-assets.mjs` (roda no `npm run build`) gera import map com hash de conteúdo + modulepreload do grafo de `site.js` — cache imutável agora é seguro.
- [x] **Bateria/fluidez:** 30 qps em repouso nos aparelhos de nível médio (60 com rolagem/toque), resolução dinâmica com histerese (desce e sobe).
- [x] **Render:** piso com microtextura (rugosidade + grão), sombras de contato sob o símbolo e as telas, luz das telas no piso (escuro); névoa acompanha a distância da câmera (no celular as telas e o Processo sumiam no escuro).
- [x] **Mobile:** alvos de toque de 44 px, safe-area do iPhone, rolagem estável com a barra do iOS, arrastar na horizontal conduz luz/câmera, legenda posicionada pela altura real da barra.
- [x] **SEO:** título/descrição novos (PT/EN), versão inglesa indexável em `/?lang=en` com hreflang + canonical por idioma, JSON-LD em @graph (Organization/ProfessionalService com catálogo de serviços, WebSite, WebPage), sitemap com 38 URLs válidas (portfólio por cliente), redirect 301 www → pelimotion.art, `/portfolio` com canonical/OG e título por rota.
- [x] **A11y:** link focável dentro de `aria-hidden` corrigido; html-validate ok; axe 0 em 6 cenários.
**Arquivos:** `index.html`, `vercel.json`, `sitemap.xml`, `scripts/{build.js,stamp-assets.mjs}`, `assets/fonts/*` (novo), `assets/js/{site,hero-film,process,i18n}.js`, `assets/js/film/{engine,studio,hero-studio,process-sets,targets}.js`, `legacy/V1/portfolio/index.html`, `STATUS.md`.
**Pendências:** `/blog` em produção responde 404 (pasta gerada não está no repositório) — decidir se volta; enviar sitemap no Search Console.

---

### 2026-12-07 (madrugada) — Fase "Filme" concluída: hero na home + Processo "sala de montagem" + publicação
**O que foi feito:**
- [x] **Hero (home):** estúdio 3D guiado pela rolagem e pelo mouse (SC01 Abertura → SC05 Presença) com as peças reais (TV 16:9, stories, feed, UI, LED 21:9) em vídeo/poster da CDN; passagem para Trabalhos; capítulos clicáveis; temperamento (Precisa/Fluida/Enérgica) + som opcional; tema claro (cyc branco, objeto laqueado) e escuro; PT/EN; "Pular filme".
- [x] **Processo (`#processo`):** o mesmo estúdio em plano-sequência com 4 sets (Pesquisa e testes · Pré-produção · Time sob medida · Produção e entrega). A rolagem pelos passos é a agulha; configurador "Quem chega × Escala" refaz o set ao vivo (anel do time abre, LED + refletores entram, entregas acendem); trilho de 4 clipes na base é a linha do tempo clicável; rótulos HTML projetados do 3D.
- [x] **Movimento reduzido (macOS do Felipe tem Reduzir movimento ligado):** o filme continua guiado por rolagem/mouse; saem só respiro de câmera, poeira, grão e autoplay (vídeos passam a ser "scrubados" pela rolagem).
- [x] **Fallbacks:** sem WebGL2 / GPU por software / `?q=off` → hero estático e Processo vira lista editorial; Three.js (vendorizado, ~800 KB) só baixa quando o filme inicia (hero) ou a 900 px do Processo.
- [x] **Limpeza:** removidos `assets/js/{hero-rhythm,hero-formats,hero3d,intro,principles3d}.js` e `lab/filme` (prova de conceito).
**Arquivos:** `index.html`, `assets/js/{site,hero-film,process}.js`, `assets/js/film/{engine,studio,hero-studio,process-sets,targets,sound}.js`, `assets/vendor/three.*`, `STATUS.md`.
**Revisar textos (inventados a partir do método real — confirmar):** frases de entrada por tipo de cliente; papéis do time (lean/grande); mapeamento cliente → entregas; legendas do hero ("Toda marca começa num palco vazio.").
**Limites conhecidos:** medido só em GPU Apple (Chromium/WebKit/Firefox); falta Windows/Android médio. Em celular o hero e o Processo usam o nível médio (sem sombras de 2048).

---

### 2026-12-07 (noite, rev. 2) — Passo 1 refeito: "O palco" (estúdio 3D real, minimalista)
**Feedback do Felipe:** a versão de partículas ficou "brega e over"; pediu minimalismo, ambiente 3D real, bom gosto de design premiado. Disse também que nada animava.
**Causa do "nada anima":** o macOS dele está com **Reduzir movimento ligado** (`defaults read com.apple.universalaccess reduceMotion` = 1); a página mostrava de propósito um quadro parado. O hero antigo provavelmente também ficava quase parado para ele.
**Decisão:** com movimento reduzido o filme continua guiado pela rolagem e pelo mouse; só saem câmera respirando, poeira e grão animado, e o metrônomo cai para 45% de amplitude.
**O que foi feito:**
- [x] Removidos `assets/js/film/{particles,post,type,hero-shots}.js` (versão rejeitada). `targets.js` enxugado (contorno + Shape).
- [x] `engine.js` reescrito: render direto com antialias, AgX, sombras VSM, névoa, ambiente de softboxes neutro, cursor projetado no chão.
- [x] `hero-studio.js` (novo): ciclorama de estúdio; SC01 palco no escuro, luzes sobem, cursor = lanterna no piso; SC02 grua + fita vermelha marca o lugar (marcação de cena, único vermelho do filme); SC03 o contorno é riscado no chão; SC04 o corpo sobe do risco (varredura), se levanta e marca o compasso como metrônomo (Precisa/Fluida/Enérgica); o cursor gira o refletor e a sombra varre o piso; clique = tempo forte. Câmera numa curva Catmull-Rom amarrada à rolagem.
- [x] `lab/filme/index.html`: sem letterbox/REC/palavra gigante; vinheta + grão em CSS; legenda de abertura nova: "Toda marca começa num palco vazio." (confirmar).
**Testes:** pixels mudam com rolagem, tempo real e mouse em modo normal e reduzido; Chromium/WebKit/Firefox 60 qps sem erros; rolagem contínua p95 16,7 ms; axe 0; build ok.
**Pendências:** composição no celular em retrato (símbolo pequeno, controles ocupam metade da tela) → Passo 4. Medir em GPU Windows/Android.

---

### 2026-12-07 (noite) — Fase "Filme", Passo 1 [SUBSTITUÍDO pela rev. 2]: motor + prova visual do hero (`/lab/filme`)
**Plano aprovado (4 passos):** 1 motor + prova isolada · 2 hero completo na home (Presença + corte casado para Trabalhos) · 3 Processo como "sala de montagem" (timeline de NLE + claquete) · 4 polimento, mobile, testes, preview.
**Decisões assumidas (Felipe não respondeu, seguiu a recomendação):** um filme único (as mesmas partículas atravessam hero e Processo); rolagem longa com "Pular filme"; no hero só Temperamento + Som ("Ver o sistema" sai do hero). O filme é sempre escuro (cinema), mesmo no tema claro.
**O que foi feito:**
- [x] `assets/js/film/` (novo, ~76 KB sem minificar, Three.js vendorizado):
  - `engine.js` — renderer WebGL2, níveis de qualidade (alto 65k partículas · médio 16k · desligado sem WebGL2/float ou com GPU por software), DPR adaptativo, rolagem → linha do tempo com inércia, cursor (posição, velocidade, presença), ambiente de estúdio procedural (softboxes p/ reflexos).
  - `particles.js` — GPGPU (posição/velocidade em texturas float): alvos campo/traço/contorno/volume, curl noise, mola criticamente amortecida, cursor (lanterna na estática, repulsão + redemoinho + arrasto), ondas de choque; desenho com profundidade de campo (bokeh por círculo de confusão).
  - `post.js` — Echo (feedback máx. + zoom), bloom dual filter, streak anamórfico, aberração cromática radial, halation, granulação, gate weave, ACES.
  - `type.js` — palavra do capítulo numa placa 3D com entrada/saída em slit-scan e RGB split; a velocidade da rolagem rasga as faixas.
  - `hero-shots.js` — decupagem (SC01 Abertura: estática + timecode; SC02 Posição: fluxo, dolly, rack focus, traço vermelho acha direção; SC03 Ideia: o traço escreve o PLM e o campo se prende atrás da cabeça; SC04 Ritmo: volume + cromo negro com luz no cursor, batida por temperamento, Enérgica anima "em dois"/12 qps). Pré-compila shaders.
  - `sound.js` — trilha sintetizada opcional (drone que abre com o filme, whoosh pela velocidade da rolagem, kick no tempo forte).
- [x] `lab/filme/index.html` (novo, `noindex`): H1 em máscara, letterbox 2.39, HUD com cena e timecode, legendas de filme (sem sobreposição), trilho de capítulos clicável, Pular filme, fallback estático e quadro único em movimento reduzido. `?q=high|mid|off`, `?debug`.
**Testes:** Chromium/WebKit/Firefox 60 qps sem erros; rolagem contínua pelo filme p50/p95/máx 16,7/16,8/16,8 ms (após pré-compilação; antes havia pico de 667 ms); mobile 390 sem overflow; axe 0 (normal e reduzido); `npm run build` ok. Medido numa GPU Apple — falta medir em notebook Windows/Android médio.
**Ajustes a decidir no teste:** intensidade do salto de rolagem rápida (rastros/CA), densidade da estática inicial, legibilidade da palavra gigante atrás da marca, duração (560vh desktop / 480vh mobile).
**Arquivos:** `assets/js/film/{engine,particles,post,type,hero-shots,sound,targets}.js` (novos), `lab/filme/index.html` (novo), `STATUS.md`. Home, `hero-rhythm.js` e `process.js` não foram tocados.

---

### 2026-12-07 (tarde) — Hero guiado por rolagem + Processo interativo
**Hero (`assets/js/hero-rhythm.js`):**
- [x] Três motores sobre a mesma linha do tempo: corre sozinho (tempo real); no desktop o hero fica fixo por ~1,7 tela e a rolagem adianta/rebobina os 4 atos (o tempo real nunca fica para trás dela); clique no capítulo rola até ele.
- [x] Passagem no fim da rolagem: texto e controles saem, janelas se abrem para fora, campo escorre para cima e a marca 3D vem ao centro grande — último plano antes da próxima seção.
- [x] Tipografia: palavra do capítulo gigante em contorno desenhada como trim path (entra/sai por traço), pulsa no Ritmo; profundidade pelo mouse (palavra recua, janelas avançam, 3D inclina).
- [x] Clique em área vazia = tempo forte manual (onda que empurra as partículas do campo + som se ligado).
- [x] Mobile (<900px), movimento reduzido e telas baixas (<620px): sem fixação; hero segue autônomo.
**Processo (`assets/js/process.js`, novo; seção `#processo` reescrita):**
- [x] Instrumento fixo ao lado dos passos (no mobile, fixo no topo): ~140 partículas que se reorganizam a cada etapa — 01 lente de pesquisa → 3 hipóteses (A/B/C, a mesma marca em 3 curvas) → direção escolhida; 02 storyboard de 6 quadros com a marca em trim path + trilhas de roteiro/direção de arte/cronograma/tecnologia com cabeça de leitura; 03 direção criativa no centro e o time em volta (remoto = órbita aberta, linhas tracejadas; no local = perímetro do espaço, equipe grande); 04 leque de entregas do sistema à experiência no local, colunas acesas conforme o cenário.
- [x] Configurador "Quem chega" (Marca · House · Agência · Produtora) × "Escala" (Remoto e enxuto · Grande, no local): muda o texto de entrada, o time e as entregas, ao vivo. Partículas desviam do cursor; rolagem controla etapa e avanço.
- [x] CTA "Desenhar o meu projeto" → /bora.
**Testes:** Chromium/WebKit/Firefox sem erros (desktop, 390px, movimento reduzido), axe 0 (claro/escuro), 60fps (p95 17,6ms), sem overflow, build ok.
**Revisar textos (inventados a partir do método real — confirmar):** frases de entrada por tipo de cliente; papéis do time (lean: motion, 3D/CGI, edição, som; grande: produção, captação, fotografia, cenografia, técnica LED, operação ao vivo, pós); mapeamento cliente → entregas.
**Ideias para a próxima sessão:** repetir o seletor de escala dentro do instrumento (hoje fica acima dos passos); dar ao Processo uma passagem de saída como a do hero; ajustar o tempo de rolagem do hero após o teste (hoje 170vh).
**Arquivos:** `index.html`, `assets/js/hero-rhythm.js`, `assets/js/process.js` (novo), `assets/js/site.js` (initProcess antigo removido).

---

### 2026-12-07 — Hero "Do ruído ao ritmo"
**O que foi feito:**
- [x] Hero reescrito em torno de ritmo: campo de traços sem compasso → um traço acha direção (Posição) → desenha o símbolo (Ideia) → ganha volume 3D e pulso (Ritmo) → janelas por formato (filme 16:9, stories, feed, UI, LED 21:9) batem no mesmo tempo forte (Presença). Linha do tempo funcional: capítulos clicáveis, rebobinar grátis.
- [x] Interação: cursor abre clareiras e injeta energia; temperamento (Precisa · Fluida · Enérgica) muda cadência, curva e espessura de tudo; som opcional desligado por padrão; hover numa janela mostra área segura/spec. Miniaturas Suzano/BMW/Funky Room acendem por compasso (vídeo só toca aceso; sem vídeo em Save-Data/2G/movimento reduzido).
- [x] Testes: Chromium/WebKit/Firefox sem erros em desktop, mobile 390 e movimento reduzido; axe 0 (claro/escuro); 60fps (p95 17,6ms); build ok.
**Pendências:** revisar textos (lead, legendas, nomes dos temperamentos); decidir apagar `hero-formats.js`, `intro.js`, `principles3d.js`.
**Arquivos:** `index.html`, `assets/js/hero-rhythm.js` (novo), `assets/js/site.js`.

---

### 2026-12-06 (madrugada) — Revisão de design: menos seções, cada uma com propósito
**Diagnóstico (com o Felipe):** a seção 3D "Método" parecia travada (loop com corte, marca espelhada, rolagem longa) e falsa (curvas de easing não são o método real); repetia o hero; o símbolo aparecia 5×; a faixa repetia o conceito de formatos; itálico serifado virou tique.
**O que foi feito:**
- [x] Removidos: seção Método 3D, faixa cinética, símbolo gigante do encerramento e intro (o hero é a abertura).
- [x] **Hero:** palco alterna o ident (traço → forma → volume 3D, sem cortes nem espelhamento, reage ao cursor, reorganiza em qualquer proporção pela alça) e as 4 peças reais da UniBrasil no formato veiculado (TV 16:9, stories 9:16, DOOH 2:1, totem 9:16) com timecode real. 3D (`assets/js/hero3d.js`) carrega após o load, em idle; sem WebGL/movimento reduzido/economia de dados → 2D. Link "Case UniBrasil".
- [x] Case UniBrasil saiu de Trabalhos (agora está no hero). Cards mantidos em 3 colunas: prévias 16:9 são 480×270 (ampliar borraria).
- [x] **Serviços (5):** motion system e motion kit · campanhas (com captação) · CGI e filme · **eventos e experiências** (cobertura, telões, live display, salas imersivas) · parceria com agências e produtoras.
- [x] **Nova seção "Como trabalhamos"** com o processo real do Felipe (pesquisa e testes → pré-produção → time e estrutura sob medida → produção e entrega) e tipos de cliente; linha avança com a rolagem e acende cada etapa. Nav ganhou "Processo".
- [x] Itálico só no H1 e no "Bora conversar.".
- [x] Testes: Chromium/WebKit/Firefox sem erros (vídeos tocam no WebKit/Firefox; o Chromium de teste não tem H.264), 55/55 revelações, axe 0 (claro/escuro), html-validate ok, movimento reduzido ok, 60fps (p95 ~18,7ms), build ok.
**Pendências:** revisar textos de Serviços/Processo; prévias 720p dos cards 16:9; reel novo; horário 9h–19h; link Gigantera.
**Arquivos:** `index.html`, `assets/js/{hero-formats,site,kinetic}.js`, `assets/js/hero3d.js` (novo). Sem uso (apagar após aprovação): `assets/js/{intro,principles3d}.js`.

---

### 2026-12-06 (noite) — Rodada de movimento: intro, Método 3D, cinética e encerramento
**O que foi feito:**
- [x] **Intro (1×/sessão, ~1,3s, pulável):** o símbolo PLM se desenha no centro e voa (FLIP) até o logo do nav; a página revela por baixo da cortina. Desligada com movimento reduzido ou link com âncora; failsafe em CSS.
- [x] **Seção "Método" (3D, entre Trabalhos e Serviços):** seção fixa guiada pela rolagem com as 3 curvas do sistema (Arranque · Travessia · Saída) aplicadas ao PLM extrudado em Three.js, cronofotografia em contornos (9 cópias a cada 180ms = a curva visível), gráfico sincronizado e inclinação pelo cursor. Three.js (vendorizado, MIT, r187) só baixa perto da seção; sem WebGL → fallback SVG.
- [x] **Cinética:** títulos entram palavra por palavra em máscara (e reentram ao trocar idioma); letras do H1 e do "Bora conversar." reagem ao cursor com mola; odômetro no relógio do Rio e no readout de formatos; seletor de formato deslizante; linhas das seções se desenhando; mídia dos trabalhos desmascara com escala; 4 formatos do case chegam em sequência; coreografia de hover nos serviços.
- [x] **Faixa cinética** de formatos/mídias (velocidade e inclinação reagem à rolagem) e **encerramento** com o símbolo se desenhando pela rolagem antes do rodapé.
- [x] Testes: Chromium/WebKit/Firefox (54/54 revelações, 3D ativo, idioma, tema, sem erros), axe 0 violações (claro/escuro), html-validate (standard) ok, movimento reduzido ok, mobile 390px sem overflow, 60fps (p95 ~17ms) no hero/3D/faixa, 1ª tela ~231 KB, `npm run build` ok.
**Arquivos:** `index.html`, `assets/js/{mark,kinetic,intro,principles3d}.js` (novos), `assets/js/{hero-formats,motion,site}.js`, `assets/vendor/three.{module.min,core}.js` (novos).

---

### 2026-12-06 — Reposicionamento da landing: motion branding, sistema de movimento e hero de formatos
**Contexto:** Pelimotion ≠ Gigantera (projeto autoral separado). Tese aprovada: "Como sua marca se move" — o site é a prova do serviço.
**O que foi feito:**
- [x] `index.html` reescrito: H1 real, hero com palco de formatos (16:9 · 9:16 · 21:9 · 1:1 · 4:5 · livre arrastável) onde o símbolo PLM (vetorizado do PNG) é desenhado em trim-path e se reorganiza ao vivo; case UniBrasil "Um sistema. 15 formatos." com 4 formatos reais; grade de trabalhos no formato real de cada peça (skim no hover + player in-place com View Transition); Serviços (4 modelos, incl. parceria com agências); Estúdio (bio humana, números, roster com prévia); Contato (CTA único /bora, relógio do Rio ao vivo + status do estúdio, mapa mantido).
- [x] Sistema de movimento v1: unidade 120ms, curvas enter/exit/move, durações 120/480/960ms — em `assets/js/motion.js`, CSS vars e `design-tokens.json` → `motion`. Overlay "Ver o sistema" expõe curvas e tempos de cada elemento.
- [x] Novos módulos: `assets/js/{motion,cursor,hero-formats,work,i18n,site}.js` (sem dependências). OG 1200×630: `assets/og-pelimotion.jpg`.
- [x] Correções: seta duplicada no CTA, idioma sem flash (HTML em PT + i18n síncrono), menu mobile acessível, cursor nativo preservado em campos/alça, prefers-reduced-motion, focus-visible, skip link.
- [x] Peso: reel de 38 MB e auto-upgrade HQ (até 102 MB) removidos; vídeos com data-src, só tocam visíveis, HQ só no player. 1ª tela: ~207 KB.
- [x] `/portfolio`: Gigantera sai do flagship (tile 1 = UniBrasil master); `goHome()` agora grava `/portfolio` (antes `/`). View Transitions em `/portfolio` e `/bora`.
- [x] `site-content.json`: GIGANTERA, FFMPEG, FRAMES, LSLA → `status: private`; GIGANTERA fora do `clientOrder` (dados preservados).
- [x] Testes: Chromium + WebKit + Firefox (hero, formatos, reveals, player, idioma), axe-core 0 violações (claro/escuro), html-validate ok, 60fps no hero (p95 18,6ms), mobile 390px, reduced-motion, `npm run build` ok.
**Pendências / decisões do Felipe:** reel novo (o de 2021 saiu da home); prazo de resposta e horário (9h–19h seg–sex) exibidos no contato; manter ou remover link "Projeto autoral: Gigantera"; previews 480p dos cards 16:9 (ideal 720p).
**Arquivos:** `index.html`, `assets/js/*` (novo), `assets/og-pelimotion.jpg` (novo), `design-tokens.json`, `site-content.json`, `legacy/V1/portfolio/index.html`, `bora/index.html`, `STATUS.md`.

---

### 2026-10-22 (noite) — Padronização Ouro Mundial, Roster de Clientes, Refinamento de Bio, Headers de Segurança e Deploy
**O que foi feito:**
- [x] **Adição de Clientes de Destaque:** Inseridos **SPFW**, **Unibrasil** e **Shell** no portfólio oficial, sincronizados em:
  - `.about-brands` em `index.html`.
  - `clientMarquee` em `site-content.json`.
  - Marquees contínuos de todas as 4 páginas de currículo (`Curriculum/index.html`, `cv.html`, `app.html`, `near.html`).
- [x] **Refinamento Curatorial da Bio do Fundador (Seção NÓS):**
  - Ajustado o manifesto e o card de retrato para destacar com fidelidade a **formação em Produção Audiovisual** (UNIVALI) de Felipe Conceição, posicionando a vivência musical precoce como a base que dita o ritmo, suingue brasileiro e movimento cinético de suas criações desde o início.
  - Sincronizado nas versões em Português e Inglês em `index.html` e `site-content.json`.
- [x] **Padronização Estrutural de Pastas & Código:**
  - Script de patch temporário `admin/patch_publish.py` arquivado para `scripts/archive/`.
  - Removidos arquivos de sistema `.DS_Store` em toda a árvore do projeto.
  - Refatorado `scripts/build.js`: inclusão de `/penumbra`, `design-tokens.json` e `media_manifest.json` no empacotamento estático, eliminação de avisos de arquivos faltantes e inclusão de telemetria de build em tempo real (217 arquivos em ~550ms).
- [x] **Cabeçalhos HTTP de Segurança & Cache na Borda (`vercel.json`):**
  - Configurados headers de padrão empresarial: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - Cache imutável (`public, max-age=31536000, immutable`) para ativos de `/assets/` e cache com stale-while-revalidate para imagens e ícones.
- [x] **OpenGraph & Social Meta Tags:** Metatags canônicas, Twitter Cards e OpenGraph (`og:image`, `og:url`, `og:site_name`, `og:description`) padronizadas com a marca oficial `PLM_SIMBOLO_BRANCO.png` em `index.html`, `bora/index.html` e `talk/index.html`.
- [x] **GitHub Actions CI:** Criado `.github/workflows/ci.yml` com Node 20 para verificação contínua de build estático e integridade a cada push/PR para a branch `main`.
- [x] **Documentação Master Atualizada:** `README.md`, `ARCHITECTURE.md`, `STANDARDS.md` e `STATUS.md` completamente alinhados com o ecossistema atual.
- [x] **Build & Deploy:** Compilação com zero erros e deploy de produção publicado no Vercel com sucesso.

---

### 2026-10-21 (madrugada) — Criação do Hub /bora em Black Neumorphism, Atualização de Branding e Higienização do Repositório (14GB Isolados)
**O que foi feito:**
- [x] **Substituição Oficial do Favicon:** O antigo `logo.svg` foi descontinuado do favicon em todos os arquivos HTML do repositório (`index.html`, `bora/`, `Curriculum/`, `briefing/`, `login/`, `ads/`, `admin/`, `legacy/`, `gigantera/`) e substituído por `<link rel="icon" type="image/x-icon" href="/LOGO.ico">` com rewrite de compatibilidade no `vercel.json`.
- [x] **Substituição de todas as Logos para `PLM_SIMBOLO`:** Barra de navegação e componentes visuais migrados para `PLM_SIMBOLO_BRANCO.png` e `PLM_SIMBOLO_PRETO.png` com alternância automática entre dark/light mode.
- [x] **Criação da Página `/bora` (Black Neumorphic Minimalist):**
  - Mote oficial: `<h1>Bora</h1>` e subtítulo `crescer juntos. Movimente-se com a gente.`.
  - Direção de arte monocromática em obsidiana mate, sem ruído de cores, com sombras extrudadas suaves e relevos cavados (debossed).
  - Padrões oficiais de marca otimizados (`assets/patterns/pattern01_web.jpg`) aplicados em marca d'água sutil (4%).
  - Audio haptics com síntese harmônica senoidal nativa (Web Audio API) com controle de áudio.
- [x] **Questionário de Escopo com Desacoplamento de Preço & Protocolo Único:**
  - O questionário não expõe preços públicos ao cliente.
  - Gera automaticamente um protocolo de atendimento `BORA-26-XXXX`.
  - Dispara os dados para o e-mail do estúdio com o protocolo no assunto.
  - Tela de conclusão com saída dupla: **"Conversar no WhatsApp com meu Protocolo"** (o WhatsApp abre com o código inserido para você localizar o e-mail em 1 segundo) ou **"Aguardar retorno por e-mail"**.
- [x] **Substituição do Link de Contato no Menu:** O menu principal agora direciona para `/bora` sob o rótulo **Contato**.
- [x] **Higienização do Repositório & Pasta de Backup (`_BACKUP_PARA_REMOVER/`):**
  - Isolados mais de **14 GB** de arquivos pesados que não eram mais necessários na raiz (`Medias Portfolio/` com 14GB de vídeos já na CDN, `Site Antigo` com 762MB, `.venv_cropper` com 69MB, audits e arquivos de teste).
  - Criado `_BACKUP_PARA_REMOVER/README_BKP.md` detalhando cada item e garantindo que o usuário pode retirar a pasta para um drive externo ou excluí-la com segurança total.
  - Proteção ativada em `.gitignore` e `.vercelignore` contra envio indevido de backups.
- [x] **Documentação Sênior:** `README.md`, `ARCHITECTURE.md`, `STANDARDS.md` e `STATUS.md` completamente alinhados com o estado da arte do projeto.
- [x] **Build & Teste:** `npm run build` executado e validado com sucesso.

---

## 📝 HISTÓRICO DE SESSÕES

### 2026-09-16 (tarde) — Simplificação da Intro (Morphing Dock) & Redesenho da Inspeção de Obras (Placard Lateral)
**O que foi feito:**
- [x] **Header e Taglines da Intro Limpos:** Removido o badge repetitivo `[GIGANTERA] • PAVILHÃO DIGITAL` e a tagline `"Concreto, luz e som..."`. Mantido o título nobre `GIGANTERA` e o statement `"Um pavilhão. Não um portfólio."`.
- [x] **Ocultação da Bottom Bar no Início e Animação de Morphing:** A barra inferior (`MinimalBottomBar`) agora permanece 100% oculta enquanto o tutorial inicial estiver ativo. Ao clicar com o mouse (em qualquer ponto do card ou fundo), o tutorial desliza suavemente para baixo em 450ms (`translateY + scale + blur`) transformando-se diretamente na barra inferior do minimenu tático para continuidade cognitiva do usuário.
- [x] **Cluster de Ações de Entrada Intuitivo:** Botão primário com cantos arredondados e acabamento dourado `ENTRAR NO PAVILHÃO` e link secundário sutil `[TAB] Ver acervo em grade`.
- [x] **Ficha Curatorial em Flanco Lateral (Centro 100% Desobstruído):** A ficha de detalhes da obra (`CinemaView`) foi desacoplada do centro da tela e reposicionada como um placard de galeria no flanco esquerdo (`position: fixed; left: 28px; bottom: 74px; width: 380px`), deixando todo o centro do viewport (onde a obra 3D gira e flutua) completamente livre de poluição visual.
- [x] **Correção Definitiva do Atalho I (Universal):** O estado `isCinemaInfoOpen` e a ação `toggleCinemaInfo()` foram elevados para a store Zustand global (`useAppStore`), e integrados tanto no `playerController.ts`, `GalleryScene3D.tsx` (listener de captura) quanto no `CinemaView.tsx`, garantindo que apertar `I` alterne a exibição da ficha técnica instantaneamente em qualquer contexto.
- [x] **Auto-Recolhimento com Timer Generoso (8.5s):** A ficha curatorial é recolhida suavemente após 8.5s de leitura, pausando automaticamente caso o mouse esteja sobre a interface (`hover`) e recolhendo-se para o mini-dock inferior tático (onde pode ser reaberta via `[ⓘ FICHA TÉCNICA (I)]`).
- [x] **Build & Deploy:** Compilação do bundle de produção com sucesso (`npm run build`) e sincronização via push no GitHub para deploy automático na Vercel.

---

### 2026-09-16 (manhã) — Reformulação Master da Versão Mobile do Gigantera & Deploy em Produção
**O que foi feito:**
- [x] **FOV Vertical Adaptativo Dinâmico:** Câmera Three.js ajusta o campo de visão dinamicamente de 55° até 74° em telas retrato (`aspect < 1.0`), preservando a magnitude arquitetural, skylights e reflexos no piso em celulares sem distorção.
- [x] **Mobile Bottom Dock 2.0 (Thumb Zone):** Interface inferior ergonômica com strip de setores no topo (`1 · SOM`, `2 · VÍDEOS`, `3 · STILLS`), stepper central com botão `VER [⌕]`, botões rápidos de utilitários (`GIRO`, `CD`, `ACERVO`, `GUIA`) e gaveta tátil (*bottom sheet*) com carrossel snap de obras e tracklist das 17 faixas de áudio com reprodução direta.
- [x] **Interação Tátil 3D Direta (Raycasting Touch):** Toques na tela (`onTouchTap`) projetam coordenadas NDC diretamente para vitrines suspensas, chão, estação de escuta e faixas do CD Jewel Case sem depender do mouse.
- [x] **Pinch-to-Zoom e Gestos Táteis no CinemaView:** Implementado zoom por pinça com dois dedos de 0.85x a 3.5x, toque duplo para lupa analítica 300% e swipe lateral para pranchetas de still.
- [x] **Ergonomia e Eliminação de Resquícios Desktop:** Tela inicial de entrada, modal de guia e POV do CD 3D substituíram atalhos de teclado (WASD, E, TAB, R, mouse) por convenções táteis nativas e botões de toque dedicados. Bloqueio definitivo de `requestPointerLock` em mobile.
- [x] **Validação, Build e Deploy Online:** Build limpo com zero erros TypeScript (`npm run build`), atualização dos scripts de empacotamento estático e deploy sincronizado na Vercel em produção (`https://www.pelimotion.art/gigantera`).

---

### 2026-09-16 (madrugada) — Setores Frontais, HUD TV (Médio/Alto), Tutorial Dark, Sobre/Contato e Raycasting Contínuo
**O que foi feito:**
- [x] **Navegação Frontal nos Setores (1, 2 e 3):** Corrigido o ângulo de visão e coordenadas do `warpToSector` para que o visitante caia exatamente de frente para a obra/vitrine correspondente ao invés de vê-la de perfil ou de lado.
- [x] **HUD de Qualidade Gráfica com Ícone de TV:** Simplificado o controle de gráficos para 2 opções objetivas (**Médio** e **Alto**), removido o contador de FPS e adicionado o ícone minimalista de TV (`Tv` do lucide-react), com background escuro idêntico aos demais elementos do menu superior.
- [x] **Remoção de Callouts de Mira e Elementos Verdes:** Eliminada a mensagem intrusiva de clique para ativar a mira e removido qualquer traço, borda ou stroke verde, mantendo a paleta sofisticada em tons neutros, titânio e âmbar.
- [x] **Tutorial Inicial Redesenhado:** O modal de guia de controles foi totalmente redesenhado no padrão de design system do site (vidro fosco fumê escuro, bordas finas translúcidas, tipografia Manrope e Space Mono, keycaps táteis de alta fidelidade), substituindo os tons bege/cinza.
- [x] **Menu "Sobre / Contato" Transformado em Dossiê do Projeto:** O antigo menu de contato foi expandido para um dossiê conceitual completo com a descrição institucional e curatorial do Gigantera, detalhes de sua gênese transmídia, ficha técnica, localização física na Toca.hub (Florianópolis) e botão direto de contato via WhatsApp.
- [x] **Raycaster Contínuo Durante Movimento:** O sistema de detecção de intersecção das obras agora é avaliado a cada quadro de animação, permitindo que a obra sob a mira do jogador seja realçada ao caminhar (WASD) mesmo se o usuário não mover fisicamente o cursor do mouse.
- [x] **Prevenção de Clipping das Obras com o Piso:** Ajustada a elevação Y de todas as vitrines no pavilhão tridimensional, garantindo espaçamento limpo entre a base das artes e as placas de identificação no piso.
- [x] **Reflexos Realistas de Piso de Concreto:** O refletor do piso foi aprimorado com máscara procedural de imperfeições, granulação mineral e reflexo atenuado, reproduzindo a estética de piso de museu em concreto queimado polido.
- [x] **Validação e Build:** Compilação bem-sucedida (`npm run build`), zero erros no TypeScript e geração dos bundles de produção em `gigantera/assets/`.

---

### 2026-09-15 (noite) — Iluminação Raytracing, Móvel CD Texturizado, Trajeto Serpentino, Atalhos Frontais, Top Bar e Callout de Mira
**O que foi feito:**
- [x] **Iluminação Suave Raytracing (Sem Brancos Estourados):** Corrigido o acúmulo aditivo dos feixes de luz volumétrica (limitado a 3 claraboias selecionadas com opacidades 0.012/0.025 e tom âmbar aquecido). `visitorLight` ajustado para 0.28-0.38 (evitando lavar a cena). `sunLight` ajustado para 0.85-1.05. `floorReflector` calibrado para 0.18-0.22, revelando a textura aveludada do piso de concreto polido.
- [x] **Móvel do CD Texturizado com Luz e Sombra:** Criada a função `createPedestalFurnitureTexture(isLight)` para ripado arquitetural vertical de carvalho ebanizado/concreto grafite com micro-granulação e ambient occlusion. Tampo em bronze champanhe escovado. Adicionado `cdSpotLight` dedicado sobre a estação de CD com sombras físicas suaves.
- [x] **Trajeto Serpentino Intercalado:** Espaçamento longitudinal expandido para 10.0m entre obras e 14.0m no portal de transição. As obras alternam estritamente esquerda e direita (sem emparelhamento), inclinadas a 0.20-0.22 radianos para receber o visitante em um fluxo orgânico em S.
- [x] **Atalhos Frontais por Seção:** `warpToSector(sectorId)` atualizado para planar e orientar a câmera diretamente de frente para a peça primária de cada setor (Setor 1 na Estação de CD; Setor 2 na 1ª obra de vídeo; Setor 3 na 1ª obra still).
- [x] **Top Bar de Alta Legibilidade:** `.header-quality-control` com fundo escuro fosco reforçado (`rgba(10, 14, 12, 0.88)`), contador de FPS em 11.5px bold `#ffffff` com dot esmeralda vibrante, botões com 10.5px bold e suporte completo a tema claro.
- [x] **Callout de Mira e Controle (Hero → Docked) com Auto-Dismiss:** Callout com ícone reticular `[+]` e mouse com clique animado. Inicia em destaque central inferior (`bottom: 110px`), desce suavemente para o dock (`bottom: 82px`) ao ser clicado, e se auto-destrói após 20 segundos para manter a visão desimpedida.
- [x] **Validação:** `tsc --noEmit` com 0 erros, build em 363ms.

---

### 2026-09-15 (tarde) — 4 Melhorias de UX: Keycaps, Cursor, Single-Click, Tutorial
**O que foi feito:**
- [x] **Keycaps Hiper-Realistas (T1):** Redesenho completo da classe `.keycap` com morfologia de tecla mecânica real — gradiente vertical côncavo, bevel de luz, borda inferior sólida (`border-bottom: 2px solid`) e efeito `:active` que afunda a tecla 2px simulando o clique tátil. Variantes `.keycap-sm` e `.keycap-xs` atualizadas para herdar a morfologia sem overrides de `!important`.
- [x] **Cursor Grab Inteligente no CinemaView (T2):** Estado local `cursorStyle: 'grab' | 'grabbing' | 'default'` adicionado ao `CinemaView.tsx`. Cursor muda para `grabbing` ao pressionar o botão do mouse na área da obra e retorna para `grab` ao soltar. Ao hover sobre botões e elementos de UI do cinema, o cursor muda para `default`/`pointer`. CSS garante que `button`, `a`, `kbd` dentro do viewport sempre usem `cursor: pointer !important`.
- [x] **Mira com Single-Click (T3):** Corrigido o `playerController.ts` — `prevMouseX/Y` inicializado como `-1` (estado "nunca inicializado") em vez de `0`. Adicionada flag `hasClickedCanvas` que marca intenção do usuário. Após o primeiro clique no canvas, o delta do mouse é rastreado continuamente (sem exigir segurar o botão). Ao receber Pointer Lock, `prevMouseX/Y` é resetado para `-1` para evitar salto inicial de câmera.
- [x] **Tutorial Integrado com Saída de 2s (T4):** `IntroSequence.tsx` agora contém bloco de controles inline (WASD 2x2, mouse look, `E` interagir, `TAB` acérvo) usando as novas keycaps mecânicas. Delay de dismiss atualizado para 2000ms. CSS `.intro-spatial-overlay` atualizado para `transition: 2s cubic-bezier(0.16,1,0.3,1)` com `translateY(40vh)` no estado `.is-gliding-down`.
- [x] **Validação e Build:** `npx tsc --noEmit` (0 erros) + `npm run build` (368ms, limpo) + commit + push → deploy automático no Vercel.

**Commit:** `b14ca52` feat(gigantera): hyper-realistic keycaps, grab cursor in cinema, single-click mouse look, integrated tutorial with 2s exit

---

### 2026-09-15 — Aceràvo 3D In-Scene, Matriz 4x2 com Reflexos e Otimizações de UX
**O que foi feito:**
- [x] **Acervo 3D In-Scene no Mesmo Ambiente (TAB):** O modo Acervo agora ocorre 100% dentro do pavilhão tridimensional, eliminando escurecimento de fundo e desfoque. A câmera desliza suavemente para a posição frontal panorâmica `(0, 0.6, 9.5)`.
- [x] **Coreografia Espacial das Vitrines em Matriz 4x2:** As vitrines do pavilhão se movem do corredor e se organizam em uma grade frontal suspensa em `z = 0` com reflexos espelhados no chão de vidro (`floorReflector`), reproduzindo com fidelidade a simulação curatorial.
- [x] **Desativação de Mira e Liberação do Cursor do Mouse:** O Pointer Lock é liberado e o retículo central é ocultado no Acervo. O visitante navega livremente com o cursor do mouse sem precisar andar nem mirar.
- [x] **Raycasting 3D com Elevação Tátil:** Passar o mouse sobre as vitrines da grade eleva a peça no eixo Z (`z += 0.35m`), escala (`1.03x`), toca som de tick procedimental e um clique direto abre o modo `CinemaView`.
- [x] **Interface de Portfólio Artístico Completo:** Adicionada barra de filtros brutalistas (`TODAS AS OBRAS [26]`, `STILL [6]`, `VÍDEO [3]`, `SOM [17]`), gaveta de áudio com as 17 faixas autorais e botões de portfólio (`[BIO / ARTISTA]`, `[MEDIA KIT]`, `[SALA 3D (TAB)]`).
- [x] **Correções Críticas de UX no CinemaView e Pavilhão:**
  - Corrigido o botão de fechar do `CinemaView` para impedir que abra a tela de contato acidentalmente.
  - Eliminada a linha/corte na moldura preta das obras via ajustes de renderOrder, z-offset e gradiente radial.
  - Teclas numéricas `[1]`, `[2]`, `[3]` ativadas para navegação direta entre setores.
  - Removido minitutorial duplicado do canto direito.
- [x] **Validação e Build:** `npm run build` e `npx tsc --noEmit` executados e validados com 100% de sucesso.

**Próxima Sessão (Demandas Registradas pelo Usuário):**
1. **Cursor Criativo/Inteligente no CinemaView:** Visual de mão de arrasto para orbitar perspectiva da obra com chaveamento inteligente para ponteiro comum sobre botões e menus.
2. **Correção do Clique para Mira (Single-Click):** Ativação imediata do modo de olhar livre com o movimento do mouse a partir de um único clique (sem exigir clique-e-arraste).
3. **Tutorial Inicial Integrado com Saída Elegante:** Aumentar tempo de tela segundo boas práticas, integrar o minitutorial central inferior no card inicial e animar a transição com saída de 2s e deslocamento do badge para o rodapé.
4. **Keycaps Físicas Hiper-Realistas:** Redesenhar visualmente todos os atalhos de teclado (`[TAB]`, `[E]`, `[1]`, `[2]`, `[3]`, `[WASD]`, `[ESPAÇO]`, `[ESC]`) com estética mecânica tátil realista.

---

### 2026-09-13 — Documentação Master & Atualização de Graphify
**O que foi feito:**
- [x] **Criação do `README.md` e `ARCHITECTURE.md` na Raiz:** Documentação exaustiva com diagramas Mermaid, especificações de WebGL, topologia de áudio, regras da Bunny CDN e guia passo-a-passo para desenvolvedores sênior e diretores criativos.
- [x] **Atualização de Orquestração (`CLAUDE.md` e `STATUS.md`):** Matriz de subprojetos alinhada à produção atual.
- [x] **Atualização do Grafo de Conhecimento (`graphify`):** Reindexação completa de nós, arestas, AST e comunidades para onboarding autônomo de desenvolvedores.

---

### 2026-09-12 — Resolução Crítica de Cota Vercel & Migração Bunny.net CDN
**O que foi feito:**
- [x] **Diagnóstico da Cota de 9,23 GB / 10 GB:** Identificado consumo de Fast Origin Transfer causado por 17 faixas de áudio MP3 locais e 62 MB de arquivos WebAssembly (`ffmpeg-core.wasm`).
- [x] **Upload Completo na Bunny.net CDN:** Todas as 17 faixas full e 17 previews enviados com suporte a *HTTP Byte-Range Requests (206)* e CORS liberado.
- [x] **Redução de 88,6% do Repositório Git:** Remoção de 133 MB de binários pesados do Git (encolhendo de 149 MB para ~17 MB).
- [x] **Blindagem do `.vercelignore`:** Exclusão rigorosa de `.wasm`, `.mp3`, `.mp4` e pastas de desenvolvimento. Deploy do site agora transfere apenas ~17 MB.
- [x] **Mobile Spatial Experience & Modo Loupe:** Navegação adaptativa com giroscópio, *stepper glide* de visualização e prancheta multi-folha.
- [x] **Garantia de Roteamento Online (`vercel.json`):** Adicionado redirect e rewrites dedicados para `/gigantera` e `/gigantera/` apontando para `/gigantera/index.html` estático, garantindo resolução imediata e sem erro 404 em produção na Vercel (`www.pelimotion.art/gigantera`).
- [x] **Sincronização Online:** Build de produção validado (`tsc && vite build`) e enviado via GitHub para deploy automático na Vercel.

---

### 2026-09-11 — Identidade Visual Brutalista Artística Experimental (`/gigantera/`)

**O que foi feito:**
- [x] **Tipografia Brutalista Escultural:** Pareamento de alto impacto entre `Syne` (800 ultra-pesada experimental), `Fraunces` (com eixos dinâmicos de erosão) e `Space Mono` (telemetria e índices tabulares).
- [x] **Grafismos de Retículo (Viewport Framing):** Quatro cantoneiras heráldicas/técnicas nos cantos do viewport (`┌ ┐ └ ┘`) com coordenadas cartográficas, indicador de taxa de quadros (FPS) e índices de estrato.
- [x] **Régua Batimétrica Vertical Brutalista:** Eixo milimétrico na margem direita com marcas de escala (`0000M` a `4000M`), nós de salto táctil por estrato e agulha de profundidade em tempo real (`[⌖ 0421M]`).
- [x] **Painel de Contexto Brutalista (Ambient Specimen HUD):** Bloco estético de alta legibilidade com vidro fosco escuro, borda de ouro cáustico, índices bracketed (`[STRATUM // 01]`) e telemetria barométrica.
- [x] **Floating HUD Dock Brutalista:** Geometria retangular estrita com cantoneiras em cruz (`+`), medidor com zeros à esquerda (`0421 M`), botões segmentados com preenchimento invertido no hover.
- [x] **Dossier de Inspeção Brutalista (`ErosionModal`):** Dossier de arquivo de espécime com cantoneiras de corte, tabela de suporte/cronologia e botão de retorno escultural.
- [x] **Monólitos 3D Wireframe:** Adicionadas arestas wireframe arquiteturais de 0.38 de opacidade em ouro cáustico em volta de cada moldura monolítica 3D.
- [x] Verificado visualmente no navegador com subagente sem qualquer quebra e integridade 100% preservada no site raiz.

---

### 2026-09-11 — Implementação da Experiência Gigantera (`/gigantera/`)

**O que foi feito:**
- [x] Scaffold 100% autocontido em `/gigantera/` (Vite + React + TS) com zero risco ou alteração nas rotas do site principal
- [x] **Ambiente 3D Oceânico Espacial:** Navegação contínua em Three.js pelo oceano com luz volumétrica, teto cáustico, assoalho basáltico e 9 monólitos físicos reflexivos para as obras
- [x] **Física de Areia nos Cantos da Tela:** Simulação de 2.000 partículas granulares com acúmulo nas quinas e avalanches inerciais reativas à câmera e ao cursor
- [x] **Floating HUD Dock:** Barra flutuante de vidro fosco com profundímetro contínuo em metros e bar, salto de estrato suave e detecção de obras no hover
- [x] **Fase 6 — Obras Reais do Artista:** Curadoria estratégica do acervo `Pipeline Gigantera` (Espinhaço, Zimbro e Notalgia) distribuídas nos 3 estratos oceânicos
- [x] Pilar 4: Transições por erosão física de ruído procedural com eixos dinâmicos da tipografia Fraunces
- [x] Acessibilidade: Modo "Água Parada" (prefers-reduced-motion e toggle manual) e mapa semântico para leitores de tela
- [x] Testes no browser automatizados: navegação funcional e integridade absoluta do site raiz confirmada

**Arquivos criados:** `/gigantera/**` (código fonte, shaders, assets, obras reais, build)
**Arquivos modificados:** `STATUS.md`

---

### 2026-09-11 — Auditoria + Limpeza Organizacional

**O que foi feito:**
- [x] Auditoria completa da estrutura de pastas e estado do git
- [x] 7 arquivos `.md` de planejamento movidos da raiz → `.planning/docs/`
- [x] 3 arquivos `.sql` movidos da raiz → `scripts/database/`
- [x] `.gitignore` atualizado: `Site Antigo/`, `scratch/` adicionados; espaços indevidos corrigidos
- [x] `STATUS.md` atualizado
- [x] ⚠️ **PENDENTE:** `git add -A && git commit` para registrar deleções de `felipe-workspace/`, `wide-image-studio/`, `projetos-backup/` (confirmar antes)

**Arquivos modificados:** `.gitignore`, `STATUS.md`
**Arquivos movidos:** 7 docs → `.planning/docs/`, 3 SQLs → `scripts/database/`

---


**O que foi feito:**
- [x] `admin/admin.js` — bug `download is not defined` corrigido (função `download()` adicionada)
- [x] `admin/admin.js` — CORS corrigido: headers `Cache-Control`/`Pragma` removidos do `getFileSha()`
- [x] `admin/admin.js` — Contact & Social movido de Portfolio Settings → Landing Page
- [x] `admin-v4.js` — Deploy Hub implementado (`showDeployHub()`, `loadDeployStatus()`)
- [x] `admin-v4.js` — Deploy por projeto (`deployProject()`) com update de STATUS.md via GitHub API
- [x] `admin-v4.js` — `softDeploy()` e `fullSync()` implementados (removida versão stub com alert)
- [x] `admin-v4.js` — Media Scanner Bunny.net (`openMediaScanner()`, `renderMediaGrid()`)
- [x] `api/bunny/scan.js` — endpoint serverless criado para listar mídias do storage zone
- [x] STATUS.md de todos os projetos — seção `🚀 DEPLOY LOG` adicionada

**Arquivos criados:** `api/bunny/scan.js`
**Arquivos modificados:** `admin/admin.js`, `admin/admin-v4.js`, `STATUS.md`, `blog/STATUS.md`, `blog-generator/STATUS.md`, `projetos-app/STATUS.md`

---

### 2026-05-16 — Auth Unificado + Roles (raiz)
**O que foi feito:**
- [x] `admin/admin.js` migrado de PIN SHA-256 → Supabase Auth + `profiles.role = 'admin'`
- [x] `admin/index.html` — overlay PIN removido, spinner + email + botão SAIR
- [x] `vercel.json` — rotas `/login`, `/blog-generator` adicionadas
- [x] `shared/auth.js` + `shared/roles.js` criados (usados por todos os subprojetos)
- [x] `login/index.html` — redirect pós-login por role

---

## 🎯 PRÓXIMA SESSÃO

> **Este arquivo é para a raiz (landing + admin). Se a sessão for sobre `wide-image-studio`, use o prompt em `wide-image-studio/STATUS.md`.**

```
[AI_AGENT_BRIEFING.md carregado automaticamente]

# Context: landing-page-agent

📋 STATUS ANTERIOR
Landing e admin estáveis. Auth unificado com Supabase (roles funcionando).
Não há bugs ativos. PIN removido do admin. Deploy Hub e Media Scanner implementados.
Subprojeto wide-image-studio em fase de teste (PRs 1–10 completos) — sessão separada.

🎯 TAREFA DESTA SESSÃO
[DESCREVER AQUI — ex: atualizar seção de portfólio, ajustar design tokens, etc.]

📦 ARQUIVOS RELEVANTES
- `index.html` — landing page principal
- `admin/index.html` + `admin/admin.js` — painel admin
- `admin/admin-v4.js` — Deploy Hub + Media Scanner
- `design-tokens.json` — tokens globais de design
- `vercel.json` — rotas e configuração de deploy
- `shared/auth.js` — auth unificado (cuidado: afeta todos os sistemas)

⏸️  Prosseguir?
```

---

## 🚨 BLOQUEADORES ATIVOS

_Nenhum bloqueador no momento._

---

## 📚 DECISÕES ARQUITETURAIS

### 2026-05-16: Auth unificado via Supabase
- Admin panel migrado de PIN SHA-256 para Supabase Auth
- `shared/auth.js` é o ponto de entrada para todos os sistemas
- Qualquer mudança aqui afeta admin, blog-generator e projetos-app

---

## 🔄 TEMPLATE DE ATUALIZAÇÃO

```markdown
### [DATA] — Sessão N: [TÍTULO]
**O que foi feito:**
- [x] Item completado

**Arquivos modificados:** [lista]
**Próximo passo:** [descrição]
```

---

**Última atualização:** 2026-05-19

---

## 🚀 DEPLOY LOG

| Data/Hora UTC | Operador | Projeto | Status |
|---|---|---|---|

