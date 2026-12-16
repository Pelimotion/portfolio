# ROADMAP — Filme do hero, capas, Serviços e Processo (v2)
**Criado:** 2026-12-15 · **Status:** Fases 0–8 executadas na branch `feat/filme-v2` (2026-12-15), atrás de `?hero=v2&svc=v2&proc=v2`. Aguardando revisão do Felipe na prévia da Vercel; nada foi para `main`.
**Escopo:** `index.html` (hero, Trabalhos, Serviços, Processo), `assets/js/hero-film.js`, `assets/js/process.js`, `assets/js/film/*`, `assets/js/motion.js`, `design-tokens.json`, capas na CDN, `api/upload-frame.js`.
**Fora do escopo:** `shared/auth.js`, `shared/roles.js`, `vercel.json` (só se uma fase exigir, com aviso), `/bora` (só a leitura de `?servico=`, Fase 6).

---

## 0. Como usar este roadmap

1. **Uma fase por sessão.** Cada fase tem passos numerados, arquivos, critérios de aceite e teste. Não começar a fase N+1 sem o "aprovado" do Felipe na N.
2. **Um commit por passo** (Conventional Commits). Se algo quebrar, `git revert <commit>` desfaz só aquele passo.
3. **Nada vai para `main` sem prévia.** Fluxo: branch `feat/filme-v2` → push → URL de prévia da Vercel → Felipe aprova → merge. (Push na `main` publica direto em produção.)
4. **Chave de segurança em toda fase visual:** a versão nova entra atrás de um parâmetro (`?hero=v2`, `?svc=v2`, `?proc=v2`) até ser aprovada; depois vira padrão e a antiga fica acessível por `?hero=v1` por 1 semana, então é apagada.
5. **Movimento reduzido:** o Mac do Felipe está com *Reduzir movimento* ligado. Para revisar a versão completa, usar `?motion=full` (Fase 0, passo 0.4). Sem isso ele vai ver a versão reduzida e achar que "nada anima".
6. Ao fim de cada sessão: atualizar `STATUS.md` e marcar aqui o passo concluído (`[x]`).

---

## 1. Diagnóstico (estado em 2026-12-15)

### 1.1 Hero — abertura
- Em T = 0 o palco está apagado (`lightsUp` só começa em R = 0,015): a primeira tela é o título sobre preto quase puro. Nada se mexe até o usuário rolar ou mover o mouse (a lanterna só aparece com o cursor).
- A legenda de abertura ("Toda marca começa num palco vazio.") descreve justamente o que falta: impacto. Um palco vazio é honesto como ideia, mas fraco como primeiro quadro de um estúdio de motion.
- A marca tem um ativo próprio que o site quase não usa: **o pattern** (`assets/patterns/PLM_PATTERN0{1,2,3}`). É um labirinto de traços tubulares com pontas arredondadas, feito do próprio "plm" — parece reação-difusão (padrão de Turing) ou uma impressão digital. Hoje ele só aparece a 4% no `/bora`.

### 1.2 Hero — final
- No corte final (`FINALE = 0.865`) as quatro telas viram monitores ao vivo **da mesma marca 3D**, com enquadramentos diferentes. Leitura do público: "a mesma coisa em todas as telas". O conceito "um sistema, muitos formatos" não aparece, porque um sistema se prova pelas **aplicações diferentes**, não pelo mesmo plano repetido.
- A saída do filme para os Trabalhos é um véu/fim de rolagem sem gesto próprio.
- Custo atual do final: 4 render targets HDR re-renderizando a cena inteira (nível médio: quadro sim, quadro não).

### 1.3 Capas dos trabalhos (home)
Os 7 pôsteres atuais são quadros automáticos (`<arquivo>.jpg`; o portfólio usa `_25/_50/_75.jpg`). Formatos conferidos com ffprobe: todos batem com o cartão (16:9 = 1920×1080, 9:16 = 1080×1920), então **o problema é a escolha do quadro, não o recorte**.

| Cartão | Quadro atual | Problema |
|---|---|---|
| Suzano — Letras que Transformam | depoimento com lower-third "Hugo / Três Lagoas" em fundo branco | parece vídeo institucional; não mostra a tipografia cinética que o cartão anuncia |
| BMW — My App | apresentadora no meio da fala, boca aberta | quadro de transição; CGI e interface (o serviço) não aparecem |
| Colcci — AMC Têxtil | grupo se abraçando na praia, céu estourado | genérico; não lê como fashion film |
| EQI — Cirque du Soleil | contraluz estourado, figura sem rosto | sem informação, ruído de luz |
| Funky Room | colagem vermelha cheia | ok de energia, mas poluída em 9:16 pequeno |
| Isla — Aftermovie | homem sob luminária, desfocado em movimento | sem ponto focal claro |
| Playa — Boias ao Mar | boias amarelas no mar, faixa "verão 2026" | **o único bom**: um sujeito claro, cor própria |

Problema de conjunto: a fileira 16:9 é clara/branca e a 9:16 é escura/estourada. Não há família tonal.

### 1.4 Serviços
Lista `<ol>` com 5 itens (título, parágrafo, 4 bullets). Não tem imagem, exemplo real, "para quem é", "o que você recebe", prazo ou caminho para pedir. O título da seção ("Do motion kit à sala imersiva.") promete uma **escala** que o layout não mostra.

### 1.5 Processo
- Configurador ("Quem chega × Escala") fica **acima** e separado do palco; o palco 3D fica à direita (no celular, em cima) e os textos à esquerda (no celular, embaixo). Lê como duas seções.
- O filme viaja por 4 sets afastados (`SET_GAP = 16`): cada etapa é um cenário isolado, sem objeto que passe de uma para a outra, então não conta uma história.
- O texto é descritivo ("Montamos o time..."), não comercial: não diz o que o cliente recebe nem o que ele decide em cada etapa.
- A etapa do time mostra um anel de rótulos; não comunica escala (1 pessoa → 20+) nem rede distribuída.

### 1.6 Correções técnicas encontradas (Fase 0)
| # | Onde | Problema | Gravidade |
|---|---|---|---|
| C1 | `api/upload-frame.js` | Sem token, a autorização é `origin.includes('pelimotion.art') \|\| referer.includes(...)`. Qualquer um forja o `Referer` (ex.: `curl -H "Referer: https://pelimotion.art"`) e grava até 10 MB na Storage Zone da Bunny. `includes` também aceita `pelimotion.art.evil.com`. Erros devolvem texto cru da Bunny. | **Alta** |
| C2 | `assets/js/film/hero-studio.js` (`SCREENS.feed.href`) | `/portfolio/isla` não existe (o slug é `isla-playa`). Clicar na tela 1:1 do hero cai no portfólio sem cliente. | Média |
| C3 | `site-content.json` | `aspect: "16/9"` em vídeos que são 1080×1920 (EQI, Funky Room Overview, Isla Aftermovie). | Baixa (dados) |
| C4 | `admin/admin-v4.js:1379` | Media Scanner chama `/api/blog/gallery` (não existe); `api/bunny/scan.js` citado no STATUS também não existe. | Média (admin) |
| C5 | `shared/roles.js` | Editor vai para `/blog-generator`, que não está publicado. **Arquivo sagrado: só com autorização.** | Média |
| C6 | Revisão | Não há como ver a versão completa com *Reduzir movimento* ligado. | Processo |

---

## 2. Conceito guarda-chuva: **"O traço"**

Um único fio narrativo atravessa a página inteira, feito do ativo mais autêntico da marca: **o traço tubular do símbolo e do pattern**.

```
HERO   A digital ──► O gesto ──► O símbolo ──► O compasso ──► Os trabalhos ──► As aplicações ──► Cascata
       (pattern vivo)  (1 traço     (o traço      (corpo 3D,      (peças reais      (cada tela, um     (telas sobem e
                        fica, fica   desenha o     metrônomo)      nas telas)        uso do sistema)    viram a grade)
                        vermelho)    contorno)
SERVIÇOS  A moldura cresce: motion kit (1:1 pequeno) ──► campanha (16:9 + cortes) ──► filme/CGI (2.39) ──► LED 21:9 ──► sala imersiva
PROCESSO  O mesmo traço vermelho vira: linha do tempo ──► ponto no Rio ──► rede pelo Brasil (1 → 20+) ──► estreia
```

**Por que isso é autêntico:** o pattern já é o DNA visual da Pelimotion (labirinto de "plm"). A história "de mil gestos possíveis, o gesto que só a sua marca faz" é exatamente o trabalho de motion branding, e o vermelho (já usado com parcimônia como único acento) marca sempre a decisão: a posição no hero, a direção escolhida no Processo.

### 2.1 Linguagem de movimento: curva "Acento" (88/88)
- Nova curva no sistema: **Acento** = influência 88% de entrada e de saída do After Effects = `cubic-bezier(0.88, 0, 0.12, 1)`.
- Uso: só nos **eventos** (cortes de cena, transições entre etapas, entradas de grupos). Movimento contínuo (respiro, rastejar do pattern, metrônomo) segue nas curvas atuais.
- Regras:
  - **Segurar → mover → segurar.** Todo evento com Acento tem pelo menos 25% de pausa de cada lado no seu trecho de rolagem.
  - **Escalonamento:** 1 unidade (120 ms ou 1/40 do trecho de rolagem) entre elementos, com **sobreposição de 50%** (o próximo começa quando o anterior está na metade).
  - **Regra contra a "zona morta":** com 88/88 guiado por rolagem, as pontas da curva quase não andam. Em nenhum ponto do filme 40 px de rolagem podem deixar de produzir mudança visível. Por isso sempre há uma camada contínua por baixo (respiro, rastejar, luz). Teste automático no passo 8.3.
- Tokens: `motion.js` (`CURVES.accent`, `ease.accent`), CSS `--e-accent`, `design-tokens.json → motion.curves.accent`, e a sobreposição "Ver o sistema" passa a listar Acento.

---

## 3. Decisões do Felipe (bloqueiam as fases indicadas)

| # | Decisão | Recomendação | Bloqueia |
|---|---|---|---|
| D1 | Conceito da abertura | **A — "A digital"** (pattern vivo que se desfaz num traço). Alternativas na seção 5.1. | Fase 2 |
| D2 | Conteúdo das 5 telas do final | As 5 aplicações da seção 7.2 (ident, stories, motion kit, interface, palco LED) | Fase 4 |
| D3 | Telas do final: geradas ao vivo ou vídeos do AE? | **Ao vivo (canvas 2D)**: obedecem ao temperamento e ao metrônomo, pesam ~0 KB e custam menos que os monitores atuais. Vídeo só se ele quiser acabamento de AE (aí são 5 loops de 4 compassos para produzir). | Fase 4 |
| D4 | Capas: escolher entre 3 candidatas por projeto | Eu pré-seleciono 3 por projeto com justificativa; ele escolhe 1 | Fase 1 |
| D5 | Cidades e funções reais do mapa do time | Lista real (cidade → função, ex.: "Rio — direção", "Florianópolis — 3D"). Se preferir não expor cidades, usar regiões. **Não inventar.** | Fase 7 |
| D6 | Números do time | Faixas reais: núcleo remoto (ex.: 1–5) e produção no local (ex.: até 20+). Confirmar o "20+". | Fase 7 |
| D7 | Prazos típicos por serviço/etapa | Faixas reais ("motion kit: X–Y semanas") ou omitir. **Não inventar.** | Fases 6–7 |
| D8 | Exemplo para "Parceria com agências" | Um animatic ou peça white label que possa ser mostrada (ou só texto) | Fase 6 |

---

## 4. Invariantes (checar em TODA fase antes do commit)

- [x] Sem `.mp4/.mp3/.wav/.wasm` no Git; imagens novas de capa vão para a CDN, não para o repositório.
- [x] **Nunca sobrescrever arquivo na CDN** (cache de 30 dias + `immutable`): sempre nome novo (`_cover-v1.jpg`).
- [x] No máximo **2 contextos WebGL** na home (hero + Processo). Serviços em DOM/CSS.
- [x] LCP continua sendo o texto do hero em CSS (o Lighthouse aponta o `.hero-lead`, igual na v1); nada novo bloqueia a primeira pintura. 1ª tela = 248 KB.
- [x] Sem WebGL2 / GPU por software / `?q=off` → versão estática bonita (não tela vazia).
- [x] Movimento reduzido: mantém o que é comandado pelo usuário (rolagem, cursor); remove o autônomo vestibular (câmera respirando, zoom automático, loops > 5 s sem pausa).
- [x] PT/EN em todo texto novo (`data-pt`/`data-en`); textos inventados marcados em "Copy a confirmar" (seção 11).
- [x] Tema claro e escuro.
- [x] `npm run build` ok; html-validate sem problemas novos; axe 0; sem erro no console (Chromium, WebKit, Firefox).
- [ ] Desempenho: rolagem p95 ≤ 18 ms (desktop), nível médio ≥ 30 qps (Android emulado, 4× CPU). — *v2 igual à v1 no método headless; confirmar no aparelho/prévia*

---

## FASE 0 — Preparação, segurança e base de testes  *(1 sessão)*

**0.1 Corrigir `api/upload-frame.js` (C1)**
- Exigir `Authorization: Bearer` válido (Supabase) para qualquer gravação; remover o caminho "origem confiável".
- Conferir o papel (`profiles.role` ∈ admin/editor) com a service key, só no servidor.
- Respostas de erro genéricas (`{ error: 'Upload failed' }`), detalhe só no `console.error`.
- Verificar o tipo real pelos *magic bytes* (JPEG `FF D8`, PNG `89 50`, WebP `RIFF....WEBP`), não só pelo `contentType`.
- Conferir quem chama (`admin/*`) e garantir que envia o token. **Teste:** `curl` com Referer forjado → 401; admin logado → 200.

**0.2 Bugs pequenos**
- C2: `href: '/portfolio/isla-playa'` na tela 1:1.
- C3: `aspect: "9/16"` nos 3 vídeos verticais em `site-content.json` (conferir no `/portfolio` se o layout muda; se mudar para pior, reverter só esse ajuste).
- C4: Media Scanner do admin → apontar para um endpoint existente ou esconder o botão com aviso (decidir com o Felipe).
- C5: só listar; não tocar sem autorização.

**0.3 Curva Acento** em `motion.js`, CSS vars e `design-tokens.json` (seção 2.1). Sem uso visual ainda.

**0.4 Modo revisão**
- `?motion=full` ignora `prefers-reduced-motion` (só para revisão; não é anunciado).
- `?hero=v1|v2`, `?svc=v1|v2`, `?proc=v1|v2` lidos num único helper (`assets/js/flags.js`, novo).

**0.5 Base de QA visual (`scripts/qa/`, fora do build)**
- Script Playwright que serve `dist/` localmente, abre Chromium com GPU e tira capturas em T = 0, 0,05, 0,1 … 1,0 do hero, de cada etapa de Serviços e do Processo, em 1440×900 e 390×844, claro/escuro, normal/reduzido.
- Salva em `/tmp` (nunca no repositório) e gera uma prancha de contato para comparação antes/depois.
- Observação: nesta sessão a captura automática com GPU foi bloqueada pela permissão do ambiente. Na próxima, é preciso autorizar o servidor local + Chromium.

**Aceite da Fase 0:** curl forjado recusado; as 3 flags funcionam; capturas de referência ("antes") salvas.

---

## FASE 1 — Capas com acabamento de autor  *(1–2 sessões; independente das outras)*

**Critérios de direção de arte (para pontuar cada candidata)**
1. **Um sujeito, uma ideia:** um ponto focal legível no tamanho do cartão (≈ 420 px de largura no desktop, 160 px no celular).
2. **Mostra o serviço do cartão:** se o cartão diz "tipografia cinética", a capa mostra tipografia em movimento, não um depoimento.
3. **Sem texto de terceiros**: legenda, lower-third, cartela final, logo de encerramento ou cartão de patrocínio.
4. **Sem quadro de transição**: borrão de movimento, fusão, fala no meio, olhos fechados.
5. **Luz legível:** sem altas estouradas ocupando mais de 15% do quadro; sombras com detalhe.
6. **Família tonal da grade:** a fileira inteira lida como um conjunto (contraste e temperatura próximos; nada de um cartão branco ao lado de dois escuros).
7. **Composição para o recorte:** o sujeito no terço central (o hover mostra o vídeo; a capa precisa funcionar parada e pequena).

**1.1 Extração de candidatas** — `scripts/media/frame-candidates.mjs` (novo; usa o `ffmpeg` do sistema, sem dependência npm)
- Lê o vídeo **completo** na CDN (HTTP range), ignora os primeiros e últimos 6% (cartelas).
- Amostra por mudança de cena (`select='gt(scene,0.25)'`) + 1 quadro a cada 2 s → ~40–80 candidatas por vídeo.
- Pontua cada quadro: nitidez (variância do Laplaciano), exposição (histograma: % de pixels > 250 e < 5), colorido, e penalidade se for igual ao vizinho.
- Gera uma **prancha de contato por projeto** (top 12, com timecode) em `/tmp/plm-covers/` (fora do Git).

**1.2 Curadoria**
- Eu escolho 3 por projeto com justificativa pelos critérios acima → apresento as 7 pranchas ao Felipe → ele escolhe (D4).
- Extra opcional: para 16:9, gerar a versão 9:16 do mesmo momento com ponto focal (`data-focus="x% y%"`) para uso futuro.

**1.3 Exportação**
- Quadro escolhido extraído do vídeo **master** (não do preview), no timecode exato, com `-q:v 2`.
- Tamanhos: 16:9 → 1280×720 e 1920×1080; 9:16 → 720×1280 e 1080×1920. JPEG progressivo (~q 82) + WebP.
- Nome novo: `<arquivo>_cover-v1.jpg|webp` (nunca sobrescrever, ver invariantes).
- Upload por script local com a chave do `.env` (nunca impressa em log nem commitada); verificar 200 + `Content-Type` + HEAD na Pull Zone.

**1.4 Aplicação**
- `index.html`: `data-poster` dos 7 cartões → `_cover-v1`. Verificar em `assets/js/work.js` se o pôster vai num `<img>` (permite `srcset` 1x/2x + WebP) ou só no `poster=` do `<video>` (aí usar o JPEG 1280 e o WebP via `<picture>` sobreposto, se valer o ganho).
- Prévia no hover começa no mesmo momento da capa (`#t=<seg>` no `src` do preview ou `currentTime` no primeiro play), para a passagem capa → vídeo não "pular".
- Hero: as telas da Presença usam a mesma capa nova (`SCREENS.file` → poster `_cover-v1`).
- `site-content.json`: `coverImage`/`poster_url` desses projetos → novas capas (o `/portfolio` herda).

**Aceite:** prancha antes/depois aprovada; nenhum 404 (HEAD em todas as URLs); peso por capa ≤ 140 KB (1280 JPEG); a grade lida como família.

---

## FASE 2 — Abertura "A digital"  *(2 sessões)*

### 5.1 Conceitos avaliados (D1)
| | Conceito | Impacto | Risco | Recomendo |
|---|---|---|---|---|
| **A** | **A digital** — a tela abre já viva: o pattern da marca rastejando em plano zenital, como um piso gráfico. Ao rolar, os traços recolhem em onda, sobra **um** que fica vermelho, e a câmera inclina revelando que aquilo era o piso do estúdio. | Alto e próprio da marca | Médio (dados do pattern) | ✅ |
| B | **O fio** — um único traço tubular já em movimento cruza a tela escrevendo "se move" em letra cursiva e cai no chão do estúdio | Médio | Baixo | alternativa barata |
| C | **Contagem** — claquete/contagem de filme com números no traço da marca | Baixo (clichê) | Baixo | ❌ |

### 5.2 Especificação do conceito A
**Primeiro quadro (antes de qualquer interação):** plano zenital do piso. Pattern de traços creme sobre o piso escuro (tema escuro) ou preto sobre creme (tema claro = o próprio pattern). O H1 "Como sua marca *se move.*" fica numa **clareira**: os traços desviam do bloco de texto e a borda da clareira respira.

**Movimento autônomo (já animado, sem rolar):** ciclo de 4 compassos (≈ 4,8 s, múltiplo da unidade de 120 ms):
- cada traço é uma janela de recorte (início/fim) que **anda ao longo do próprio caminho**: o labirinto rasteja como algo vivo;
- a cada 4º tempo, uma **onda** nasce do centro (ou do cursor) e passa pelos traços com escalonamento e sobreposição de 50%, usando o Acento (88/88): segura, avança, segura;
- o cursor abre uma clareira menor por onde passa (os traços recuam pelo próprio caminho, não são empurrados), e no toque a onda nasce do dedo.

**Ao rolar (T 0 → 0,10):** as legendas já existentes assumem a narrativa ("Toda marca já tem um jeito de se mover." → copy a confirmar).

**Primeira pintura sem JavaScript (garantia de "nunca preto"):**
- SVG inline com ~40 traços do mesmo dado, animado em CSS (`stroke-dashoffset`, curva Acento), atrás do H1.
- Plano zenital = o piso fica **paralelo ao plano da imagem**, e nesse caso a projeção perspectiva é uma escala linear. O SVG pode ter exatamente a mesma escala e posição do WebGL (fator = altura da tela / (2·h·tan(fov/2))), então a troca SVG → WebGL é um crossfade de 240 ms **sem salto**.
- `no-film` (sem WebGL) → o SVG vira o hero definitivo (com o loop; sob movimento reduzido, desenha uma vez e para).
- Peso: SVG ≤ 15 KB inline; não altera o LCP (o H1 continua sendo o LCP).

### 5.3 Passos
**2.1 Dados do pattern** — `scripts/media/pattern-centerlines.py` (roda só na máquina; venv temporário com scikit-image, **não** entra no `package.json`)
- Entrada: `assets/patterns/PLM_PATTERN01.jpeg` (alta resolução).
- Binariza → esqueletiza → segue o esqueleto em polilinhas → poda ramos < 12 px → simplifica (RDP, ε ≈ 0,6 px) → reamostra por comprimento → normaliza 0..1.
- Validação automática: nenhum traço cruza outro; reconstituir com a espessura medida e sobrepor ao original (IoU ≥ 0,9). Gera uma imagem de comparação para o Felipe ver.
- Saída: `assets/js/film/pattern-data.js` (coordenadas int16 quantizadas; ≤ 40 KB, ≤ 12 KB gzip) + `pattern-svg.js` (subconjunto para o SVG inline).
- **Plano B** se a esqueletização ficar suja: gerador procedural de traços com crescimento diferencial (sem colisão, pontas arredondadas, espessura do pattern). Decisão no passo, com imagem de comparação.

**2.2 Render dos traços no estúdio** — `assets/js/film/pattern-floor.js` (novo)
- Uma geometria mesclada para todos os traços (1 draw call): tubo raso (meia-cana, 6 segmentos radiais) + tampas arredondadas; atributos `aStroke` (id) e `aU` (posição 0..1 no traço).
- Recorte por shader (`onBeforeCompile`): uma `DataTexture` com início/fim de cada traço (1 texel por traço) → `discard` fora da janela. Animar = atualizar ~100 texels por quadro, sem refazer geometria.
- Clareira: SDF do retângulo do H1 projetado no piso (uniform) + raio do cursor.
- Nível médio: fita plana (sem tubo), metade dos traços, 30 qps em repouso. Nível alto: tubo com sombra de contato sutil (o pattern parece **impresso em relevo no piso** — 3D real e minimalista, sem brilho nem partícula).

**2.3 Câmera e luz da abertura**
- Novo primeiro trecho da curva de câmera: zenital (fov ~22°, olhando reto para baixo) e luz "gráfica" já acesa (sem o palco no escuro).
- Transição para a grua com Acento (seção 6, passo 3.1).

**2.4 HTML/CSS**
- `index.html`: SVG inline da abertura dentro de `.hf-stage`; legenda de abertura nova; `--out` do título continua funcionando.
- `hero-film.js`: crossfade SVG → canvas no `film-ready`; se a página carregar já rolada (T > 0,02), pula o loop e entra no estado certo.

**Aceite da Fase 2:** primeiro quadro nunca preto (com e sem JS, com e sem WebGL); loop rodando a 60 qps no desktop e ≥ 30 qps no nível médio; troca SVG→WebGL imperceptível (diferença de pixels < 2% na captura de transição); Felipe aprova pela prévia com `?motion=full` **e** com movimento reduzido.

---

## FASE 3 — Meio do filme: o traço vira posição, ideia e compasso  *(1 sessão)*

### 6.1 Nova linha do tempo do hero
| Cena | T | Acontece |
|---|---|---|
| SC 01 · A digital | 0,00–0,10 | pattern vivo (Fase 2) |
| SC 02 · Posição | 0,10–0,22 | traços recolhem em onda (escalonamento 50%), sobra 1 → **morfa** para o caminho da fita vermelha; câmera inclina do zenital para a grua (Acento); o ciclorama aparece |
| SC 03 · Ideia | 0,22–0,38 | a ponta vermelha segue e **risca o contorno do símbolo** saindo do fim da fita (o traço é contínuo; some a pena "nib" que surgia do nada) |
| SC 04 · Ritmo | 0,38–0,60 | o corpo sobe e marca o compasso (atual; levantar com Acento) |
| SC 05 · Presença | 0,60–0,78 | telas entram com os trabalhos reais (capas novas da Fase 1) |
| SC 06 · Aplicações | 0,78–0,92 | Fase 4 |
| Saída | 0,92–1,00 | Fase 5 |

Comprimento: `.hf` 640vh → ~720vh (desktop) e 520vh → ~580vh (celular). Medir: se a rolagem total passar de ~8 telas, encurtar o Ritmo antes de alongar.

### 6.2 Mapa de dependências (tudo que muda junto — checar item por item)
`HERO_SHOTS` (hero-studio.js) ↔ `SHOT_NAMES` (hero-film.js) ↔ `.hf-sub-item[data-shot]` ↔ `.hf-ch[data-shot]` (trilho de capítulos) ↔ texto `vh` de acessibilidade ("Filme em cinco cenas…") ↔ `FINALE` ↔ `R = T / 0.72` e todos os `seg(R, …)` ↔ `KEYS[].t` da câmera ↔ `wantVideos` (T > 0,6) ↔ `stagePres`/`presP` ↔ `--out`/`--fade` em `ui()` ↔ `FILM_SECONDS` (timecode) ↔ `.hf` height (CSS desktop e `@media`).
**Regra:** trocar números mágicos por uma tabela única `TIMELINE` (início/fim de cada evento) exportada de `hero-studio.js` e lida por `hero-film.js`. Assim uma mudança de tempo não esquece ninguém.

**3.1 Passos:** tabela `TIMELINE` → morfose traço→fita (reamostrar os dois para N pontos e interpolar com Acento) → contorno contínuo a partir da fita → câmera zenital→grua → legendas/capítulos atualizados (PT/EN).

**Aceite:** nenhuma cena "some" (cada uma com ≥ 40vh de rolagem); teste da zona morta passa (8.3); clique nos capítulos leva ao início certo de cada cena.

---

## FASE 4 — Final: "Uma marca, cinco usos, o mesmo compasso"  *(2 sessões)*

### 7.1 Ideia
No tempo forte do corte, as telas deixam os trabalhos reais e cada uma passa a mostrar **uma aplicação diferente do mesmo sistema**, geradas ao vivo a partir do símbolo e do pattern. Todas batem no mesmo metrônomo. Trocar o temperamento (Precisa · Fluida · Enérgica) muda **as cinco ao mesmo tempo**: a prova visual de que é um sistema, não um vídeo. Cada tela ganha um rótulo projetado (os `hf-tag` que hoje somem no corte).

### 7.2 As cinco aplicações (D2)
| Tela | Aplicação | O que se vê (loop de 4 compassos) | Serviço que prova |
|---|---|---|---|
| TV 16:9 | **Ident / assinatura** | um traço do pattern entra, risca o símbolo (Acento), o símbolo preenche e assenta com a curva do temperamento; assinatura "pelimotion.art" | Motion system |
| Stories 9:16 | **Social / tipografia cinética** | "Como sua / marca / se move." empilhando por tempo em Instrument Serif; um traço sublinha e vira o "arraste para cima" | Campanhas |
| Feed 1:1 | **Motion kit** | grade 2×2: carregador (traço girando), transição (traço varre a tela), lower-third, ícone saltando, cada um com o nome da curva | Motion kit |
| UI | **Interface** | botão → pressionar → símbolo vira loader → confirmação (o único vermelho do final) | Micro-interação |
| LED 21:9 | **Palco / experiência** | o pattern em escala gigante fluindo como visual de palco, com o símbolo pulsando no tempo forte | Eventos e salas imersivas |

### 7.3 Técnica (D3 = ao vivo)
- `assets/js/film/apps.js` (novo): 5 desenhos em Canvas 2D (`Path2D(MARK_D)` + dados do pattern), funções puras `draw(ctx, beatPhase, temp, t)`.
- Cada tela usa uma `CanvasTexture` (TV 1024×576, Stories 432×768, Feed 512², UI 256², LED 1344×504; nível médio: metade e 30 qps).
- **Remove os 4 render targets HDR e `renderFeeds()`** → o final fica **mais barato** que hoje (sem re-render da cena 4×).
- O cursor continua comandando a luz do estúdio (sombras e reflexo nas telas) e passa a ser também um parâmetro comum às 5 aplicações (ex.: posição da onda do pattern no LED e no motion kit).
- Movimento reduzido: as aplicações andam com a rolagem (fase = posição no trecho), não sozinhas.
- Cartão final (legenda): "Uma marca. Cinco usos. O mesmo compasso." + "Ver os trabalhos" / "Começar um projeto" (copy a confirmar).

**Passos:** 4.1 `apps.js` + página de teste isolada `lab/apps/` (noindex, não publicada no sitemap) para aprovar cada aplicação sozinha → 4.2 integrar nas telas e remover os monitores → 4.3 rótulos por aplicação (PT/EN) → 4.4 temperamento e cursor ligados às 5 → 4.5 medição de custo.

**Aceite:** Felipe aprova as 5 no `lab/apps`; no hero, ao trocar o temperamento as 5 mudam juntas; quadro máximo no corte ≤ o atual (referência: Chromium 4× CPU 16,8 ms).

---

## FASE 5 — Saída em cascata  *(1 sessão)*

**Ideia:** no fim do filme (T 0,92 → 1,00) as cinco telas **sobem para fora do quadro uma a uma**, com escalonamento de 1 unidade, sobreposição de 50% e um leve giro em direção à câmera (Acento). A câmera fica parada; o estúdio escurece até a cor exata do fundo da página. Ao mesmo tempo, os cartões de Trabalhos entram de baixo com o mesmo escalonamento. O olhar segue um único vetor para cima: as telas saem por cima enquanto a grade de trabalhos chega por baixo.

**Ordem de saída** = ordem dos primeiros cartões da grade (16:9 primeiro), para a passagem parecer que as telas "viraram" os cartões.

**Técnica e garantias:**
- Tudo guiado pela rolagem (rebobinar funciona).
- Últimos 3% do trecho: `clearColor`, névoa e ciclorama → cor do `--bg` da página no tema atual. Teste: a última linha de pixels do canvas = cor do topo de `#trabalhos` (±2 por canal) nos dois temas.
- "Pular filme" e capítulos continuam funcionando; o atalho para `#trabalhos` não passa pela cascata.
- **Extensão opcional (P2, só depois de tudo aprovado):** FLIP 3D→DOM, projetando os 4 cantos de cada tela no último quadro e animando clones até o retângulo real de cada cartão. Fica fora do caminho crítico.

**Aceite:** sem costura visível entre o filme e Trabalhos (captura em 1440 e 390, claro e escuro); rebobinar sem saltos.

---

## FASE 6 — Serviços: "A moldura cresce"  *(2 sessões)*

### 8.1 Ideia
O título já promete: **"Do motion kit à sala imersiva."** A seção mostra isso literalmente: uma moldura que **muda de tamanho e de formato** conforme o serviço, do quadrado pequeno de um kit à sala que envolve a tela. A escala vira a narrativa e, ao mesmo tempo, o menu.

| # | Serviço | A moldura vira… | Mídia real (sugestão; confirmar) |
|---|---|---|---|
| 01 | Motion system e kit | 1:1 pequeno + 3 mini-tiles de UI ao redor (o kit) | Logo Reveals / Funky Room logo 3D |
| 02 | Campanhas e desdobramentos | 16:9 que **se divide** em 16:9 + 9:16 + 2:1 | UniBrasil (master, stories, DOOH: as 4 peças existem) |
| 03 | CGI e filme | 2.39:1 com tarjas de cinema | BMW My App / Suzano Centro de Inovação 3D |
| 04 | Eventos e experiências | LED 21:9 de ponta a ponta, que **dobra** em 3 paredes (sala imersiva, CSS 3D) | Funky Room palco / EQI Cirque / BC Mapping |
| 05 | Parceria com agências e produtoras | a moldura ganha um "slot" de marca do parceiro: storyboard → peça final (white label) | D8 |

**Painel prático abaixo da moldura (o que hoje falta):**
- **O que você recebe** (3–5 entregáveis concretos)
- **Ideal para** (chips: Marca · House · Agência · Produtora). Clicar num chip **pré-configura o Processo** com o mesmo perfil (estado compartilhado), costurando as duas seções.
- **Prazo típico** (D7, ou omitido)
- **Ver case →** (link direto para o cliente no `/portfolio`)
- **Pedir este serviço →** `/bora?servico=<id>` (o `/bora` passa a pré-marcar o serviço; mudança pequena e isolada)

### 8.2 Técnica
- **DOM + CSS + 1 vídeo ativo por vez** (sem 3º contexto WebGL). Moldura = um elemento com `aspect-ratio` e escala animados via FLIP com Acento; troca de mídia com máscara de traço do pattern (SVG `mask`, curva Acento).
- Desktop: seção fixa (~5 × 70vh); a etapa ativa vem de sentinelas invisíveis + `IntersectionObserver` (robusto, sem cálculo por quadro). Lista à esquerda = botões que rolam até a etapa (`aria-current`); teclado ↑/↓.
- Celular: sem fixar; 5 cartões verticais, cada um já no formato final, com navegação por chips fixa no topo.
- Vídeo: `preload="none"`, só o ativo toca, pôster da Fase 1, pausa fora da tela; Save-Data/2G → só pôster.
- Movimento reduzido: a moldura troca por crossfade (sem escala); vídeo toca só com clique.
- Todo o texto fica no HTML (SEO), nada injetado.

**Passos:** 6.1 conteúdo (copy PT/EN + mídia por serviço, aprovado antes do código) → 6.2 estrutura HTML/CSS estática acessível (já é o fallback) → 6.3 moldura + FLIP + máscaras → 6.4 painel prático + estado compartilhado com o Processo + `/bora?servico=` → 6.5 celular → 6.6 QA.

**Aceite:** em 10 s um visitante identifica os 5 serviços e chega ao pedido de um deles com 1 clique; axe 0; rolagem p95 ≤ 18 ms; 1 vídeo decodificando por vez.

---

## FASE 7 — Processo: "Do briefing à estreia"  *(2–3 sessões)*

### 9.1 Ideia
Um **único palco fixo, de tela cheia**, onde um mesmo objeto se transforma de etapa em etapa (como no hero). Nada de 4 cenários separados: cada transição é um **corte casado** em que o objeto de uma etapa vira o da próxima. O texto vira legenda comercial sobre o palco: o que acontece, **o que você recebe** e **o que você decide**.

| Etapa | Imagem | Ponte para a próxima | Você recebe / decide |
|---|---|---|---|
| 01 Diagnóstico e testes | referências caem no piso (zenital, mesma gramática da abertura do hero) → viram 3 gestos (traços do pattern) A/B/C em teste → **um fica vermelho** (rima com a Posição do hero) | o traço vermelho se estica e vira o eixo de uma linha do tempo | Recebe: território, testes, direção recomendada · Decide: a direção |
| 02 Pré-produção | os quadros do storyboard caem em ordem sobre o eixo vermelho; 4 trilhas (roteiro, arte, cronograma, tecnologia) se preenchem; um **selo de aprovação** fecha a etapa | a câmera sobe ao zenital; a linha do tempo encolhe até um ponto: **o diretor, no Rio** | Recebe: roteiro, board, cronograma, formato · Decide: aprova antes de produzir |
| 03 Time sob medida | **mapa do Brasil em pontos** no piso; contador grande **01**; núcleos acendem nas cidades reais (D5) com arcos até o Rio; "Remoto e enxuto" para em ~5; "Grande, no local" sobe até **20+** e os arcos convergem para a cidade do evento | os pontos acesos sobem como luz e viram os pixels das telas de entrega | Recebe: o time e a estrutura certos, nem maior nem menor · Decide: escala |
| 04 Produção e entrega | as entregas do cenário (configurador) sobem como telas, em cascata (rima com o final do hero); última: **estreia** (play) | CTA no próprio palco: "Desenhar o meu projeto" | Recebe: as peças, no formato e no lugar certos |

**Configurador dentro do palco:** "Quem chega" e "Escala" saem de cima da seção e viram um HUD compacto no canto do palco. A mudança aparece **ao vivo na etapa em que o usuário estiver** (entrada do texto na 01, time e mapa na 03, entregas na 04). No celular: um seletor compacto fixo na base do palco.

### 9.2 Técnica
- `assets/js/film/process-story.js` (novo) substitui `process-sets.js` (que fica atrás de `?proc=v1` até a aprovação e depois é apagado).
- Um set só (X = 0); a câmera orbita, aproxima e sobe ao zenital (Acento nas passagens) em vez de viajar 16 m entre cenários.
- **Mapa do Brasil:** contorno do Natural Earth (domínio público) → `scripts/data/brazil-dots.mjs` (JS puro, ponto-no-polígono, sem dependência) → `assets/js/film/brazil-dots.js` (~1.800 pontos int16, ≤ 8 KB gzip). Projeção equiretangular com correção de cos(latitude). Render: `InstancedMesh` de discos no piso (1 draw call); nós e arcos = `ribbon` + `reveal` existentes.
- Contador "01 → 20+": HTML sobreposto usando o odômetro que já existe (`kinetic.js`), lido por leitor de tela como "Time: 20 pessoas" (`aria-live="polite"`, só no fim da contagem).
- Rótulos 3D→HTML: reaproveitar `mkLabel`/projeção do atual.
- Layout: palco `100svh` fixo, legendas sobrepostas à esquerda com fundo legível (desktop); no celular, palco 58svh + legenda logo abaixo **dentro do mesmo bloco fixo** (não uma lista separada).
- Fallback (sem WebGL): lista editorial com o mapa estático em SVG (o mesmo dado de pontos) e o contador.

**Passos:** 7.1 copy comercial PT/EN + D5/D6/D7 → 7.2 `brazil-dots` + validação visual do mapa → 7.3 palco único + câmera + etapa 01 → 7.4 etapa 02 + ponte → 7.5 etapa 03 (mapa, contador, escala) → 7.6 etapa 04 + CTA → 7.7 configurador no HUD + estado compartilhado com Serviços → 7.8 celular + fallback → 7.9 QA.

**Aceite:** um usuário que só rola entende: começa com diagnóstico, aprova antes de produzir, o time cresce de 1 a 20+ pelo Brasil, termina em estreia e CTA. As 3 pontes são contínuas, sem corte seco nem cenário vazio. Configurador muda o palco ao vivo em qualquer etapa.

---

## FASE 8 — QA global, desempenho e publicação  *(1 sessão)*

**8.1 Matriz de testes:** Chromium / WebKit / Firefox × 1440×900 / 1024×768 / 390×844 / 412×915 (Android médio, 4× CPU) × claro/escuro × normal/reduzido × PT/EN × `?q=off` (sem WebGL).
**8.2 Desempenho:** Lighthouse mobile ≥ 90 e desktop ≥ 98 (hoje: 95–97 / 100; não regredir mais que 5 pontos); TBT ≤ 200 ms; 1ª tela ≤ 260 KB; rolagem p95 ≤ 18 ms; nível médio ≥ 30 qps.
**8.3 Teste da zona morta** (script): rola o hero em passos de 40 px e compara quadros consecutivos; falha se a diferença ficar abaixo do limiar em mais de 2 passos seguidos.
**8.4 Acessibilidade:** axe 0 em 6 cenários; foco visível em capítulos, chips, lista de serviços e configurador; nenhum conteúdo só visual sem texto equivalente; loops com mais de 5 s têm pausa (WCAG 2.2.2).
**8.5 SEO:** H1 e textos de Serviços/Processo no HTML; `sitemap.xml` sem mudança de URL; `lab/*` com `noindex` e fora do sitemap.
**8.6 Publicação:** prévia Vercel → aprovação → merge → conferir produção (capas 200, sem 404 no console) → IndexNow para `/` e `/?lang=en` → `STATUS.md`.

---

---

## Execução (2026-12-15) — o que foi feito, por fase

Executado de forma autônoma a pedido do Felipe ("tome decisões de forma agêntica"). D1–D4 seguiram a recomendação; **D5–D8 não foram inventados** (ver abaixo e seção 11).

| Fase | Status | Commit(s) | Observações |
|---|---|---|---|
| 0 Preparação e segurança | [x] | `fix(api)`, `fix(content)`, `fix(admin)`, `feat(motion)`, `chore(qa)` | `upload-frame` exige sessão Supabase admin/editor + checagem de bytes; `/api/bunny/scan` (só admin); `aspect 9/16` em 94 vídeos; curva Acento; `?motion=full` e chaves `?hero/svc/proc` |
| 1 Capas | [x] | `feat(capas)` | 7 capas escolhidas por pontuação + revisão visual; 28 arquivos `_cover-v1{,-720}.{jpg,webp}` na CDN (nenhum sobrescrito). WebP enviados, ainda não usados |
| 2 Abertura "A digital" | [x] | `feat(film)`, `feat(hero)` | 169 traços do PLM_PATTERN01 (IoU 0,91, 9 KB gzip), relevo no piso (alto) / fita (médio); clareiras medidas do DOM (título, nav, HUD, legendas); SVG da 1ª pintura casado com o WebGL (IoU 0,73) e máscara em faixa. Esqueletização em numpy puro (scikit-image sem wheel para Python 3.15) |
| 3 Meio do filme | [x] | `feat(hero)` | tabela `TIMELINE` única; traço sobrevivente → fita vermelha → ponte → contorno contínuo; câmera zenital → grua com Acento; teste de zona morta passa (pior sequência = 2) |
| 4 Final (aplicações) | [x] | `feat(film)`, `feat(hero)` | 5 aplicações em Canvas 2D ao vivo (`apps.js`), `lab/apps` (noindex); temperamento muda as 5; celular mostra as 5 telas |
| 5 Saída em cascata | [x] | `feat(hero)` | ordem tv → led → feed → stories → ui; estúdio escurece até `--bg` |
| 6 Serviços | [x] | `feat(servicos)`, `fix(servicos)` | moldura DOM/CSS (1:1 → 16:9 desdobrado → 2.39 → 21:9 em sala → storyboard); 1 vídeo por vez, montada só perto da seção; painel "o que você recebe / ideal para / ver case / pedir este serviço"; `/bora?servico=` pré-marca escopo; pausa sempre visível. **Sem prazos (D7) e sem exemplo de agência (D8)** |
| 7 Processo | [x] | `feat(processo)` | palco único (`process-story.js`), Brasil em pontos (`brazil-dots.js`, Natural Earth 1:50m, 3,6 KB gzip), contador com `aria-live` só no número final, configurador no HUD do palco, "Você decide" por etapa. **Posições do time ilustrativas (D5); número = papéis já publicados: 5 remoto / 12 no local (D6)**, não o "20+" |
| 8 QA | [x] parcial | `perf(v2)` | ver tabela abaixo. Lighthouse mobile local ficou abaixo do alvo e é ruidoso: medir no PageSpeed da prévia |

### Resultados da Fase 8 (local, `npm run build` + `dist/`)
| Item | v1 (padrão) | v2 (`?hero=v2&svc=v2&proc=v2`) | Alvo |
|---|---|---|---|
| axe (8 cenários: 1440/390 × claro/escuro × normal/reduzido) | 0 | 0 (também com `q=off`) | 0 |
| Erros de console (Chromium/WebKit/Firefox × 1440/390) | 0 | 0 (1 erro CORS transitório no Firefox não reproduziu) | 0 |
| html-validate `index.html` | 11 (pré-existentes) | 11 (os mesmos) | sem novos |
| Zona morta (passos de 40 px, reduzido) | — | pior sequência 2 | ≤ 2 |
| 1ª tela até o `load` | 270 KB | 248 KB | ≤ 260 KB |
| Rolagem rAF contínua (método novo, headless) | p95 33,3 ms | p95 33,4 ms | ≤ 18 ms — **o método mede igual na v1; não há regressão, mas o alvo não é aferível assim** |
| Lighthouse desktop | 100 | 98 | ≥ 98 |
| Lighthouse mobile (local, simulado, 3+ execuções) | 73–91 (média ~83) | 70–85 (média ~77) | ≥ 90 / não regredir > 5 — **pendente: medir no PageSpeed da prévia** |

Trace com CPU 4×: nenhuma tarefa > 100 ms nos 5 s iniciais em v1 nem v2; a tarefa longa do hero v2 caiu de ~500 ms para ~90 ms (montagem em etapas). O LCP do Lighthouse é o parágrafo `.hero-lead` (igual na v1).

### Pendências para o Felipe
1. Revisar na prévia com `?hero=v2&svc=v2&proc=v2&motion=full` **e** sem `motion=full` (movimento reduzido).
2. Responder D5 (cidades/regiões reais), D6 (números do time), D7 (prazos) e D8 (exemplo white label).
3. Aprovar a copy da seção 11.
4. Capa da Suzano é clara numa fileira de capas escuras: aceitar ou escolher outro quadro.
5. Depois da aprovação: tornar v2 padrão, manter `?hero=v1` por 1 semana, apagar `process-sets.js`/`hero-studio.js` v1.

---

## 10. Riscos globais e mitigação

| Risco | Mitigação |
|---|---|
| Esqueleto do pattern sai sujo | Plano B procedural (2.1) + comparação visual antes de seguir |
| Filme fica longo demais | Orçamento: ≤ 8 telas de rolagem; encurtar o Ritmo primeiro; capítulos + "Pular filme" sempre visíveis |
| 88/88 com rolagem dá "zona morta" | Camada contínua sempre ativa + teste 8.3 |
| Celular médio engasga com pattern + telas | Nível médio: fita plana, metade dos traços, canvases a 30 qps e meia resolução; medir no passo, não no fim |
| Cache da CDN serve capa velha | Nomes novos versionados; nunca sobrescrever |
| Felipe vê a versão reduzida e acha que não anima | `?motion=full` em toda prévia + revisar também a reduzida |
| Texto inventado vira promessa comercial | Toda copy nova passa pela seção 11 antes de publicar |
| Terceiro contexto WebGL | Proibido; Serviços em DOM |
| Regressão do hero atual | `?hero=v1` disponível 1 semana depois da troca |

## 11. Copy a confirmar (preencher conforme as fases)
- Legenda de abertura nova ("Toda marca já tem um jeito de se mover.")
- Legenda e cartão final ("Uma marca. Cinco usos. O mesmo compasso.")
- Rótulos das 5 aplicações
- Serviços: "você recebe", "ideal para", prazos (D7)
- Processo: "você recebe / você decide" por etapa; cidades e funções (D5); números do time (D6)

**Texto efetivamente escrito nesta execução (PT; EN equivalente no HTML) — tudo a confirmar:**
- Hero v2, legendas: Abertura · A digital — "Toda marca já tem um jeito de se mover." · 01 Posição — "De todos os gestos possíveis, fica o que só ela faz. Ele marca o lugar." · 02 Ideia — "O mesmo traço vira ideia: um desenho que só essa marca faria." · 04 Presença — "Do celular ao painel de LED, a mesma pulsação — em peças reais." · 05 Aplicações — "Uma marca. Cinco usos. O mesmo compasso." + "Troque o temperamento: as cinco telas mudam juntas."
- Rótulos das telas no final: "16:9 · Ident · assinatura", "9:16 · Social · tipografia", "1:1 · Motion kit", "UI · Interface", "21:9 · Palco · LED".
- Serviços: títulos "O que você recebe" e "Ideal para"; mapeamento "ideal para" (kit: Marca, House · campanhas: Marca, Agência · CGI: Marca, Agência, Produtora · eventos: Marca, Produtora · parceria: Agência, Produtora, House); mídia por serviço (kit = Funked Up logo reveal; campanhas = Suzano; CGI = BMW My App; eventos = Funky Room 3 overview; parceria = storyboard do símbolo + "Sua marca aqui"); "Ver case" de kit e eventos aponta para `/portfolio/funky-room`; rótulos técnicos da moldura ("16:9 → 9:16 · 1:1", "21:9 · LED → sala", "storyboard → peça").
- `/bora?servico=`: kit → pílula "Motion Branding"; campanhas/parceria → "Orçamento Personalizado"; CGI → "Filme CGI / 3D"; eventos → "Cenografia / Ao Vivo"; o campo "Tipo de demanda" é preenchido com o nome do serviço.
- Processo v2: "Você decide": 01 a direção · 02 aprova antes de produzir · 03 a escala do time · 04 onde e quando estreia. Rótulos no palco: "Teste A/B/C", "Direção escolhida", "Aprovado antes de produzir", "Direção criativa · Rio", "pessoas no time", "Estreia".
- **D5:** os pontos do time no mapa são posições ilustrativas (sorteadas dentro do Brasil, longe do Rio), sem nome de cidade. **D6:** o contador usa os papéis já publicados (1 direção + 4 remoto = 5; + 7 no local = 12), não "20+". **D7:** nenhum prazo exibido. **D8:** parceria sem exemplo de cliente.

## 12. Referências consultadas
- Reação-difusão em GPU: [piellardj/reaction-diffusion-webgl](https://www.github.com/piellardj/reaction-diffusion-webgl), [Karl Sims — RD Tool](https://karlsims.com/rdtool-help.html), [Multi-Scale Turing Patterns (rreusser)](https://rreusser.github.io/notebooks/multiscale-turing-patterns)
- Narrativa por rolagem: [NRK + scroll-driven animations (Chrome)](https://developer.chrome.com/blog/nrk-casestudy), [Scrollytelling with maps and charts](https://loomcollective.github.io/scrollytelling-with-maps-and-charts/), [Shorthand — stories with maps](https://shorthand.com/the-craft/how-to-tell-stories-with-maps)
- Estúdios de motion (referência de serviços/interação): [Awwwards — Manet](https://www.awwwards.com/sites/manet), [Awwwards — Blackmeal](https://www.awwwards.com/sites/blackmeal), [Awwwards — Design+Motion](https://www.awwwards.com/sites/designplusmotion)
- Mapa: Natural Earth (domínio público)

---

## Ordem e estimativa
| Fase | Sessões | Depende de |
|---|---|---|
| 0 Preparação e segurança | 1 | — |
| 1 Capas | 1–2 | D4 |
| 2 Abertura | 2 | D1 |
| 3 Meio do filme | 1 | Fase 2 |
| 4 Final (aplicações) | 2 | D2, D3, Fase 3 |
| 5 Saída em cascata | 1 | Fase 4 |
| 6 Serviços | 2 | D7, D8, Fase 1 (pôsteres) |
| 7 Processo | 2–3 | D5, D6, D7 |
| 8 QA e publicação | 1 | todas |

Fases 1, 6 e 7 não dependem do hero: podem ser intercaladas se o Felipe quiser ver resultado rápido (sugestão: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8).
