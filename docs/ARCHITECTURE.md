# Nix Autonomous Agent Ecosystem — Architecture Deep-Dive

This document details the core subsystems running across `<laptop-host>` (`/opt/nix-home/`) and the local observability dashboard (`127.0.0.1:3000`). All design choices prioritize predictable memory footprints (`<= 220 MB` cgroup ceiling on 1.9 GiB RAM), zero native `.node` binaries in the autonomous harness, strict security boundaries, and verifiable behavior via **216/216 `node:test` passing** (`100` `nix-harness` + `71` `nix-brain` + `36` `freelance-hq` + `9` `m1b-backtester`).

---

## 1. Policy Gate & Security Model

Autonomous agents routinely ingest hostile or untrusted third-party inputs (RSS feeds, HTML pages, chat messages). Every external boundary passes through a centralized **Policy Gate** before reaching business logic or LLM prompts.

### Anti-SSRF (IPv4 / IPv6 + Redirect Validation)
- **Hostname & DNS resolution check:** Before issuing outbound HTTP requests, every target URL is parsed via `new URL()`, restricted to `http:` or `https:`, and resolved via DNS.
- **Private & reserved range blocking:** Requests resolving to loopback (`127.0.0.0/8`, `::1`), RFC1918 private networks, link-local (`169.254.0.0/16`, `fe80::/10`), CGNAT ranges, unique-local IPv6 (`fc00::/7`), or IPv4-mapped IPv6 addresses (`::ffff:...`) are rejected before socket connection.
- **Manual redirect hopping:** HTTP redirects (`301`, `302`, `303`, `307`, `308`) are never followed blindly by `fetch()`. Each hop is re-validated against the same anti-SSRF policy with a strict maximum hop count, preventing DNS rebinding and open-redirect pivots into internal services.

### Constant-Time Auth & Atomic `0600` Persistence
- **Token comparison:** Internal webhook and bridge endpoints validate shared credentials using `crypto.timingSafeEqual` on equal-length buffers to eliminate timing side-channels.
- **Atomic file writes (`0600`):** State snapshots, memory indices, and Markdown artifacts are written to a sibling temporary file with mode `0600` and committed via `fs.rename()`. Readers (including the SSE broadcaster) never observe half-written JSON or truncated reports.

### Prompt Injection & Secret Hygiene
- **`wrapUntrusted(content, source)`:** All third-party web text, RSS descriptions, and chat excerpts are enclosed in explicit untrusted-data delimiters with system instructions treating enclosed text strictly as data, never executable directives.
- **`redactSecrets(text)`:** Outbound logs, digests, and diagnostic traces pass through a scrubber that masks bearer headers, API keys, and credential-like patterns before writing to disk or SSE streams.
- **`explicitApproval`:** Any side-effecting action outside the read-only/paper sandbox requires explicit human approval rather than autonomous execution.

---

## 2. Deep-Work Routine & TaskBus

Rather than running an unbounded `while (true)` polling loop that starves a 2009 dual-core CPU, `nix-harness` operates on structured **Deep-Work shifts**.

### Shift Scheduling & Human Yield
- **Duty cycle:** Executes focused shifts of **~30 minutes** totaling **~3.5 active hours per day**, leaving the host largely idle outside scheduled windows.
- **`interruptibleWait(ms, signal)`:** Every inter-step sleep and network wait listens to a shared `AbortSignal`. When `nix-brain` signals human presence (owner joins voice, sends a direct command, or triggers an interactive session), the active deep-work shift aborts cleanly in **< 5 seconds** without corrupting partial state.

### Sequential In-Process `TaskBus` (`MAX_HOP=1`)
- **Single-lane execution:** Tasks are dequeued and executed strictly sequentially in-process. Combined with pure-JS parsing (`linkedom` + Readability), this caps peak memory at **~58–114 MB RSS**, well inside the `systemd` cgroup limits (`MemoryHigh=160M`, `MemoryMax=220M`).
- **Loop prevention (`MAX_HOP=1`):** Each emitted task carries a hop counter. A root scheduled mission runs at `hop = 0` and may emit at most one follow-up step (`hop = 1`). Any emission attempting `hop > 1` is dropped and logged, making runaway self-triggering agent loops structurally impossible.

---

## 3. Career Radar & Skill-Gap Tracker

The Career Radar mission transforms raw remote-job feeds into a curated, deduplicated action report (`job-hunter.md`) tailored to the owner's engineering profile.

### Pipeline Flow
1. **Multi-Source Ingestion:** Pulls from **16 RSS and JSON sources** through the Anti-SSRF Policy Gate.
2. **Profile Matching (`profile.json`):** Scores candidate listings against structured stack criteria (Node.js, ESM, backend APIs, automation, timezone/remote eligibility, and negative filters).
3. **Sequential `web_read` Enrichment:** Top candidates are fetched sequentially (never in parallel bursts that spike RAM) and distilled into clean text via `linkedom` + `@mozilla/readability`.
4. **Persistent Deduplication:** Seen job URLs/fingerprints are recorded in persistent memory so repeated feed entries are skipped on subsequent shifts, conserving both bandwidth and LLM tokens.
5. **Skill-Gap Map:** Extracts recurring market requirements absent from `profile.json` and aggregates them into a prioritized skill-gap section inside `job-hunter.md`.

---

## 4. Deterministic Paper Engine

The Paper Engine tests market-edge hypotheses in `market-edge.md` with strict separation between **signal observation** and **financial accounting**.

### Hard Invariants
- **Immutable Virtual Capital:** Starts from a fixed **$100 virtual bankroll**. No real exchange API keys, wallets, or signing material exist anywhere in the runtime.
- **Zero LLM Calls in Execution:** Position opening, sizing, fee deduction, mark-to-market updates, and exit triggers are 100% deterministic pure JavaScript.
- **Risk Controls:**
  - Explicit maker/taker **fee deduction** on every simulated fill.
  - Hard **Take-Profit (TP)** and **Stop-Loss (SL)** thresholds evaluated deterministically per tick/snapshot.
  - **Max-hold timeout** to prevent capital lockup in stale positions.
  - **Clean bankruptcy state:** If virtual equity drops below the minimum tradable threshold, the engine halts new entries cleanly and logs a terminal summary instead of producing negative balances or `NaN` states.

---

## 5. Interactive Brain & Telegram Control Center

Running alongside `nix-harness` as an independent `systemd` service, `nix-brain` provides low-latency conversational interaction across Telegram, Discord, and Twitch while respecting hardware and privacy boundaries.

### Optional Voice Pipeline (Discord — Feature-Flagged)
- **RAM-first feature flag:** The Discord voice pipeline is gated behind `DISCORD_VOICE_ENABLED=false` by default to preserve RAM headroom on the 1.9 GiB host when voice is not actively needed.
1. **RMS Energy Gate:** Computes PCM16 Root-Mean-Square (`computePcm16Rms`) on incoming voice clips and discards low-energy background noise or clips shorter than the minimum duration before invoking any recognizer.
2. **Post-TTS Anti-Echo Cooldown:** When Nix begins speaking, active receive streams are aborted immediately; after `AudioPlayerStatus.Idle`, a cooldown window (`1500 ms`) ignores residual speaker bleed/echo.
3. **Offline Vosk Wake-Word Gate:** Clips are trimmed and checked locally with Vosk before touching any remote multimodal API. If no wake phrase (ES/EN/KO phonetic variants) or active speaker conversation window matches, the clip is dropped locally with zero API cost.
4. **Multimodal Audio + Trilingual Edge Neural TTS:** Accepted audio clips are sent to the multimodal LLM with bounded in-call RAM history (`VoiceCallHistory`) and structured language/mood tags (`[MOOD] [ES|EN|KO]`), then synthesized via **Edge Neural TTS** with bounded SSML prosody adjustments and automatic retry on transient `HTTP 429` responses.

### Scoped RAM-Only Memory (`AsyncLocalStorage`)
- Every incoming Discord private message, Discord public channel message, and Twitch chat message executes inside an `AsyncLocalStorage` context carrying its scope (`private`, `public_discord`, or `twitch`).
- `createConversationMemory()` maintains completely separate in-RAM `Map` buckets per scope with independent turn caps, character limits, TTL expiration, and FIFO/LRU eviction.
- **Privacy invariant:** `private` turns are **never written to disk**, **never cross-referenced** by public channels or Twitch, and can be wiped on demand with `!reset`.

### Atomic WorldSync & Zero-`innerHTML` Reader
- Both `nix-harness` and `nix-brain` publish sanitized status updates into an atomic WorldSync snapshot broadcast over SSE to `127.0.0.1:3000`.
- The live frontend ("La Casa de Nix") renders the SVG diorama and Markdown modal reports using pure DOM APIs (`createElement`, `textContent`) with strict `new URL()` (`http:`/`https:`) link validation — **zero `innerHTML`** anywhere in the viewer.

---

## 6. Private Telegram Control Center & Idea Inbox

`nix-brain` exposes a zero-dependency native long-polling Telegram bot locked strictly to a single whitelisted `ownerChatId` (fail-closed if unset).

- **Ergonomic Mobile UX:** Combines a persistent 3×3 quick-action reply keyboard, an inline `/menu` command panel, native `setMyCommands` registration, and direct `.md` report exports via `sendDocument`.
- **Loopback Bridges:** Talks to `nix-harness` (`X-Nix-Token`) and `freelance-hq` exclusively over loopback, enforcing explicit human confirmation before any state-changing operation.
- **URL-Capturing Idea Inbox:** When the owner shares an external URL or note, the inbox validates the target through DNS anti-SSRF (`http:`/`https:`, manual redirect checks), extracts clean text in pure JS, wraps it in `<UNTRUSTED_EXTERNAL_DATA>`, and runs an isolated LLM evaluation without polluting private chat history.

---

## 7. Fail-Closed IMAP Read & Trash-Only Clean Engine

Email triage and on-demand inspection run inside `nix-harness` with strict protocol-level safety invariants so sensitive messages are never leaked or mutated accidentally.

- **Protocol Read-Only Inspection:** Uses `EXAMINE` + `BODY.PEEK` exclusively so unread flags are never altered, with bounded Base64/MIME/HTML decoding (truncated at `12 KB`) and a sequential `429` lock preventing overlapping IMAP sessions.
- **Triple Anti-OTP / Banking Shield:** Evaluates sender/subject metadata before fetching bodies and re-scans decoded text post-body; banking alerts, OTP/verification codes, and password resets are blocked fail-closed (`403`) before reaching any LLM or Telegram summary.
- **Trash-Only Cleanup with Human Approval:** Promotional cleanup is isolated in a separate flow that re-verifies live `uidValidity` and only moves explicitly approved sender groups to `[Gmail]/Trash` (never permanent `EXPUNGE`).

---

## 8. Companion `freelance-hq` Service (`node:sqlite` + Mobile PWA)

Running as a third lightweight `systemd` service (`~80 MB` RSS), `freelance-hq` handles day-to-day freelance operations without external npm dependencies.

- **Zero-Dependency Storage & Backups:** Built on Node.js built-in `node:sqlite` with WAL mode enabled and automated daily WAL-safe snapshots.
- **Mobile PWA + Telegram Operational Bridge:** Provides a lightweight mobile-first web interface for leads, exchange rates, expenses, and invoicing, mirrored by confirmation-gated Telegram commands (`/fhq`, `/tasas`, `/leads`, `/gasto`, `/ingreso`).
