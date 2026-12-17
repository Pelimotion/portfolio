# PELIMOTION — Creative Direction & Motion Branding Atelier
> **Repositório Oficial do Ecossistema Pelimotion**  
> Produção Global: **[pelimotion.art](https://pelimotion.art)** | Intake & Scoping Hub: **[pelimotion.art/bora](https://pelimotion.art/bora)** | Pavilhão 3D: **[gigantera.xyz](https://gigantera.xyz)**

---

## 🧭 Sumário Executivo

A **Pelimotion** é um ateliê de direção criativa e motion branding sediado no Centro do Rio de Janeiro com atendimento global. Criamos sistemas visuais cinéticos, filmes CGI de alta precisão, cenografias imersivas e pipelines generativos integrados a IA para marcas que recusam o genérico e definem o ritmo do mercado.

Este repositório consolida o ecossistema digital da Pelimotion: landing page institucional, hub de intake e orçamentação técnica (`/bora`), catálogo completo de projetos (`/portfolio`), currículo executivo (`/curriculum`), cockpit de telemetria audiovisual em tempo real (`/penumbra`), motor de automação de campanhas (`/ads`), painel administrativo de mídia (`/admin`) e portal de acesso unificado (`/login`).

---

## 💎 Marcas & Clientes Atendidos

Com mais de 8 anos de prática e mais de 40 campanhas de marca veiculadas em 12 países, o estúdio desenha a linguagem cinética de grandes players nos setores automotivo, financeiro, alta moda, bioindústria e cultura:

```
BMW · Subaru · Hyundai · Shell · SPFW · Unibrasil · EQI · Motul · Suzano · O Boticário · Colcci · CAOA Tiggo · Movida · Rockset
```

---

## 🏛️ Topologia Arquitetural (Zero-Bandwidth Origin + Media Edge)

O projeto adota uma arquitetura híbrida projetada para velocidade instantânea (sub-segundo) na borda, zero custo de banda excedente na origem e streaming de alta fidelidade via CDN dedicada:

```mermaid
graph TD
    subgraph CLIENT["Navegador do Usuário (Desktop / Mobile / Tablet)"]
        UI["Interface Gráfica, Canvas 3D e Partículas Reativas"]
        WEBAUDIO["Web Audio API (Haptics, FFT e Síntese Harmônica)"]
        INTAKE["Intake Engine Black Neumorphic (/bora)"]
        ADMIN_WASM["FFmpeg.wasm (Transcoding Client-side no /admin)"]
    end

    subgraph VERCEL["Vercel Global Edge (Zero-Bandwidth Origin)"]
        V_STATIC["Static Hosting (HTML5 Semântico, CSS3 Vanilla, ES Modules)"]
        V_ROUTING["vercel.json Routing Hub (/bora, /talk, /portfolio, /penumbra)"]
        V_HEADERS["Security Headers (nosniff, SAMEORIGIN, strict-origin)"]
        V_SERVERLESS["Serverless API Functions (/api/config, /api/meta-ads, /api/send-briefing)"]
    end

    subgraph BUNNY["Bunny.net CDN & Edge Storage (NY / Frankfurt / São Paulo)"]
        B_VIDEOS["Vídeos Cinéticos em Loop (.mp4 - Byte-Range 206)"]
        B_AUDIO["Áudio Master + Previews (.mp3 em 48kHz)"]
        B_STILLS["Stills Giclée e Texturas em Alta Resolução (.jpg, .png)"]
        B_WASM["Motores WebAssembly (ffmpeg-core.wasm - 32 MB)"]
    end

    subgraph SUPABASE["Supabase Cloud"]
        SB_AUTH["Auth Unificado (Email/Senha + Google OAuth)"]
        SB_DB["PostgreSQL com Row Level Security (RLS) & Roles"]
    end

    subgraph GIGANTERA["Pavilhão 3D Autoral (gigantera.xyz)"]
        G_APP["React 19 + Vite + Three.js WebGL (301 Redirect de /gigantera)"]
    end

    UI -->|Carrega Assets Estáticos ~17MB| V_STATIC
    V_ROUTING -->|Roteamento Seguro com Headers| V_HEADERS
    V_ROUTING -->|Redirect 301| G_APP
    INTAKE -->|Gera Protocolo BORA-26-XXXX| CLIENT
    UI -->|Streaming HTTP 206 sem Custo de Origem| B_VIDEOS
    UI -->|Áudio e Texturas via CDN Replicada| B_AUDIO
    ADMIN_WASM -->|Download .wasm sem tocar cota Vercel| B_WASM
    UI -->|Autenticação e Sessão via /shared/auth.js| SB_AUTH
```

---

## 🗺️ Matriz de Subprojetos e Módulos

| Rota / Módulo | Stack Tecnológica | Responsabilidade / Funcionalidade | Arquivo de Entrada |
| :--- | :--- | :--- | :--- |
| **`/` (Home)** | HTML5, CSS Vanilla, ES Modules, Three.js (vendorizado) | Filme 3D do hero guiado pela rolagem ("O gesto"), Trabalhos, Serviços, Processo, manifesto NÓS e marcas atendidas | [`index.html`](./index.html) |
| **`/bora`** | HTML5, CSS Neumorphic, Web Audio API | Intake de escopo técnico, gerador de protocolo `BORA-26-XXXX`, saída dupla WhatsApp/E-mail | [`bora/index.html`](./bora/index.html) |
| **`/portfolio` (`/v1`)** | HTML5, Canvas Espectrais, Grid Dinâmica | Catálogo completo de trabalhos e filmes com modal de alta resolução | [`legacy/V1/portfolio/index.html`](./legacy/V1/portfolio/index.html) |
| **`/curriculum`** | HTML5 semântico, CSS Print-ready | Dossiê de carreira, histórico e capabilities de Felipe Conceição | [`Curriculum/index.html`](./Curriculum/index.html) |
| **`/penumbra`** | Web Bridge TouchDesigner, Telemetria NDI | Cockpit de controle e monitoramento de engine áudio-reativa VJ | [`penumbra/index.html`](./penumbra/index.html) |
| **`/briefing`** | HTML5, Supabase Client, Canvas Sequence | Formulário de briefing imersivo com sequence visual em background | [`briefing/index.html`](./briefing/index.html) |
| **`/ads`** | HTML5, Space Grotesk, Autopilot Engine | Painel de inteligência de tráfego e campanhas de distribuição | [`ads/index.html`](./ads/index.html) |
| **`/admin`** | HTML5, CSS3, JS Vanilla, Bunny API | Painel de controle de mídia, deploy hub e conversor de GIFs | [`admin/index.html`](./admin/index.html) |
| **`/login`** | HTML5, DM Mono, Supabase Auth | Portal seguro com autenticação unificada Google / Email | [`login/index.html`](./login/index.html) |
| ~~`/blog`~~ | — | Removido em 2026-12-08: `/blog` e `/en/blog` redirecionam (301) para a home | [`vercel.json`](./vercel.json) |
| **`/gigantera`** | 301 Redirect para `gigantera.xyz` | Redirecionamento permanente para o pavilhão 3D independente | [`vercel.json`](./vercel.json) |

---

## 🖤 Identidade Visual & Design System Oficial

### 1. Família Oficial de Símbolos (`PLM_SIMBOLO`)
O branding oficial é estritamente padronizado nos seguintes ativos vetoriais e rasterizados:
- **`PLM_SIMBOLO_BRANCO.png`**: Símbolo horizontal oficial para fundo escuro (Dark Mode).
- **`PLM_SIMBOLO_PRETO.png`**: Símbolo horizontal oficial para fundo claro (Light Mode).
- **`PLM_SIMBOLO_REDUZIDO_BRANCO.png`**: Monograma reduzido para badges e favicons em modo escuro.
- **`PLM_SIMBOLO_REDUZIDO_PRETO.png`**: Monograma reduzido para badges e favicons em modo claro.
- **`LOGO.ico`** (e fallback `logo.ico`): Favicon multi-resolução oficial.

### 2. Direção Tipográfica
- **Editorial Brutalista:** `Instrument Serif` (itálico e regular) para contrastes de destaque e títulos curatoriais.
- **Identidade Cinética & Telemetria:** `Space Grotesk` (300 a 900) para hierarquia institucional, labels técnicos e dados.
- **Interface & Legibilidade:** `Inter` (300 a 700) para fluxos de formulário, campos de briefing e corpo de texto denso.

### 3. Estética Black Neumorphic Minimalist (`/bora`)
- **Paleta em Obsidiana:** `#08080a`, `#0e0e12`, `#131318`.
- **Texturas Tácteis:** `assets/patterns/pattern01_web.jpg` em marca d'água a 4% de opacidade com `mix-blend-mode: screen`.
- **Áudio Táctil Senoidal:** Web Audio API nativa com osciladores de 380Hz, 440Hz e 520Hz.

---

## 🎬 Filme v2 (hero · Serviços · Processo)

O hero é um estúdio 3D (Three.js, sem framework) guiado pela rolagem: o pattern da marca (campo de distância do `PLM_PATTERN01`) vira o símbolo em relevo, a câmera o acompanha e as telas 16:9 pousam exatamente sobre os primeiros cartões de Trabalhos (mesmo `<video>`). Serviços tem uma moldura que muda de formato por serviço; Processo é um palco único com mapa do Brasil em pontos.
- **Padrão desde 2026-12-16.** Versão anterior: `?hero=v1&svc=v1&proc=v1`. `?motion=full` ignora "Reduzir movimento".
- **Em teste:** `?hero=v3` ("Sobre a imagem", `assets/js/film/hero-studio-v3.js`): o traço da marca intervém sobre trechos reais do portfólio (Leitura → Corte → Luz → Sala). Trechos na CDN em `Site/hero-v3/`, gerados por `scripts/media/hero-v3-clips.mjs`.
- **Em teste:** `?hero=v4` ("Uma linha, todas as telas", `assets/js/film/hero-studio-v4.js`): a linha da marca divide a tela em células com trabalhos reais → pistas no compasso → formatos reais com o gesto do símbolo → o símbolo em tubo entre as telas. Atlas de vídeo na CDN em `Site/hero-v4/` (`scripts/media/hero-v4-atlas.mjs`). Botão "Pausar movimento"; com "Reduzir movimento" o filme continua vivo no lugar (só sai o movimento vestibular).
- Sem WebGL2, GPU por software ou `?q=off`: hero estático e Processo em lista editorial.
- Código em `assets/js/film/`; geração do campo do pattern em `scripts/media/pattern-sdf.py`; desenho da abertura (SVG das linhas de centro) em `scripts/media/pattern-lines.mjs`.
- QA: `scripts/qa/` (Playwright; roda sobre `dist/`): `check.mjs`, `axe.mjs`, `alive.mjs` ("nunca parado").

---

## 🚀 Pipeline de Build & Deploy Contínuo

### Scripts Disponíveis:
```bash
# Executa o empacotamento estático otimizado para a pasta /dist
npm run build

# Executa servidor local para teste e visualização
npx serve .
```

### CI/CD:
- **Build Script:** [`scripts/build.js`](./scripts/build.js) limpa `/dist`, empacota todos os módulos ativos, gera métricas de tempo e arquivos em menos de 1 segundo.
- **GitHub Actions:** [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) valida a integridade do build em cada push e pull request para `main`.
- **Deploy:** Deploy contínuo em produção via Vercel Edge integrado ao GitHub.
- **Segurança:** Cabeçalhos `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` e `Referrer-Policy` aplicados na borda pelo [`vercel.json`](./vercel.json).

---
*Pelimotion Studio — Motion Branding & Creative Direction. Rio de Janeiro, Brasil.*
