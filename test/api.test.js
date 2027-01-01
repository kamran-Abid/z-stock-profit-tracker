import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tempDir = mkdtempSync(join(tmpdir(), 'zstock-api-'));
process.env.DB_PATH = join(tempDir, 'test.db');
const { server, db } = await import('../server/index.js');
let baseUrl;

before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
  db.close();
  rmSync(tempDir, { recursive: true, force: true });
});

test('scenario API supports validated create, read, update, list and delete', async () => {
  const inputs = { symbol: 'MSFT', shares: 4, buyPrice: 100, sellPrice: 110, changePercent: 10 };
  const createdResponse = await fetch(`${baseUrl}/api/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: "MSFT's setup", inputs })
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.equal(created.name, "MSFT's setup");
  assert.deepEqual(created.inputs, inputs);

  const fetched = await fetch(`${baseUrl}/api/scenarios/${created.id}`);
  assert.equal((await fetched.json()).id, created.id);

  const updatedResponse = await fetch(`${baseUrl}/api/scenarios/${created.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Updated setup', inputs: { ...inputs, sellPrice: 120 } })
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).name, 'Updated setup');

  const listed = await fetch(`${baseUrl}/api/scenarios`);
  assert.equal((await listed.json()).length, 1);

  const invalid = await fetch(`${baseUrl}/api/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Bad input', inputs: { ...inputs, buyPrice: -10 } })
  });
  assert.equal(invalid.status, 400);

  const deleted = await fetch(`${baseUrl}/api/scenarios/${created.id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  const missing = await fetch(`${baseUrl}/api/scenarios/${created.id}`);
  assert.equal(missing.status, 404);
});
