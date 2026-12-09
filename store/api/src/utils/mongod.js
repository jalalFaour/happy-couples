import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

// Common install locations for the mongod binary. Override with
// HC_MONGOD_BINARY or MONGOMS_SYSTEM_BINARY if yours lives elsewhere.
const CANDIDATES = [
  process.env.HC_MONGOD_BINARY,
  process.env.MONGOMS_SYSTEM_BINARY,
  'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\6.0\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\5.0\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\4.4\\bin\\mongod.exe',
  '/usr/bin/mongod',
  '/usr/local/bin/mongod',
  '/opt/homebrew/bin/mongod'
];

function fromPath() {
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    const out = execFileSync(cmd, ['mongod'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    const first = out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find(Boolean);
    if (first && fs.existsSync(first)) return first;
  } catch {
    /* ignore */
  }
  return null;
}

export function findMongodBinary() {
  for (const p of CANDIDATES) {
    if (p && fs.existsSync(p)) return p;
  }
  return fromPath();
}
