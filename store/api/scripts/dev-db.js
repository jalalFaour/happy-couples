// Starts a local single-node MongoDB replica set for development.
// Endpoint: mongodb://127.0.0.1:27017/?replicaSet=rs0
// Usage: npm run db:dev
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { findMongodBinary } from '../src/utils/mongod.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.HC_MONGO_PORT || 27017);
const DB_PATH = process.env.HC_MONGO_DBPATH || path.resolve(__dirname, '../../../.mongodb-data');
const REPL_SET = 'rs0';
const HOST = '127.0.0.1';
const BASE_URI = `mongodb://${HOST}:${PORT}`;
const RS_URI = `${BASE_URI}/?replicaSet=${REPL_SET}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ping(uri, { directConnection = false } = {}) {
  try {
    const c = new MongoClient(uri, { directConnection, serverSelectionTimeoutMS: 600 });
    await c.connect();
    await c.db('admin').command({ ping: 1 });
    await c.close();
    return true;
  } catch {
    return false;
  }
}

async function initiate() {
  for (let i = 0; i < 60; i++) {
    if (await ping(BASE_URI, { directConnection: true })) break;
    await sleep(500);
  }

  const c = new MongoClient(BASE_URI, { directConnection: true });
  await c.connect();
  try {
    await c.db('admin').command({
      replSetInitiate: { _id: REPL_SET, members: [{ _id: 0, host: `${HOST}:${PORT}` }] }
    });
  } catch (e) {
    const msg = e.message || '';
    if (!/already initialized|already has a primary|already a member/i.test(msg)) throw e;
  }
  await c.close();

  for (let i = 0; i < 60; i++) {
    if (await ping(RS_URI)) return true;
    await sleep(500);
  }
  return false;
}

async function main() {
  const mongod = findMongodBinary();
  if (!mongod) {
    console.error('mongod not found. Install MongoDB or set HC_MONGOD_BINARY / MONGOMS_SYSTEM_BINARY.');
    process.exit(1);
  }

  if (await ping(RS_URI)) {
    console.log(`✓ MongoDB replica set already running: ${RS_URI}`);
    return;
  }

  if (await ping(BASE_URI, { directConnection: true })) {
    console.error(`Port ${PORT} is already in use by MongoDB that is NOT a replica set.`);
    console.error('Stop it first, then rerun `npm run db:dev`.');
    console.error('  Example:  taskkill /F /IM mongod.exe');
    process.exit(1);
  }

  fs.mkdirSync(DB_PATH, { recursive: true });
  console.log(`Starting mongod --replSet ${REPL_SET} (dbpath: ${DB_PATH})…`);
  console.log('Keep this terminal open. In another terminal run:  npm run start:api');

  const proc = spawn(
    mongod,
    ['--replSet', REPL_SET, '--port', String(PORT), '--dbpath', DB_PATH, '--bind_ip', HOST, '--oplogSize', '128'],
    { stdio: 'inherit' }
  );

  proc.on('exit', (code) => process.exit(code ?? 0));

  const ok = await initiate();
  if (ok) console.log(`✓ Replica set "${REPL_SET}" is PRIMARY at ${RS_URI}`);
  else console.error('⚠ Could not confirm the replica set primary — check the mongod log above.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
