# Roadmap — Hero v4 "Uma linha, todas as telas"
**Criado:** 2026-12-17 · **Para executar:** próxima sessão em diante · **Branch:** `feat/hero-v4` (sai de `feat/hero-v3`) · **Flag:** `?hero=v4`

> Leitura mínima para o agente que executar: este arquivo → `STATUS.md` (entradas de 2026-12-17) → `assets/js/film/hero-studio-v3.js` (reaproveitar estrutura) → `assets/js/film/engine.js` → `assets/js/hero-film.js` → bloco do hero em `index.html` → `scripts/media/hero-v3-clips.mjs` → `scripts/qa/{lib,check}.mjs`.
> Não ler o projeto inteiro. Não tocar arquivos sagrados (`shared/*`, `vercel.json`, `package.json`, `.env`).

---

## 1. Por que a v3 não passou (feedback do Felipe, 2026-12-17)

> "ta muito obvio e simples e ate meio brega visualmente, a ideia do PLM aparecendo como um rastro de fogo por exemplo. … alem de ser bem motion, com traços 3d e 2D, deve sempre ter animaçao. por exemplo nao ser print e sim videos curtos, ter animaçoes juntos de perspectiva ou dos elementos ja animados mesmo quando nao esta scrollando, reaçao ao movimento do mouse, uso criativo da interatividade pra nunca deixar a tela parada. … divisao de tela, mascaras, elementos correndo, trim paths. … alem de criativo, autentico e coeso narrativamente, uma obra estrategica comercialmente."

**Diagnóstico:**
1. **Metáfora literal.** "O símbolo desenhado com fogo" se explica em 4 palavras, e é isso que soa brega: efeito no lugar de ideia. Regra nova: nenhuma cena pode ser descrita como "logo + efeito" (fogo, neon, brilho, partícula, vidro mágico).
2. **No Mac do Felipe a v3 era uma sequência de fotos.** O Mac dele tem *Reduzir movimento* ligado, e com isso a v3 pausava os vídeos (só andavam com a rolagem), tirava a deriva do pattern e o grão, e desligava o mouse na câmera da Sala (`hero-studio-v3.js`, `syncVideos` e `live = reduced ? 0 : 1`). Sem rolar, nada se mexia. Isso também contraria a regra já registrada de manter o movimento comandado pelo usuário no modo reduzido. → **D1** (seção 8) resolve a política.
3. **Uma coisa por vez.** Cada cena da v3 mostrava uma imagem e um efeito. As referências de hoje sobrepõem camadas que se mexem juntas: vídeo + máscara + traço + texto correndo + reação ao cursor.
4. **O mouse quase não fazia nada.** Na Leitura e no Corte o cursor não mudava nada; na Luz e na Sala, pouco.
5. **Pouco split / pouca composição.** Era quase sempre tela cheia com uma peça. Faltava a linguagem de motion design: divisão de tela, layout vivo, tipografia cinética, trim paths com função.

**O que fica da v3:** o hero estático sem WebGL corrigido, o fallback quando os módulos falham, os créditos "Em cena → case", o pipeline de trechos na CDN, a passagem para Trabalhos (`--hand-m/--hand-h`), o tema claro com palco escuro (`is-dark`), o shader de composição em tela cheia e as medições de QA.

---

## 2. Estudo visual (2026-12-17)

### 2.1 Método
Os sites foram capturados ao vivo com Playwright (Chromium, 1440×900) em 4 pontos de rolagem. Também foram medidas duas coisas:
- **"Parado":** % de pixels que mudam em 1 s sem nenhum input.
- **"Cursor":** % que muda quando o mouse cruza a tela.

Os painéis estão em `/Volumes/PLM_SSD_01/Cache/plm-estudo-visual/2026-12-17/` (`painel-A/B/C.jpg`, `sheet-*.jpg`, `sites.jsonl`). Ficam fora do Git por serem capturas de terceiros.

| Site | Parado | Cursor | O que levar | O que NÃO levar |
|---|---|---|---|---|
| [landonorris.com](https://landonorris.com) (OFF+BRAND, Site of the Year Awwwards 2025) | 12% | 22% | A linguagem gráfica do dono (capacete, assinatura) **intervém sobre a foto real**: máscara de blob que segue o cursor revela o capacete sobre o rosto; assinatura em trim path sobre o retrato; letreiro gigante correndo atrás; linhas topográficas de fundo. | Paleta neon/limão. |
| [studiodumbar.com](https://studiodumbar.com) (DEPT) | 16% | 16% | O hero **é o trabalho**: loops curtos de motion em tela cheia (linhas cinéticas, tipografia 3D, formas tracejadas) trocando no ritmo. | O "CLOSE YOUR EYES" com glow neon. |
| [koto.studio](https://koto.studio) | 97% | 99% | Diagrama de **nós + linhas** se construindo (trim path com pontos de controle) — a ferramenta do designer à mostra; nunca para. | — |
| [locomotive.ca](https://locomotive.ca) | 28% | 83% | **O símbolo projetado sobre a pessoa** no vídeo (grafismo sobre footage); o cursor mexe muito na tela. | Tipografia editorial deles. |
| [messenger.abeto.co](https://messenger.abeto.co) (Developer SOTY 2025) | 93% | 6% | Vida autônoma constante: o mundo se mexe sozinho. | Estética de jogo. |
| [lusion.co](https://lusion.co) | 2% | 62% | Objetos 3D com física que **respondem ao cursor** numa moldura dentro da página (o 3D como card, não como página inteira). | Objetos genéricos. |
| [igloo.inc](https://www.igloo.inc) (SOTY 2024) | 4% | 16% | O objeto 3D nasce de **linhas** (wireframe → matéria): a passagem do 2D para o 3D. | Paisagem fria e longa. |
| [activetheory.net](https://activetheory.net) | 7% | 9% | Densidade de camadas. | Partículas e vidro "tech" — exatamente o "brega e over" que o Felipe rejeitou. |
| [buck.co](https://buck.co), [ordinaryfolk.co](https://ordinaryfolk.co), [14islands.com](https://14islands.com) | 0–30% | — | Grade de trabalhos em vídeo tocando; prova comercial direta. | A grade sozinha não é hero. |
| **pelimotion.art (v2 em produção)** | **5%** | **20%** | — | — |

`unseen.co` e `immersive-g.com` ficaram na tela de entrada (pedem clique), e `offbrand.studio` e `manvsmachine.co.uk` não resolveram o domínio: não entram na conta.

### 2.2 O que o estudo diz (síntese)
1. **Nunca parado:** os melhores têm vida autônoma (loops, simulação, letreiro correndo) **e** reagem ao cursor. A rolagem escolhe o capítulo; o tempo anima.
2. **Grafismo da marca sobre a imagem real** (Lando, Locomotive): é a assinatura do dono vivendo dentro do trabalho, nunca um efeito genérico.
3. **A ferramenta à mostra** (Koto: nós, linhas, construção): para um estúdio de motion, mostrar *como* algo se move (curvas, pontos, trim) é autêntico, desde que seja composição e não diagrama didático (o "Método 3D" de 2026-12-06 foi rejeitado por parecer falso).
4. **Camadas simultâneas:** vídeo + máscara + linha + tipo correndo, cada uma num tempo diferente (overlap), em vez de efeito único.
5. **Contraponto 2026:** fontes de tendência apontam cansaço com o polido genérico feito por IA e valorizam traço com mão, imperfeição e colagem. O pattern orgânico da Pelimotion já é isso.

Fontes de contexto: [Awwwards — vencedores anuais](https://www.awwwards.com/annual-awards/winners), [Codrops — OFF+BRAND](https://tympanus.net/codrops/2026/08/17/creativity-at-enterprise-scale-without-compromise-the-offbrand-story/), [DesignRush — site do Lando Norris](https://www.designrush.com/best-designs/websites/lando-norris-website-design), [School of Motion — sites com boa animação 2026](https://schoolofmotion.com/blog/10-websites-with-great-animation-in-2026), [Motion Graphics Trends 2026 — fontes](https://artofstyleframe.com/blog/motion-graphics-trends-2026-sources/), [W3C — WCAG 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide).

---

## 3. Conceito — "Uma linha, todas as telas"

**Tese:** a Pelimotion faz **sistemas de movimento** — uma ideia que vive em todos os formatos, no compasso da marca. O hero mostra isso fazendo: **a linha da marca (o pattern) divide a tela** em quadros onde os trabalhos reais tocam; os quadros entram no ritmo, viram formatos e, no fim, um sistema no espaço. A linha nunca é efeito: ela é **a régua de montagem** — corta, divide, conduz, emoldura.

**Princípio de direção:** *a rolagem escolhe a cena, o tempo anima a cena, o cursor mexe na cena.* Todo capítulo tem vida própria por tempo (loops, batida do temperamento, deriva) e uma reação do cursor que muda algo de verdade.

**Vocabulário de motion (pedido do Felipe):** divisão de tela · máscaras · elementos correndo · trim paths · perspectiva · 2D → 3D. Curva base 88/88 (`cubic-bezier(0.88,0,0.12,1)`), segurar-mover-segurar e entradas escalonadas com sobreposição (nunca tudo de uma vez).

**Vermelho:** só como artefato de montagem — ver **D3**. Nunca no símbolo, nunca como tema.

### 3.1 Roteiro (desktop, ~460vh; celular ~420vh)

| Cena | T | O que se vê | Vive sozinho (sem rolar) | Cursor | Mensagem comercial |
|---|---|---|---|---|---|
| **SC00 A linha** (abertura e carregamento) | 0–0.06 | O pattern se desenha (abertura atual, SVG). Uma **linha-cabeça de leitura** cruza a tela com o timecode e para a ~58% da largura: à esquerda o H1 e os CTAs sobre o papel; à direita o **1º quadro de vídeo**, recortado por uma borda com a curva do pattern. | O vídeo em loop, a borda ondulando devagar (o mesmo ruído do pattern) e o timecode correndo. | A borda se curva em direção ao cursor (mola). | H1 = LCP e CTAs intactos. Quem e o quê em 5 s. |
| **SC01 Divide** (Posicionamento) | 0.06–0.30 | A borda se ramifica pelas curvas do pattern e a tela se divide em 3 → 5 → 8 **células orgânicas** (Voronoi ponderado com bordas deformadas pelo campo do pattern). Cada célula toca um trabalho diferente (cliente, setor, formato). As bordas nascem como **trim path** a partir do ponto de ramificação. | A cada batida do temperamento uma borda desliza (as células se reequilibram: "montagem ao vivo"); as sementes derivam devagar. | **A célula sob o cursor cresce** (peso) e mostra o crédito "Em cena · cliente · peça →"; clicar abre o case. | Prova real: 8 trabalhos nomeados em ~1 tela. |
| **SC02 Ritmo** (Ideia · ritmo próprio) | 0.30–0.52 | As células se alinham em **faixas** que correm em velocidades e sentidos diferentes, como pistas de uma linha do tempo de edição. Sobre as curvas do pattern correm **textos no caminho** com os nomes dos clientes e das entregas. Por um compasso as bordas viram **tubos 3D** com luz de recorte e depois voltam a linha (2D ↔ 3D). | As faixas correm o tempo todo e o temperamento muda o *jeito* de correr: Precisa = segurar-mover-segurar 88/88; Fluida = contínuo com inércia; Enérgica = staccato na batida, "em dois" (12 qps). | A velocidade horizontal do cursor empurra as faixas (inércia); a altura do cursor inclina o plano em perspectiva. | Clientes de peso correndo na tela (prova social). |
| **SC03 Formatos** (Todas as telas) | 0.52–0.76 | As faixas se dobram em **formatos reais** (16:9, 9:16, 1:1, 4:5, 21:9 LED) num layout vivo, cada um tocando sua peça. Então **o gesto da marca** — o símbolo se desenhando com alças de Bézier e pontos de chave visíveis — **toca ao mesmo tempo em todos os formatos, reenquadrado em cada um**; o traço vira máscara e revela o vídeo de dentro. | Os loops dos formatos; o gesto repete a cada 2 compassos com variação; as alças respiram. | Passar o mouse num formato mostra sua ficha (proporção, área segura, duração) e o gesto se adapta ao vivo àquele quadro. | "Um sistema, todos os formatos": é o serviço. |
| **SC04 Sistema** | 0.76–0.93 | Os formatos **sobem em profundidade** (2D → 3D) e formam o sistema no espaço; a câmera deriva devagar o tempo todo; o símbolo em tubo 3D (ver **D4**) no centro, com reflexo no piso. Fecho: legenda + "Iniciar um projeto →" e "Ver trabalhos ↓". | Deriva da câmera, loops e luz das telas no piso. | Paralaxe e luz seguindo o cursor. | CTA no fim do filme. |
| **Passagem** | 0.93–1 | Os formatos 16:9 pousam nos 3 primeiros cartões de Trabalhos (corte casado, mesma técnica da v2/v3). | — | — | — |

**Copy (proposta, confirmar — D5):**
- SC00 "Toda marca tem um traço."
- SC01 "Ele define o lugar dela."
- SC02 "E o compasso."
- SC03 "Uma ideia. Todos os formatos."
- SC04 "Um sistema de movimento."
- EN equivalente.

### 3.2 Por que é autêntico (teste do "outro estúdio")
- A máscara **é** o pattern da marca, não um wipe genérico.
- O que aparece nas células são **entregas reais com nome**, não um banco de imagens.
- SC03 mostra **o produto que a Pelimotion vende**: um gesto que se adapta a cada formato. É o método real, não uma metáfora.
- Os 3 temperamentos mudam a **montagem**, não a cor.

---

## 4. Arquitetura técnica

- **Uma tela WebGL** (limite de 2 contextos). Shader de composição em tela cheia para SC00–SC02 (como o `COMP_FRAG` da v3) e malhas three.js para SC03–SC04 (planos com o mesmo atlas). Passagem e créditos reaproveitados da v3.
- **Atlas de vídeo** (decisão-chave de desempenho): em vez de 8 `<video>`, **2 vídeos-mosaico** com os loops lado a lado. São 1 decodificador e 1 textura por atlas, e cada célula amostra o seu ladrilho.
  - Atlas A: 6 peças 16:9 (640×360 cada → 1920×720).
  - Atlas B: 4 verticais 9:16 + 2 quadrados.
  - Os loops têm todos a **mesma duração (4,0 s)**, com o fim casado por crossfade, sem áudio, H.264, faststart, CRF ~28, alvo ≤ 2,5 MB por atlas.
  - Celular: atlas em 1280 de largura.
  - Pôster JPG de cada atlas (≤ 120 KB) até `loadeddata`.
  - Tudo carrega **depois** do `load`, sem entrar na 1ª tela.
  - Script novo `scripts/media/hero-v4-atlas.mjs`, que estende o `hero-v3-clips.mjs` (corte nos masters da CDN, `xstack`, upload na Bunny com HEAD, `--dry`, `--force`). CDN: `Site/hero-v4/`.
- **Células:**
  - Voronoi ponderado com até 8 sementes no shader, com domínio deformado pelo gradiente do SDF do pattern (`pattern01-sdf.webp`) para que as bordas tenham a curva da marca.
  - Peso por semente (cursor e batida).
  - A espessura da borda sai da diferença entre as duas menores distâncias; o trim path é uma frente de revelação a partir do ponto de ramificação.
- **Texto no caminho e alças de Bézier:** camada **SVG** sobre o canvas (nítida e barata), `aria-hidden`, com `<textPath>` e `startOffset` animado nas curvas de `pattern-data.js`. A sincronia com o canvas se dá pelo mesmo relógio (`engine.update`).
- **Sistema de vida (idle):** cada cena declara `idle(time, beat)`; o relógio de batida vem do temperamento (BPM: Precisa 96, Fluida 72, Enérgica 128 — ajustar no R1). Nenhuma cena pode ter quadro igual ao anterior por mais de 1 s (medido — T1).
- **Cursor:** `pointer.sx/sy` e a velocidade já existem no `engine`. O cursor nunca é decoração: cada cena define o que ele muda (tabela 3.1). No toque: arrastar horizontal = cursor; toque na célula = crédito.
- **Movimento reduzido:** conforme **D1**.
- **Sem WebGL / `?q=off`:** split estático em CSS — H1 à esquerda e 3 pôsteres em células recortadas pela máscara SVG do pattern; sem altura de filme (já corrigido).
- **Níveis de qualidade:**
  - Médio: sem tubos 3D na SC02, sem reflexo na SC04, atlas 1280.
  - Celular: 3 células em faixas verticais na SC01 e 2 pistas na SC02.

---

## 5. Fases (com portões, testes e autocrítica)

> Cada fase termina com: build (`npm run build`), testes da fase, **rodada de autocrítica com a rubrica (seção 6)** registrada em `STATUS.md`, e commit Conventional + `Co-Authored-By`. Sem merge na `main` sem aprovação.

### F0 — Base e medição (≈ 0,5 sessão)
1. `git switch feat/hero-v3 && git switch -c feat/hero-v4`; flag `v4` em `assets/js/flags.js`, `hero-film.js` (VERSION '4', importa `hero-studio-v4.js`) e no script do `<head>` (classe `hero-v4`). A v4 reaproveita a camada HTML da v2 (a classe `hero-v2` continua) e tem elementos próprios com `data-v="4"`; o CSS segue o padrão da v3 (`html.hero-v4 [data-v="2"], html.hero-v4 [data-v="3"]` escondidos; `html:not(.hero-v4) [data-v="4"]` escondido).
2. **QA novo `scripts/qa/alive.mjs` ("nunca parado"):**
   - Em cada T de 0 a 1, passo 0,02: rolar, esperar 1,5 s, capturar 2 quadros com 1 s de intervalo **sem input** e medir a % de pixels alterados (limiar RGB 30, imagem reduzida a 360×225).
   - Depois cruzar o cursor e medir de novo.
   - Saída: tabela por T, mínimo, mediana e lista de "T parados".
   - Rodar em escuro, claro, 390 e `reducedMotion: 'reduce'`.
   - O método é o mesmo de `/private/tmp/.../study.mjs`, que estará apagado; recriar a partir desta descrição.
3. **Linha de base:** rodar `alive.mjs` na v2 (`?hero=v2`) e na v3 (`?hero=v3`), normal e reduzido, e guardar os números no STATUS. Esperado: v3 reduzido ≈ 0% parado — confirma o diagnóstico 1.2.
4. Aplicar **D1** (política de movimento reduzido) no motor, valendo para v2/v3/v4: vídeos tocam no lugar; câmera, paralaxe, tremor e zoom automáticos saem; o cursor continua; botão **"Pausar movimento"** visível na barra do hero (WCAG 2.2.2), com estado guardado em `localStorage`.

**Aceite F0:** `alive.mjs` funcionando; linha de base registrada; v2 e v3 com D1 aplicada sem regressão (axe 0, 0 erros).

### F1 — Curadoria e atlas (≈ 0,5–1 sessão)
1. **Inventário** a partir de `site-content.json`. Candidatos por quantidade de material: Funky Room (68), Playa (62, verticais/social), BC Mapping Festival (22, projeção/LED), Beleza na Web (12), Furb (12), Suzano (10), VideoAnimate (9), UniBrasil (8, multi-formato: TV/stories/DOOH/totem), Rio Carnaval, Wolfgarten, BMW, Colcci, EQI, Firedogs.
   - **Excluir:** `status: private` (GIGANTERA, FFMPEG, FRAMES, LSLA) e qualquer coisa de Gigantera.
2. Critérios para cada loop de 4 s:
   - movimento dentro do próprio trecho (nada de plano parado)
   - leitura em 640×360
   - variedade de setor (auto, moda, varejo, corporativo, cultura/evento, educação)
   - variedade de formato (16:9, 9:16, 1:1, LED)
   - variedade de luminância (para a composição)
   - pelo menos 1 peça de evento/LED (BC Mapping ou Rock in Rio) para SC04
3. Gerar 2–3 opções por vaga com ffmpeg e montar uma folha de contato **em vídeo** (mosaico de 4 s) para revisão.
4. `scripts/media/hero-v4-atlas.mjs` → atlas A e B (+ versão 1280 + pôsteres) e upload na CDN (`Site/hero-v4/`); conferir HEAD 200 + CORS `*`.
5. Mapa `ATLAS` no código: ladrilho → { cliente, peça pt/en, href `/portfolio/<slug>` (conferir no `sitemap.xml`), proporção }.

**Testes F1:**
- Tamanho de cada atlas ≤ 2,5 MB (≤ 1,2 MB a versão 1280).
- Loop sem salto (comparar o 1º e o último quadro).
- Decodificação a 60 qps no Chromium/WebKit com os 2 atlas tocando.
- Todos os `href` dão 200 na prévia.

**Autocrítica F1:** a seleção representa o estúdio (amplitude de clientes e formatos) ou só "as imagens bonitas"? Há marcas grandes visíveis nos primeiros 2 s?

### F2 — Animatic R1: prova de movimento antes de construir (≈ 1 sessão) — **PORTÃO G1 com o Felipe**
1. Protótipo em tempo real no scratchpad (não no site), com o atlas real: SC00 → SC01 → SC02 → início da SC03, em **2 variantes de divisão**:
   - **V-a:** células orgânicas (Voronoi + pattern), recomendada.
   - **V-b:** split editorial reto (faixas e retângulos que se redividem na batida, borda com trim path).
2. **Gravar vídeos** (Playwright `recordVideo`, 1440×900 e 390×844, ~40 s): roteiro de rolagem + 6 s parado + cursor cruzando + troca de temperamento. Gravar também com movimento reduzido. Entregar ao Felipe como MP4 (fora do Git; caminho no SSD) — **ele julga movimento, não quadro**.
3. Folha comparativa: quadros da V-a/V-b lado a lado com Lando, Dumbar, Koto e Locomotive (painéis do estudo).
4. **Autocrítica R1 (rubrica completa, seção 6)** + `alive.mjs` no protótipo (meta: nenhum T abaixo de 8% parado).
5. **G1:** o Felipe escolhe a variante, responde D1–D6 e aprova a copy. Sem G1, não passar para F3.

### F3 — SC00–SC02 no site (≈ 1–1,5 sessão)
- `assets/js/film/hero-studio-v4.js`: shader de células + atlas + bordas trim + sistema de vida + batida + cursor (peso, crédito, clique abre o case) + SVG de texto no caminho + pistas da SC02 com 2D ↔ 3D (tubos em `MeshPhysicalMaterial` mate, luz de recorte).
- HTML/CSS: legendas v4, capítulos (Divide · Ritmo · Formatos · Sistema), botão Pausar, crédito (reaproveitar `#hf-credit`).
- Créditos: um por célula sob o cursor; sem cursor (toque/parado), mostrar o crédito da maior célula.

**Testes F3:**
- `alive.mjs` (meta: ≥ 12% parado em todo T de SC00–SC02; ≥ 20% com cursor).
- Zona morta.
- p95 de rolagem ≤ 18 ms e p95 parado ≤ 18 ms (medir também sem rolagem: rAF por 5 s).
- No máximo 2 vídeos tocando (contar `!paused` no console de QA).
- 0 erros nos 3 navegadores × 2 larguras.
- axe 0 com o crédito focável.

**Autocrítica F3** (rubrica) + quadros em 24 pontos (escuro/claro/390).

### F4 — SC03–SC04 e passagem (≈ 1–1,5 sessão)
- SC03: layout de formatos (posições pelo tamanho da tela), gesto da marca com alças de Bézier e pontos de chave (as curvas `MARK_STROKES` de `mark-centerline.js` → SVG com as alças derivadas; a máscara do traço revela o vídeo), ficha de formato no hover.
- SC04: formatos em profundidade (malhas), câmera com deriva por tempo, símbolo conforme D4, piso com a luz das telas (reaproveitar a Sala da v3, **sem** o light painting).
- Passagem para Trabalhos (mesma técnica da v3).

**Testes F4:** os mesmos da F3 + quadro a quadro da passagem (ida e volta, rolagem rápida de 300 px) sem quadro vazio.

**Autocrítica F4.**

### F5 — Celular, tema claro, níveis, estático, reduzido (≈ 1 sessão)
- Celular: 3 células/2 pistas, crédito no topo (abaixo do HUD), barra com Pausar; toque e arraste.
- Tema claro: papel claro nas SC00–SC01 (tinta escura); `is-dark` só onde a tela é filme.
- Nível médio, `?q=off` e falha dos módulos (já coberto) com o split estático.
- Movimento reduzido conforme D1.

**Testes F5:**
- `alive.mjs` em 390 e em modo reduzido (meta reduzido: ≥ 5% parado em todo T — só os vídeos no lugar).
- Android médio emulado (412 px, CPU 4×): estável a 30 qps no nível médio.
- WebKit 390 (iOS).

### F6 — Bateria completa + R2 (≈ 0,5–1 sessão)
`npm run build` e depois `PLM_QA_TOOLS=/Volumes/PLM_SSD_01/Cache/plm-qa node scripts/qa/check.mjs "hero=v4&svc=v2&proc=v2"` + `alive.mjs` + axe em 8 cenários × 6 pontos do filme + erros (Chromium/WebKit/Firefox × 1440/390) + regressão v2 padrão e v3 + html-validate (nenhum problema novo; base atual: 11 já existentes) + teste de falha dos módulos (abortar `hero-studio-v4.js` → estático sem erro) + peso da 1ª tela (≤ `main` + 6 KB na régua sem compressão do QA; a `main` mede ~278 KB) + tempo até o 1º vídeo se mexer em Slow 4G (meta ≤ 3 s após o `load`, com o pôster antes).

**Teste comercial (roteiro):**
- Em 5 s, a 1ª tela diz quem, o quê, onde e oferece ação?
- Quantos clientes nomeados aparecem até o fim do filme? (meta ≥ 8)
- CTA visível no início e no fim.
- "Pular filme" leva a Trabalhos.
- Todos os links de crédito abrem o case certo.
- Rolagem total até Trabalhos ≤ 460vh.

**R2 (rubrica) + gravação dos vídeos de revisão.**

### F7 — Ritmo, polimento e prévia (≈ 0,5–1 sessão) — **PORTÃO G2 com o Felipe**
- Ajuste de curvas (88/88), sobreposições, batidas por temperamento, som (tick nos cortes da batida, opcional), grão/halation finos.
- **R3** (rubrica + comparação com os painéis de referência).
- Push → prévia Vercel (`portfolio-git-feat-hero-v4-pelimotionart-6049s-projects.vercel.app/?hero=v4`, protegida: o Felipe abre logado).
- Atualizar `STATUS.md`, `README.md` e `CLAUDE.md` (flag v4).
- **G2:** o Felipe testa no Vivaldi e no celular. Se aprovar: v4 vira padrão, v2 fica em `?hero=v2`, v3 sai do código (D7) e o merge exige autorização explícita.

---

## 6. Rubrica de autocrítica (usar em R1, R2, R3 e no fim de cada fase)

Nota de 1 a 5 para cada critério. **Passa:** média ≥ 4 e nenhum item ≤ 2. Registrar as notas e o porquê no STATUS.

| # | Critério | Pergunta de teste |
|---|---|---|
| 1 | **Não óbvio** | Descreva cada cena numa frase. Se a frase for "logo + efeito" (fogo, neon, brilho, partículas, vidro), reprova. |
| 2 | **Autêntico** | Este hero serviria para outro estúdio trocando o logo? Se sim, reprova. Usa o pattern, o símbolo, o método e trabalhos reais? |
| 3 | **Coeso** | Cada cena nasce da anterior (linha → divide → ritmo → formatos → sistema)? Algum corte sem motivo? |
| 4 | **Ofício de motion** | Curvas 88/88, segurar-mover-segurar, escalonamento com sobreposição, nada linear, nada "tudo junto". |
| 5 | **Vida** | `alive.mjs` sem T parado (≥ 12%), e a olho: 6 s parado em qualquer ponto continua interessante? |
| 6 | **Interatividade com sentido** | Em cada cena, o cursor muda algo que importa (composição, crédito, ritmo), não só um brilho? |
| 7 | **Prova comercial** | Clientes nomeados e legíveis, oferta clara em 10 s, CTA no início e no fim, créditos levando ao case. |
| 8 | **Gosto** | Nada de neon, bloom, glitch ou partícula; vermelho só como artefato; materiais críveis; tipografia da marca respeitada. |
| 9 | **Ritmo de rolagem** | Cada capítulo cabe em ~1 tela; nada se resolve num toque nem se arrasta. |
| 10 | **Técnica** | Invariantes (2 contextos, H1 = LCP, 1ª tela, estático, reduzido, temas, axe 0, 0 erros) + p95 ≤ 18 ms. |

**Antipadrões já rejeitados pelo Felipe (não repetir):**
- trim path vermelho sobre o logo
- isolinhas "psicodélicas"
- logo desenhado com fogo / light painting literal
- partículas, bloom, aberração cromática, glitch
- vermelho como tema
- quadro preto ou vazio na abertura ou no fim
- "a mesma imagem em todas as telas" sem adaptação
- tela parada (inclusive no modo reduzido)
- animação que se resolve num toque de rolagem
- rolagem longa demais
- o diagrama didático de curvas ("Método 3D")
- emissivo leitoso no 3D
- usar Gigantera

---

## 7. Invariantes e metas numéricas

| Item | Meta |
|---|---|
| Contextos WebGL | ≤ 2 |
| LCP | H1 |
| 1ª tela | ≤ `main` + 6 KB (régua do QA sem compressão; ~1,5 KB gzip) |
| Atlas | ≤ 2,5 MB cada (1280: ≤ 1,2 MB), depois do `load` |
| Vida (`alive.mjs`) | todo T ≥ 12% parado (normal), ≥ 5% (reduzido); cursor ≥ 20% |
| Rolagem | p95 ≤ 18 ms; parado p95 ≤ 18 ms; nível médio estável a 30 qps |
| Vídeos tocando | ≤ 2 |
| Filme | ≤ 460vh desktop / ≤ 420vh celular |
| axe | 0 (8 cenários × 6 pontos) |
| Console | 0 erros (Firefox: só o CORS de vídeo cancelado, já existente) |
| Clientes nomeados no filme | ≥ 8 |

---

## 8. Decisões do Felipe (responder no portão G1)

- **D1 — Movimento reduzido.** O Mac dele tem "Reduzir movimento" ligado, e é por isso que a v3 parecia print.
  - **Recomendado:** os vídeos e as animações no lugar continuam; saem câmera, paralaxe, tremor e zoom automáticos (o que causa enjoo); o cursor continua; botão "Pausar movimento" sempre visível (WCAG 2.2.2).
  - *Alternativa:* seguir o sistema à risca (vídeo parado até o clique em "Tocar") — mais conservador, mas ele veria a tela parada.
- **D2 — Divisão:** V-a orgânica (pattern) × V-b editorial reta — decidir vendo o animatic.
- **D3 — Vermelho como artefato:**
  - (a) a linha-cabeça de leitura / ponto REC;
  - (b) Change to Color em uma célula por compasso;
  - (c) borda de halation só nos tubos 3D.
  - Recomendo (a): é funcional e vem da montagem.
- **D4 — Símbolo na SC04:** tubo mate (como o v2, com luz de estúdio) × vidro que refrata os formatos × sem símbolo (o sistema de telas é o fecho). Recomendo o tubo mate (já validado em gosto).
- **D5 — Copy** das legendas (seção 3.1).
- **D6 — Curadoria:** aprovar a folha de contato em vídeo (F1).
- **D7 — v3:** remover do código quando a v4 for aprovada (recomendado) ou manter atrás da flag.
- **Pendentes de antes:** D5–D8 do roadmap v2 (cidades, números do time, prazos, white label); merge de `feat/hero-contraste`/`feat/hero-v3`.

---

## 9. Estimativa e ordem

F0 → F1 → **F2 + G1** → F3 → F4 → F5 → F6 → **F7 + G2**. São ≈ 5–7 sessões.

A 1ª sessão de execução deve fechar F0 + F1 e chegar ao animatic da F2. Mostrar o animatic gravado em vídeo **antes** de qualquer implementação no site é a principal proteção contra repetir o ciclo v2 → Exposição → v3.
