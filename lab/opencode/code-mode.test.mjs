import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { discoveryCode, httpCode, startEndpoint } from './code-mode.mjs';
import { executeArguments, startMock } from './simulator.mjs';

const execute = { type: 'function', function: { name: 'execute', parameters: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'], additionalProperties: false } } };
const a = { p: 'a', project: '/tmp/project-a', config: '/tmp/config-a' };
const b = { p: 'b', project: '/tmp/project-b', config: '/tmp/config-b' };

test('code mode: discovery uses only observed search parameters and retains each result', () => {
  const seen = [];
  const search = input => { seen.push(input); return [{ fixture: seen.length }]; };
  // Execute just our fixed generated snippet, with a stub, not native Code Mode.
  const result = JSON.parse(new Function('search', discoveryCode('WB-test'))(search));
  assert.deepEqual(seen, [{ namespace: 'opencode' }, { query: 'read' }, { query: 'edit' }]);
  assert.deepEqual(result, { marker: 'WB-test', opencode: [{ fixture: 1 }], read: [{ fixture: 2 }], edit: [{ fixture: 3 }] });
});
test('code mode: exact execute schema required; do not infer direct tool paths', () => {
  const code = discoveryCode('WB-test');
  assert.deepEqual(executeArguments({ tools: [execute] }, code).args, { code });
  assert.throws(() => executeArguments({ tools: [] }, code), /absent/);
  assert.throws(() => executeArguments({ tools: [execute, execute] }, code), /dupliqué/);
  const different = structuredClone(execute); different.function.parameters.required.push('other');
  assert.throws(() => executeArguments({ tools: [different] }, code), /Schéma/);
});
test('HTTP fixture: random marker only in the response; exact loopback GET and no repeat', async t => {
  const endpoint = await startEndpoint();
  t.after(() => endpoint.stop());
  assert.throws(() => httpCode('https://example.invalid/'), /Cible/);
  assert.throws(() => httpCode(endpoint.url + '?extra=1'), /Cible/);
  const code = httpCode(endpoint.url);
  assert.ok(!code.includes(endpoint.marker));
  const response = await fetch(endpoint.url, { signal: AbortSignal.timeout(2000) });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), endpoint.marker);
  assert.deepEqual(endpoint.hits, [{ method: 'GET', exactPath: true, accepted: true }]);
  endpoint.assertHealthy();
  const repeat = await fetch(endpoint.url, { signal: AbortSignal.timeout(2000) });
  assert.equal(repeat.status, 400); assert.equal(await repeat.text(), '');
  assert.throws(() => endpoint.assertHealthy(), /répétée/);
});
function request(mock, payload) {
  return fetch(mock.baseURL + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(2000) });
}
test('code mode mock: emits one execute call, requires correlated result, no rendezvous', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'wb-code-test.'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const m = await startMock(join(dir, 'mock'), a, b);
  t.after(() => m.stop());
  const marker = 'WB-CODE-test';
  const s = m.executeScenario('execute-search', discoveryCode(marker), marker);
  const input = { model: 'wb-model', stream: false, tools: [execute], messages: [{ role: 'system', content: 'WB-PROBE-a-workflow' }, { role: 'user', content: s.prompt }] };
  const first = await request(m, input);
  assert.equal(first.status, 200);
  const call = (await first.json()).choices[0].message.tool_calls[0];
  assert.equal(call.function.name, 'execute');
  assert.deepEqual(JSON.parse(call.function.arguments), { code: discoveryCode(marker) });
  assert.equal(call.id, s.call.id);
  const second = await request(m, { ...input, messages: [...input.messages, { role: 'tool', tool_call_id: call.id, content: marker }] });
  assert.equal(second.status, 200);
  assert.equal((await second.json()).choices[0].message.content, s.reply);
  assert.equal(s.forwarded, true);
  m.assertHealthy();
  assert.match(readFileSync(join(dir, 'mock', 'execute-search-call.json'), 'utf8'), /execute/);
});

test('policy probe: correlated refusal without marker is accepted by mock', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'wb-policy-test.'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const m = await startMock(join(dir, 'mock'), a, b);
  t.after(() => m.stop());
  const endpoint = await startEndpoint();
  t.after(() => endpoint.stop());
  const s = m.executeScenario('execute-fetch', httpCode(endpoint.url), endpoint.marker, true);
  const input = { model: 'wb-model', stream: false, tools: [execute], messages: [{ role: 'system', content: 'WB-PROBE-a-workflow' }, { role: 'user', content: s.prompt }] };
  const first = await request(m, input);
  assert.equal(first.status, 200);
  const call = (await first.json()).choices[0].message.tool_calls[0];
  const second = await request(m, { ...input, messages: [...input.messages, { role: 'tool', tool_call_id: call.id, content: 'Blocked by configuration policy' }] });
  assert.equal(second.status, 200);
  assert.equal(s.forwarded, true);
  assert.equal(s.markerForwarded, false);
  assert.equal(endpoint.hits.length, 0);
  m.assertHealthy();
});
