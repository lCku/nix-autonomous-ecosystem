# Guía de Capturas y Control Anti-Fugas — `portfolio-nix-showcase`

Esta guía detalla las capturas exactas referenciadas desde `README.md` y `README.es.md`, cómo tomarlas limpiamente desde **La Casa de Nix** (`http://127.0.0.1:3000`) y la lista de verificación de seguridad antes de subir cualquier imagen a un repositorio público.

---

## 1. Checklist de Capturas Exactas (`assets/`)

Guarda cada captura dentro de la carpeta `assets/` respetando **exactamente** estos nombres de archivo (coinciden con los enlaces `![...](assets/...)` de `README.md` y `README.es.md`):

- [ ] **`assets/diorama-live.png`** — Vista principal del diorama SVG en vivo (**"La Casa de Nix"**) en `http://127.0.0.1:3000`.
  - **Qué debe mostrar:** Estado SSE conectado, escenario SVG completo de la casa, indicadores de turno autónomo (`nix-harness`) y botones de acceso a los reportes.
  - **Resolución sugerida:** `1440×900` o `1280×720` (recortando la barra de marcadores y pestañas del navegador).
- [ ] **`assets/modal-job-hunter.png`** — Modal lector de **`job-hunter.md`** (Career Radar & Skill-Gap Tracker).
  - **Qué debe mostrar:** Encabezado del reporte, vacantes remotas deduplicadas con coincidencia contra `profile.json`, enlaces seguros y sección de brechas de habilidades.
- [ ] **`assets/modal-market-edge.png`** — Modal lector de **`market-edge.md`** (Deterministic Paper Engine).
  - **Qué debe mostrar:** Capital virtual inmutable de `$20`, estado de posiciones simuladas (modo 100% paper), reglas de comisiones/TP/SL y métricas del simulador.
- [ ] **`assets/modal-daily-digest.png`** — Modal lector de **`daily-digest.md`** (Resumen Ejecutivo Diario).
  - **Qué debe mostrar:** Síntesis diaria generada a partir de las 16 fuentes RSS/JSON, renderizada por el parser Markdown DOM sin `innerHTML`.
- [ ] *(Opcional)* **`assets/systemd-metrics.png`** — Captura recortada de terminal mostrando el consumo RSS real (`~58–114 MB` bajo `MemoryHigh=160M / MemoryMax=220M`) y la ejecución en verde de `node --test` (`36+` tests), asegurando que el prompt muestre únicamente un placeholder genérico o quede recortado.

---

## 2. Recomendaciones de Encuadre

1. **Modo ventana limpia:** Abre `http://127.0.0.1:3000` en una ventana sin barra de marcadores ni extensiones visibles (o recorta solo el viewport de la aplicación).
2. **Formato y peso:** Exporta en `.png` nítido (ideal `< 800 KB` por imagen) para que GitHub cargue rápido en dispositivos móviles y escritorio.
3. **Consistencia visual:** Usa el mismo tamaño de ventana para las 4 capturas principales de modo que la tabla comparativa en `README.md` y `README.es.md` se vea uniforme.

---

## 3. Lista de Verificación Anti-Fugas (Obligatoria Antes de Subir Imágenes)

El script `scripts/sanitize-check.mjs` audita archivos de texto, pero **no lee píxeles dentro de imágenes PNG**. Antes de hacer `git add assets/*.png`, revisa manualmente cada captura:

- [ ] **Barra de direcciones:** Muestra `127.0.0.1:3000` o está recortada. **Nunca** debe verse un dominio MagicDNS de Tailscale ni una dirección IPv4 privada (RFC1918 o CGNAT).
- [ ] **Pestañas del navegador y escritorio:** Sin pestañas abiertas de correo, Discord privado, paneles de API, consolas cloud o gestores de contraseñas.
- [ ] **Credenciales y tokens:** Cero llaves API, encabezados de autorización, cookies de sesión o archivos de entorno visibles.
- [ ] **Identificadores privados:** Sin IDs numéricos largos de Discord (17–19 dígitos), sin nombres de canales privados ni mensajes personales de usuarios reales.
- [ ] **Rutas locales y usuarios del sistema:** Sin rutas absolutas del disco local ni nombres de usuario del sistema operativo en títulos de ventana, tooltips o capturas de terminal.
- [ ] **Auditoría automática de texto:** Tras agregar las imágenes y cualquier cambio de texto, ejecuta siempre:

```bash
node scripts/sanitize-check.mjs
```

Solo sube los archivos cuando el resultado sea `SANITIZE CHECK PASS (0 findings, N files scanned)`.
