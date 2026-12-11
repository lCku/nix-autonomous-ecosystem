# Nix Autonomous Agent Ecosystem — Lightweight 24/7 Multi-Mission System on 1.9 GiB Legacy Hardware

[![Node.js](https://img.shields.io/badge/Node.js-ESM%20%2B%20CJS-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Pure JS](https://img.shields.io/badge/Runtime-Pure%20JS%20(0%20.node)-F7DF1E?logo=javascript&logoColor=black)](#real-benchmarks--engineering-metrics)
[![Unit Tests](https://img.shields.io/badge/node%3Atest-216%2F216%20Passing-2ea44f)](#real-benchmarks--engineering-metrics)
[![systemd Cgroups](https://img.shields.io/badge/systemd-MemoryHigh%20160M%20%2F%20Max%20220M-0A66C2)](#real-benchmarks--engineering-metrics)
[![Security](https://img.shields.io/badge/Security-Anti--SSRF%20%2B%20wrapUntrusted-critical)](docs/ARCHITECTURE.md#1-policy-gate--security-model)
[![Frontend](https://img.shields.io/badge/Frontend-Zero--innerHTML%20DOM-blueviolet)](docs/ARCHITECTURE.md#5-interactive-brain--telegram-control-center)

> **[Leer en Español (README.es.md)](README.es.md)** · **[Technical Architecture Deep-Dive (docs/ARCHITECTURE.md)](docs/ARCHITECTURE.md)** · **[Screenshot & Sanitization Guide (docs/SCREENSHOT-GUIDE.md)](docs/SCREENSHOT-GUIDE.md)**

An end-to-end, production-tested autonomous agent, interactive Telegram control center, and freelance operations companion engineered to run 24/7 on a constrained 2009 laptop with **no AVX/SSE4.1 instructions** and **1.9 GiB total RAM**. Built with modern Node.js, zero native `.node` addons in the autonomous harness, strict security boundaries, deterministic financial simulation, and real-time Server-Sent Events (SSE) observability.

---

## The Engineering Challenge

Most modern AI agent stacks assume abundant cloud RAM, headless browsers, vector databases, Redis queues, and AVX2-capable CPUs. This ecosystem was engineered under the opposite real-world constraints:

- **Hardware ceiling:** 2009 Intel Pentium Dual-Core T4300 (`SSSE3` only — **no SSE4.1, no AVX/AVX2**), **1.9 GiB physical RAM**, running headless Linux (`systemd` + `zram`).
- **Concurrent production services:**
  1. **`nix-harness` (Autonomous Multi-Mission Engine):** Polls RSS/JSON feeds and 7 remote job sources, runs a deterministic `$100` paper-trading simulator, tracks study gaps, executes budget-capped multi-platform intel, triages/reads IMAP email strictly via `EXAMINE` + `BODY.PEEK` with a triple anti-OTP/banking shield, and compiles daily executive digests.
  2. **`nix-brain` (Interactive Assistant & Telegram Control Center):** Private Telegram bot (zero-dependency native long-polling, persistent 3×3 quick keyboard, inline `/menu`, native `setMyCommands`, `sendDocument` `.md` export), Discord/Twitch isolated chat, on-demand email reader/cleaner with human approval, and a URL-capturing **Idea Inbox** with DNS anti-SSRF and isolated LLM evaluation. *(Optional Discord voice pipeline with Vosk + Edge Neural TTS ES/EN/KO kept behind `DISCORD_VOICE_ENABLED=false` feature flag to preserve RAM headroom).*
  3. **`freelance-hq` (Companion Operations App & Mobile PWA):** Zero-dependency Node.js + `node:sqlite` ledger for leads, exchange rates, expenses, and invoicing, with automated daily WAL backups and Telegram confirmation bridges (`/fhq`, `/tasas`, `/leads`, `/gasto`, `/ingreso`).
  4. **Live Observability Dashboard ("La Casa de Nix"):** Atomic SSE state synchronization driving an animated SVG diorama and a zero-`innerHTML` Markdown report viewer on `127.0.0.1:3000`.
- **Operational requirement:** Stay rock-solid 24/7 with `> 800 MB` free RAM, yield to human presence (`< 5 s` abort), isolate private vs. public memory completely, and guarantee zero prompt-injection, SSRF, or accidental email/financial mutation paths.

---

## Architecture Diagram

```mermaid
flowchart LR
    subgraph EXT["External Inputs"]
        SRC["RSS / JSON Feeds<br/>7 Job Sources + IMAP"]
    end

    subgraph GATE["Security & Policy Boundary"]
        PG["Policy Gate<br/>Anti-SSRF (IPv4/IPv6 + DNS)<br/>wrapUntrusted + redactSecrets"]
    end

    subgraph HARNESS["nix-harness (Autonomous Engine · systemd cgroup <= 220M)"]
        DW["Sequential Deep-Work<br/>AbortSignal (< 5s yield)"]
        PE["Deterministic Paper Engine<br/>$100 Virtual Capital · 0 LLM Calls"]
        CR["Career Radar + Study Coach<br/>profile.json + Dedup Memory"]
        EM["Safe IMAP Engine<br/>EXAMINE + BODY.PEEK<br/>Triple Anti-OTP/Bank Shield"]
        DD["Daily Digest Builder<br/>Markdown Artifacts (0600)"]
    end

    subgraph SYNC["Live Observability (127.0.0.1:3000)"]
        WS["Atomic WorldSync<br/>HTTP/SSE + X-Nix-Token"]
        UI["Live SVG Diorama<br/>'La Casa de Nix'<br/>Zero-innerHTML Reader"]
    end

    subgraph BRAIN["nix-brain (Interactive Control Center)"]
        TG["Private Telegram Bot<br/>Quick Keyboard + /menu<br/>Idea Inbox + Email Bridges"]
        CH["Isolated Discord / Twitch<br/>AsyncLocalStorage Memory"]
    end

    subgraph FHQ["freelance-hq (Companion Service)"]
        DB["Zero-Dep Node + node:sqlite<br/>Mobile PWA + Daily WAL Backup"]
    end

    SRC --> PG --> DW
    DW --> PE
    DW --> CR
    DW --> EM
    DW --> DD
    PE --> WS
    CR --> WS
    DD --> WS
    WS --> UI
    TG <-->|Loopback X-Nix-Token| WS
    TG <-->|Loopback Bridge| DB
    CH -.->|Human Presence Signal| DW
```

---

## Real Benchmarks & Engineering Metrics

All figures below come from live production telemetry on `<laptop-host>` (`/opt/nix-home/`) and automated `node:test` runs:

| Metric | Observed Production Value | Engineering Significance |
| :--- | :--- | :--- |
| **`nix-harness` Memory (RSS)** | **~55 – 110 MB** | Runs comfortably under `systemd` cgroup limits (`MemoryHigh=160M`, `MemoryMax=220M`) |
| **`nix-brain` + `freelance-hq` RSS** | **~51 – 66 MB** + **~80 MB** | Full 3-service stack runs concurrently on 1.9 GiB RAM |
| **System Available RAM** | **~1.24 – 1.30 GiB free** | Zero swap thrashing (`~2 MB` swap used) across 24/7 operation |
| **Native `.node` Binaries (`nix-harness`)** | **0** | 100% Pure JavaScript — eliminates `SIGILL` crashes on non-AVX/SSE4.1 CPUs |
| **Automated Unit Tests (`node:test`)** | **216 / 216 passing** | `100` `nix-harness` + `71` `nix-brain` + `36` `freelance-hq` + `9` `m1b-backtester` (0 external test frameworks) |
| **Paper Trading Safety** | **100% Paper Mode ($100 virtual)** | Hardcoded virtual ledger; zero real funds, zero exchange keys, zero LLM execution authority |
| **Email Safety Boundary** | **Protocol Read-Only + Trash-Only** | `EXAMINE` + `BODY.PEEK` (never marks read); cleanup restricted to `[Gmail]/Trash` with `uidValidity` + explicit human approval |
| **Human Presence Yield** | **< 5 seconds** | `AbortSignal`-driven `interruptibleWait` pauses background shifts immediately when the owner is active |

---

## Key Architectural Decisions (ADRs)

### 1. Pure JS (`linkedom` + `@mozilla/readability`) vs. Headless Chrome / Playwright
- **Context:** Extracting clean text from job boards, articles, and shared URLs on a 1.9 GiB non-AVX CPU.
- **Decision:** Use pure-JS HTML parsing over a guarded `fetch()` client (with DNS anti-SSRF checks on IPv4/IPv6 and `redirect: 'manual'`) instead of Chromium.
- **Trade-off:** Skips heavy JS-only SPAs without feeds/APIs, but cuts memory from **400+ MB per browser** down to **< 15 MB transient heap** with **0 native binaries**.

### 2. Deterministic Paper Trading Engine Strictly Isolated from the LLM
- **Context:** Testing market-edge rules safely without exposing arithmetic, position sizing, or risk controls to LLM hallucinations.
- **Decision:** Keep the paper engine 100% deterministic JavaScript with **$100 virtual capital**, explicit fees, take-profit / stop-loss (TP/SL), max-hold expiration, and zero live keys — **zero LLM calls** touch accounting or order state.
- **Trade-off:** No free-form LLM order execution, in exchange for provably reproducible PnL and zero financial risk.

### 3. Fail-Closed IMAP Read/Clean Engine with Triple Privacy Shield
- **Context:** Reading and summarizing relevant job/client emails and cleaning promotional clutter from Telegram without ever exposing bank alerts, OTP codes, or passwords to an LLM or mutating read flags.
- **Decision:** Enforce protocol-level `EXAMINE` + `BODY.PEEK` (with truncated Base64/MIME/HTML decoding up to `12 KB` on demand), a pre-body + post-body anti-OTP/banking/password shield, sequential `429` lock on IMAP reads, and a separate cleaner restricted strictly to moving approved sender groups to `[Gmail]/Trash` after live `uidValidity` re-verification.
- **Trade-off:** Sensitive emails are intentionally blocked from remote reading (`403`) rather than risking credential/OTP exposure.

### 4. Strict Privacy Isolation (`AsyncLocalStorage` RAM-Only Private Memory vs. Public Scopes)
- **Context:** A single conversational service (`nix-brain`) handles private Telegram/Discord chats alongside public channels and Twitch chat.
- **Decision:** Propagate request scope through Node.js `AsyncLocalStorage` into isolated in-memory stores with independent TTLs, strict `ownerChatId` whitelisting on Telegram, and `<UNTRUSTED_EXTERNAL_DATA>` wrapping on all external inputs.
- **Trade-off:** Private conversation buffers reset on restart — an intentional privacy-by-design guarantee.

### 5. Zero-`innerHTML` DOM Markdown Parser with Strict `new URL()` Validation
- **Context:** Rendering agent-generated Markdown reports (`job-hunter.md`, `market-edge.md`, `daily-digest.md`) summarizing untrusted external web content inside the live dashboard.
- **Decision:** Build a custom DOM-node Markdown renderer using `document.createElement` and `textContent` exclusively (**zero `innerHTML`**), validating every hyperlink via `new URL()` (`http:` / `https:` only).
- **Trade-off:** Supports a focused Markdown subset while neutralizing XSS and `javascript:` URI injection from compromised feeds.

---

## Live Showcase & Screenshots

Sanitized snapshots from the live observability dashboard (**"La Casa de Nix"**) and its zero-`innerHTML` report reader:

| View | Preview |
| :--- | :--- |
| **Live SVG Diorama ("La Casa de Nix")**<br/>Real-time SSE state sync, autonomous shift status & paper ledger indicator | ![La Casa de Nix Live Diorama](assets/diorama-live.png) |
| **Career Radar (`job-hunter.md`)**<br/>Deduplicated remote opportunities matched against `profile.json` + skill-gap notes | ![Job Hunter Modal Reader](assets/modal-job-hunter.png) |
| **Deterministic Paper Engine (`market-edge.md`)**<br/>Virtual $100 ledger, TP/SL rules, fees & reproducible simulation output | ![Market Edge Modal Reader](assets/modal-market-edge.png) |
| **Executive Summary (`daily-digest.md`)**<br/>Compiled daily digest from RSS/JSON sources with safe DOM rendering | ![Daily Digest Modal Reader](assets/modal-daily-digest.png) |

> See [docs/SCREENSHOT-GUIDE.md](docs/SCREENSHOT-GUIDE.md) for capture specifications and the anti-leak checklist.

---

## Security & Pre-Push Verification

Before publishing any documentation or showcase update, run the zero-dependency static leak auditor included in this repository:

```bash
node scripts/sanitize-check.mjs
```

Expected output:

```text
SANITIZE CHECK PASS (0 findings, N files scanned)
```

---

## Deep-Dive Documentation

- **[Architecture Deep-Dive (docs/ARCHITECTURE.md)](docs/ARCHITECTURE.md):** Detailed breakdown of all subsystems (Policy Gate, Deep-Work & TaskBus, Career Radar, Deterministic Paper Engine, Interactive Brain & Telegram Control Center, Safe IMAP Engine, Idea Inbox, and Companion `freelance-hq`).
- **[Screenshot & Sanitization Guide (docs/SCREENSHOT-GUIDE.md)](docs/SCREENSHOT-GUIDE.md):** Capture checklist and privacy audit rules for visual assets.

---

## Author

**Jose Marmol (`lCku`)** — *Junior Automation Builder & Technical Systems Support*

Focused on pragmatic automation, resilient Node.js services, Telegram bot workflows, Linux/`systemd` operations, and testable AI-assisted systems engineered to run reliably 24/7 on real constrained hardware.
