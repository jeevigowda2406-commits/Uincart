import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import test from 'node:test';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('replace_with_')) {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
}

const { isPortInUse } = await import('../server.js');

test('detects an already listening port before startup', async () => {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });

  try {
    assert.equal(await isPortInUse(listener.address().port), true);
  } finally {
    await new Promise((resolve, reject) => {
      listener.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
