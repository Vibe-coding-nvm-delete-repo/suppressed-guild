import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../scripts/serve.mjs';

test('static server serves dashboard assets, shared src modules, and audit.json with path traversal guard', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const urlPath of ['/', '/styles.css', '/app.js', '/src/scoring.mjs', '/src/catalog.mjs', '/data/audit.json']) {
      const res = await fetch(`${base}${urlPath}`);
      assert.equal(res.status, 200, `Expected 200 for ${urlPath}`);
      const body = await res.text();
      assert.ok(body.length > 0, `Expected non-empty body for ${urlPath}`);
    }

    const traversal = await fetch(`${base}/../package.json`);
    assert.ok(traversal.status === 403 || traversal.status === 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
