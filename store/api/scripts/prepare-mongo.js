// Pre-downloads the mongodb-memory-server binary so tests don't time out.
import { MongoMemoryServer } from 'mongodb-memory-server';

async function main() {
  console.log('Downloading mongodb-memory-server binary…');
  const server = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  console.log('Binary ready:', server.getUri());
  await server.stop();
  console.log('Done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
