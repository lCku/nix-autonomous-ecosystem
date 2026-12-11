# Ecosistema de Agente Autónomo Nix — Sistema Multimisión 24/7 en Hardware Legacy de 1.9 GiB

[![Node.js](https://img.shields.io/badge/Node.js-ESM%20%2B%20CJS-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Pure JS](https://img.shields.io/badge/Runtime-Pure%20JS%20(0%20.node)-F7DF1E?logo=javascript&logoColor=black)](#métricas-reales-y-benchmarks-de-ingeniería)
[![Tests Unitarios](https://img.shields.io/badge/node%3Atest-216%2F216%20En%20Verde-2ea44f)](#métricas-reales-y-benchmarks-de-ingeniería)
[![systemd Cgroups](https://img.shields.io/badge/systemd-MemoryHigh%20160M%20%2F%20Max%20220M-0A66C2)](#métricas-reales-y-benchmarks-de-ingeniería)
[![Seguridad](https://img.shields.io/badge/Seguridad-Anti--SSRF%20%2B%20wrapUntrusted-critical)](docs/ARCHITECTURE.md#1-policy-gate--security-model)
[![Frontend](https://img.shields.io/badge/Frontend-Zero--innerHTML%20DOM-blueviolet)](docs/ARCHITECTURE.md#5-interactive-brain--telegram-control-center)

> **[Read in English (README.md)](README.md)** · **[Arquitectura Técnica Detallada (docs/ARCHITECTURE.md)](docs/ARCHITECTURE.md)** · **[Guía de Capturas y Sanitización (docs/SCREENSHOT-GUIDE.md)](docs/SCREENSHOT-GUIDE.md)**

Un ecosistema completo de agente autónomo, centro de control interactivo en Telegram y servicio complementario de operaciones freelance, probado en producción 24/7 sobre una laptop de 2009 **sin instrucciones AVX/SSE4.1** y con **1.9 GiB de RAM total**. Construido en Node.js moderno, cero binarios nativos `.node` en el motor autónomo, fronteras estrictas de seguridad, simulación financiera determinista y observabilidad en vivo vía Server-Sent Events (SSE).

---

## El Reto de Ingeniería

La mayoría de los stacks modernos de agentes asumen RAM abundante en la nube, navegadores headless, bases vectoriales, colas Redis y CPUs con AVX2. Este ecosistema se diseñó bajo las restricciones reales opuestas:

- **Techo de hardware:** Intel Pentium Dual-Core T4300 de 2009 (solo `SSSE3` — **sin SSE4.1, sin AVX/AVX2**), **1.9 GiB de RAM física**, corriendo Linux headless (`systemd` + `zram`).
- **Servicios en producción en paralelo:**
  1. **`nix-harness` (Motor Autónomo Multimisión):** Consulta feeds RSS/JSON y 7 fuentes remotas de empleo, ejecuta un motor determinista de paper trading (`$100` virtuales), rastrea brechas de estudio, corre inteligencia multiplataforma con presupuesto estricto, lee y clasifica correo IMAP en modo estricto `EXAMINE` + `BODY.PEEK` con triple escudo anti-OTP/bancos y compila resúmenes diarios.
  2. **`nix-brain` (Asistente Interactivo y Centro de Control en Telegram):** Bot privado de Telegram (long-polling nativo sin dependencias externas, teclado rápido fijo 3×3, panel inline `/menu`, `setMyCommands`, exportación `.md` vía `sendDocument`), chat aislado en Discord/Twitch, lector y limpiador de correo bajo demanda con aprobación humana y **Buzón de Ideas** con anti-SSRF DNS y evaluación LLM aislada. *(Pipeline opcional de voz Discord con Vosk + Edge Neural TTS ES/EN/KO bajo feature flag `DISCORD_VOICE_ENABLED=false` para priorizar RAM).*
  3. **`freelance-hq` (Servicio Operativo y PWA Móvil):** App sin dependencias externas en Node.js + `node:sqlite` para leads, tasas de cambio, gastos y cobros, con backup automático diario WAL y comandos con confirmación desde Telegram (`/fhq`, `/tasas`, `/leads`, `/gasto`, `/ingreso`).
  4. **Panel de Observabilidad en Vivo ("La Casa de Nix"):** Sincronización atómica vía SSE que alimenta un diorama SVG animado y un lector Markdown sin `innerHTML` en `127.0.0.1:3000`.
- **Requisito operativo:** Operar 24/7 con `> 800 MB` de RAM libre, ceder ante presencia humana (`< 5 s`), aislar por completo la memoria privada de los contextos públicos y cerrar vectores de prompt-injection, SSRF o mutación accidental de correo o finanzas.

---

## Diagrama de Arquitectura

```mermaid
flowchart LR
    subgraph EXT["Fuentes Externas"]
        SRC["Feeds RSS / JSON<br/>7 Fuentes Empleo + IMAP"]
    end

    subgraph GATE["Frontera de Seguridad y Políticas"]
        PG["Policy Gate<br/>Anti-SSRF (IPv4/IPv6 + DNS)<br/>wrapUntrusted + redactSecrets"]
    end

    subgraph HARNESS["nix-harness (Motor Autónomo · systemd cgroup <= 220M)"]
        DW["Trabajo Profundo Secuencial<br/>AbortSignal (< 5s yield)"]
        PE["Motor Determinista Paper<br/>Capital Virtual $100 · 0 LLM"]
        CR["Career Radar + Study Coach<br/>profile.json + Memoria Dedup"]
        EM["Motor IMAP Seguro<br/>EXAMINE + BODY.PEEK<br/>Triple Escudo Anti-OTP/Bancos"]
        DD["Generador Daily Digest<br/>Artefactos Markdown (0600)"]
    end

    subgraph SYNC["Observabilidad en Vivo (127.0.0.1:3000)"]
        WS["WorldSync Atómico<br/>HTTP/SSE + X-Nix-Token"]
        UI["Diorama SVG en Vivo<br/>'La Casa de Nix'<br/>Lector Zero-innerHTML"]
    end

    subgraph BRAIN["nix-brain (Centro de Control Interactivo)"]
        TG["Bot Privado Telegram<br/>Teclado Rápido + /menu<br/>Buzón Ideas + Puentes Correo"]
        CH["Discord / Twitch Aislados<br/>Memoria AsyncLocalStorage"]
    end

    subgraph FHQ["freelance-hq (Servicio Complementario)"]
        DB["Node 0-Deps + node:sqlite<br/>PWA Móvil + Backup Diario WAL"]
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
    TG <-->|Bridge Loopback| DB
    CH -.->|Señal Presencia Humana| DW
```

---

## Métricas Reales y Benchmarks de Ingeniería

Todas las cifras provienen de telemetría real en producción sobre `<laptop-host>` (`/opt/nix-home/`) y ejecuciones verificadas de `node:test`:

| Métrica | Valor Real Verificado | Relevancia de Ingeniería |
| :--- | :--- | :--- |
| **Memoria RSS de `nix-harness`** | **~55 – 110 MB** | Opera holgado bajo límites cgroup de `systemd` (`MemoryHigh=160M`, `MemoryMax=220M`) |
| **RSS de `nix-brain` + `freelance-hq`** | **~51 – 66 MB** + **~80 MB** | Los 3 servicios operan juntos en 1.9 GiB de RAM |
| **RAM Disponible en el Sistema** | **~1.24 – 1.30 GiB libres** | Cero saturación de swap (`~2 MB` usados) en operación 24/7 |
| **Binarios Nativos `.node` (`nix-harness`)** | **0** | 100% Pure JavaScript — elimina fallos `SIGILL` en CPUs sin AVX/SSE4.1 |
| **Tests Unitarios (`node:test`)** | **216 / 216 en verde** | `100` `nix-harness` + `71` `nix-brain` + `36` `freelance-hq` + `9` `m1b-backtester` (sin frameworks pesados) |
| **Seguridad en Paper Trading** | **100% Modo Paper ($100 virtuales)** | Libro contable virtual inmutable; cero dinero real, cero llaves de exchange, cero autoridad del LLM |
| **Frontera de Seguridad de Correo** | **Solo Lectura + Solo Papelera** | `EXAMINE` + `BODY.PEEK` (no marca leído); limpieza restringida a `[Gmail]/Papelera` con `uidValidity` y aprobación humana |
| **Aborto por Presencia Humana** | **< 5 segundos** | `interruptibleWait` con `AbortSignal` pausa turnos de fondo de inmediato cuando el dueño entra |

---

## Decisiones Arquitectónicas Clave (ADRs)

### 1. Pure JS (`linkedom` + `@mozilla/readability`) vs. Headless Chrome / Playwright
- **Contexto:** Extraer texto limpio de portales de empleo, artículos y enlaces compartidos en una CPU sin AVX con 1.9 GiB de RAM.
- **Decisión:** Parseo HTML 100% JavaScript sobre `fetch()` protegido (anti-SSRF DNS IPv4/IPv6 y `redirect: 'manual'`) en lugar de levantar Chromium.
- **Compromiso:** Omite SPAs pesadas sin feed/API, pero reduce la memoria de **400+ MB por navegador** a **< 15 MB de heap transitorio** con **0 binarios nativos**.

### 2. Motor Determinista de Paper Trading Estrictamente Aislado del LLM
- **Contexto:** Evaluar hipótesis de mercado de forma segura sin exponer cálculos, tamaño de posición ni gestión de riesgo a alucinaciones de un LLM.
- **Decisión:** Motor en JavaScript 100% determinista con **capital virtual de $100**, comisiones explícitas, take-profit / stop-loss (TP/SL), expiración por tiempo (`max-hold`) y cero claves reales — **cero llamadas al LLM** tocan contabilidad ni órdenes.
- **Compromiso:** Sin ejecución improvisada por IA a cambio de PnL reproducible y cero riesgo económico real.

### 3. Motor IMAP Fail-Closed con Triple Escudo de Privacidad
- **Contexto:** Leer y resumir correos relevantes de empleo/clientes y limpiar basura promocional desde Telegram sin exponer alertas bancarias, códigos OTP ni contraseñas al LLM ni alterar flags de lectura.
- **Decisión:** Imponer a nivel de protocolo `EXAMINE` + `BODY.PEEK` (con decodificador Base64/MIME/HTML truncado hasta `12 KB` bajo demanda), escudo pre-cuerpo y post-cuerpo anti-OTP/bancos/contraseñas, lock secuencial `429` y limpiador separado que solo mueve remitentes aprobados a `[Gmail]/Papelera` tras re-verificar `uidValidity`.
- **Compromiso:** Los correos sensibles se bloquean intencionalmente (`403`) en lugar de arriesgar filtraciones de credenciales u OTP.

### 4. Aislamiento Estricto de Privacidad (`AsyncLocalStorage` Solo en RAM vs. Contextos Públicos)
- **Contexto:** Un mismo servicio (`nix-brain`) atiende Telegram privado junto con Discord y Twitch.
- **Decisión:** Propagar el alcance por `AsyncLocalStorage` hacia mapas aislados en RAM con TTL independiente, whitelist estricta `ownerChatId` en Telegram y encapsulado `<UNTRUSTED_EXTERNAL_DATA>` para toda entrada externa.
- **Compromiso:** El historial privado se limpia al reiniciar el servicio como garantía deliberada de privacidad por diseño.

### 5. Parser Markdown DOM Zero-`innerHTML` con Validación Estricta `new URL()`
- **Contexto:** Renderizar en el panel web reportes Markdown generados por el agente (`job-hunter.md`, `market-edge.md`, `daily-digest.md`) que resumen contenido externo no confiable.
- **Decisión:** Renderizador Markdown usando exclusivamente `document.createElement` y `textContent` (**cero `innerHTML`**), validando cada enlace con `new URL()` (solo `http:` y `https:`).
- **Compromiso:** Soporta un subconjunto acotado de Markdown neutralizando XSS e inyecciones `javascript:`.

---

## Capturas y Demostración Visual

Vistas reales sanitizadas del panel de observabilidad en vivo (**"La Casa de Nix"**) y su lector modal sin `innerHTML`:

| Vista | Captura |
| :--- | :--- |
| **Diorama SVG en Vivo ("La Casa de Nix")**<br/>Sincronización SSE en tiempo real, estado de turnos autónomos e indicador de libro paper | ![Diorama en vivo La Casa de Nix](assets/diorama-live.png) |
| **Career Radar (`job-hunter.md`)**<br/>Vacantes remotas deduplicadas y filtradas contra `profile.json` + mapa de brechas técnicas | ![Lector modal de job-hunter.md](assets/modal-job-hunter.png) |
| **Motor Determinista Paper (`market-edge.md`)**<br/>Libro virtual de $100, reglas TP/SL, comisiones y simulación reproducible | ![Lector modal de market-edge.md](assets/modal-market-edge.png) |
| **Resumen Ejecutivo (`daily-digest.md`)**<br/>Síntesis diaria de fuentes RSS/JSON con renderizado DOM seguro | ![Lector modal de daily-digest.md](assets/modal-daily-digest.png) |

> Consulta [docs/SCREENSHOT-GUIDE.md](docs/SCREENSHOT-GUIDE.md) para la guía exacta de capturas y la lista de verificación anti-fugas.

---

## Seguridad y Auditoría Pre-Push

Antes de publicar cambios en este repositorio, ejecuta el auditor estático sin dependencias:

```bash
node scripts/sanitize-check.mjs
```

Salida esperada:

```text
SANITIZE CHECK PASS (0 findings, N files scanned)
```

---

## Documentación Adicional

- **[Arquitectura Técnica (docs/ARCHITECTURE.md)](docs/ARCHITECTURE.md):** Desglose detallado en inglés de los subsistemas principales (Policy Gate, Deep-Work & TaskBus, Career Radar, Motor Determinista Paper, Cerebro Interactivo y Telegram, Motor IMAP Seguro, Buzón de Ideas y `freelance-hq`).
- **[Guía de Capturas (docs/SCREENSHOT-GUIDE.md)](docs/SCREENSHOT-GUIDE.md):** Checklist de imágenes y control anti-fugas previo a subir archivos.

---

## Autor

**Jose Marmol (`lCku`)** — *Junior Automation Builder & Technical Systems Support*

Enfocado en automatización práctica, servicios resilientes en Node.js, flujos interactivos en Telegram, operación Linux/`systemd` y sistemas asistidos por IA con pruebas automatizadas corriendo 24/7 en hardware real limitado.
