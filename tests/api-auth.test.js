import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';

describe('protected API routes', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  });

  it('rejects unauthenticated access to personal finance APIs', async () => {
    for (const path of ['/api/auth/me', '/api/expenses', '/api/budgets/2026-12', '/api/categories', '/api/reports/summary?month=2026-12']) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 401, path);
      assert.equal((await response.json()).success, false);
    }
  });

  it('rejects invalid registration payloads before database access', async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: 'short' }),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).success, false);
  });
});
