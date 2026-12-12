#!/usr/bin/env node
/**
 * Zero-dependency pre-push sanitization auditor for nix-autonomous-ecosystem.
 * Recursively scans all text files (skipping .git/ and raster image binaries)
 * and exits with code 1 if any secret, private IP, Tailscale hostname,
 * local path, OS username, or Discord snowflake ID is detected.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SKIP_DIRS = new Set(['.git', 'node_modules']);
const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.avif',
  '.mp3',
  '.wav',
  '.ogg',
  '.mp4',
  '.webm',
  '.pdf',
  '.zip',
]);

// Patterns are assembled dynamically so this script does not contain
// literal sensitive strings and can audit itself cleanly.
const RULES = [
  {
    name: 'OpenAI / Secret API key prefix',
    regex: new RegExp('\\b' + ['sk', '[A-Za-z0-9_-]{12,}'].join('-'), 'g'),
  },
  {
    name: 'GitHub personal/OAuth token',
    regex: new RegExp('\\bgh[pous]_' + '[A-Za-z0-9]{10,}', 'g'),
  },
  {
    name: 'Google API key',
    regex: new RegExp('\\bAI' + 'za[0-9A-Za-z_-]{20,}', 'g'),
  },
  {
    name: 'Slack token',
    regex: new RegExp('\\bxox[baprs]-' + '[A-Za-z0-9-]{10,}', 'g'),
  },
  {
    name: 'Bearer token header',
    regex: new RegExp('\\bBear' + 'er\\s+[A-Za-z0-9._~+/=-]{8,}', 'gi'),
  },
  {
    name: 'Telegram bot token',
    regex: new RegExp('\\b\\d{7,12}' + ':[A-Za-z0-9_-]{20,}\\b', 'g'),
  },
  {
    name: 'Sensitive env variable assignment',
    regex: new RegExp(
      '\\b(?:' +
        [
          'DISCORD_TOKEN',
          'APINEX_API_KEY',
          'OPENAI_API_KEY',
          'GEMINI_API_KEY',
          'ANTHROPIC_API_KEY',
          'TWITCH_OAUTH',
          'BOT_TOKEN',
          'TELEGRAM_BOT_TOKEN',
          'TELEGRAM_OWNER_CHAT_ID',
          'IMAP_PASS',
          'IMAP_USER',
          'MONID_API_KEY',
          'NIX_HARNESS_TOKEN',
          'NIX_BRIDGE_TOKEN',
        ].join('|') +
        ')\\s*=',
      'gi'
    ),
  },
  {
    name: 'Tailscale MagicDNS hostname',
    regex: new RegExp('\\.ts' + '\\.net\\b', 'gi'),
  },
  {
    name: 'Private IPv4 (192.168.x.x)',
    regex: new RegExp('(?<!\\d)192' + '\\.168\\.\\d{1,3}\\.\\d{1,3}(?!\\d)', 'g'),
  },
  {
    name: 'Private IPv4 (10.x.x.x)',
    regex: new RegExp(
      '(?<!\\d)10' +
        '\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)' +
        '\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)' +
        '\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?!\\d)',
      'g'
    ),
  },
  {
    name: 'Private IPv4 (172.16-31.x.x)',
    regex: new RegExp(
      '(?<!\\d)172' + '\\.(?:1[6-9]|2\\d|3[01])\\.\\d{1,3}\\.\\d{1,3}(?!\\d)',
      'g'
    ),
  },
  {
    name: 'CGNAT / Tailscale IPv4 (100.64-127.x.x)',
    regex: new RegExp(
      '(?<!\\d)100' + '\\.(?:6[4-9]|[7-9]\\d|1[01]\\d|12[0-7])\\.\\d{1,3}\\.\\d{1,3}(?!\\d)',
      'g'
    ),
  },
  {
    name: 'Local Windows repo path',
    regex: new RegExp('[A-Za-z]:[\\\\/]+' + 'equipo' + '-streamer', 'gi'),
  },
  {
    name: 'Local Windows user directory',
    regex: new RegExp('[A-Za-z]:[\\\\/]+' + 'Use' + 'rs[\\\\/]+', 'gi'),
  },
  {
    name: 'Local Linux home path',
    regex: new RegExp('/ho' + 'me/' + 'jo' + 'se\\b', 'gi'),
  },
  {
    name: 'Local host/user identifier',
    regex: new RegExp('\\bjo' + 'se-' + '2958\\b', 'gi'),
  },
  {
    name: 'Discord snowflake ID (17-19 digits)',
    regex: /(?<!\d)\d{17,19}(?!\d)/g,
  },
];

function collectFiles(dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (BINARY_EXTENSIONS.has(ext)) continue;
      out.push(fullPath);
    }
  }
  return out;
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const findings = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of RULES) {
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(line)) !== null) {
        findings.push({
          file: path.relative(ROOT_DIR, filePath),
          line: i + 1,
          rule: rule.name,
          sample: match[0].slice(0, 32),
        });
      }
    }
  }
  return findings;
}

const files = collectFiles(ROOT_DIR);
const allFindings = [];

for (const file of files) {
  allFindings.push(...scanFile(file));
}

if (allFindings.length > 0) {
  console.error(`SANITIZE CHECK FAIL (${allFindings.length} findings, ${files.length} files scanned)`);
  for (const f of allFindings) {
    console.error(`  - ${f.file}:${f.line} [${f.rule}] -> "${f.sample}"`);
  }
  process.exit(1);
}

console.log(`SANITIZE CHECK PASS (0 findings, ${files.length} files scanned)`);
process.exit(0);
