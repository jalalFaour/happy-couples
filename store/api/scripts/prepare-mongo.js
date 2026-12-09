// Ensures a MongoDB binary is available for the test suite.
// If a local mongod exists (recommended) nothing is downloaded; otherwise the
// mongodb-memory-server binary is downloaded once and cached.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { findMongodBinary } from '../src/utils/mongod.js';

async function main() {
  const system = findMongodBinary();
  if (system) {
    console.log('Using system mongod — no download needed:', system);
    return;
  }
  console.log('No system mongod found. Downloading mongodb-memory-server binary…');
  const server = await MongoMemoryServer.create();
  console.log('Binary ready:', server.getUri());
  await server.stop();
  console.log('Done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
