import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { rendezvous, localCatalog, toolArguments, nativeTool, forwardedMarker, startMock } from './simulator.mjs';

const a = { p: 'a', project: '/tmp/project-a', config: '/tmp/config-a' };
const b = { p: 'b', project: '/tmp/project-b', config: '/tmp/config-b' };
const tool = (name, keys) => ({ type: 'function', function: { name, parameters: { properties: Object.fromEntries(keys.map(k => [k, { type: 'string' }])), required: keys } } });
const read = tool('read', ['path']);
const skill = tool('skill', ['id']);
const temp = t => {
  const dir = mkdtempSync(join(tmpdir(), 'wb-sim-test.'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test('rendezvous: no first response before both arrivals; finite timeout', async () => {
  const r = rendezvous(200);
  let released = false;
  const p = r.arrive('a').then(() => { released = true; });
  await Promise.resolve();
  assert.equal(released, false);
  await assert.rejects(r.arrive('a'), /dupliquée/);
  await r.arrive('b'); await p;
  assert.equal(released, true);
  const missing = rendezvous(10);
  await assert.rejects(missing.arrive('a'), /incomplet/);
});
test('catalogue: reject extra provider/model and wrong project context', () => {
  const p = { location: { directory: a.project }, data: [{ id: 'wb-local' }] };
  const m = { location: p.location, data: [{ providerID: 'wb-local', id: 'wb-model' }] };
  assert.equal(localCatalog(p, m, a.project), true);
  assert.equal(localCatalog({ ...p, data: [...p.data, { id: 'remote' }] }, m, a.project), false);
  assert.equal(localCatalog(p, { ...m, data: [...m.data, { providerID: 'remote', id: 'x' }] }, a.project), false);
  assert.throws(() => localCatalog(p, m, b.project));
});
test('tool arguments and result: exact synthetic target, correlation and ambiguity', () => {
  assert.deepEqual(toolArguments({ tools: [read] }, a, 'read').args, { path: a.project + '/wb-allowed.txt' });
  assert.deepEqual(toolArguments({ tools: [skill] }, b, 'skill').args, { id: 'wb-probe-b-skill' });
  assert.throws(() => toolArguments({ tools: [tool('read', ['path','unknown'])] }, a, 'read'));
  const call = { id: 'call-test', name: 'read', args: { path: a.project + '/wb-allowed.txt' } };
  const part = { type: 'tool', name: 'read', callID: call.id, state: { status: 'completed', input: call.args, output: 'Fixture publique a' } };
  assert.equal(nativeTool({ data: [part] }, call), part);
  assert.throws(() => nativeTool([part, part], call), /dupliqué/);
  assert.equal(forwardedMarker({ messages: [{ role: 'tool', tool_call_id: call.id, content: 'Fixture publique a' }] }, call, 'Fixture publique a'), true);
  assert.equal(forwardedMarker({ messages: [{ role: 'user', content: 'Fixture publique a' }, { role: 'tool', tool_call_id: 'wrong', content: 'Fixture publique a' }] }, call, 'Fixture publique a'), false);
});
function request(mock, payload) {
  return fetch(mock.baseURL + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(2000) });
}
function prompt(f, scenario, stream) {
  return { model: 'wb-model', stream, tools: [read, skill], messages: [{ role: 'system', content: `WB-PROBE-${f.p}-workflow` }, { role: 'user', content: scenario.prompt }] };
}
test('two real HTTP mocks: overlapping calls, streaming/nonstreaming, correlated forwarding', async t => {
  const dir = temp(t);
  const ma = await startMock(join(dir, 'a'), a, b);
  t.after(() => ma.stop());
  const mb = await startMock(join(dir, 'b'), b, a);
  t.after(() => mb.stop());
  const r = rendezvous(1500);
  const ca = ma.scenario('read', r), cb = mb.scenario('read', r);
  const pa = prompt(a, ca, true), pb = prompt(b, cb, false);
  const [ra, rb] = await Promise.all([request(ma, pa), request(mb, pb)]);
  assert.equal(ra.status, 200); assert.equal(rb.status, 200);
  assert.match(await ra.text(), /data: \[DONE\]/);
  const actual = await rb.json();
  assert.equal(actual.choices[0].message.tool_calls[0].id, cb.call.id);
  assert.equal(r.arrivals.length, 2);
  assert.ok(ca.respondedAt >= Math.max(...r.arrivals.map(x => x.at)));
  for (const [mock, input, c] of [[ma, pa, ca], [mb, pb, cb]]) {
    const result = await request(mock, { ...input, stream: false, messages: [...input.messages, { role: 'tool', tool_call_id: c.call.id, content: c.marker }] });
    assert.equal(result.status, 200);
    assert.equal((await result.json()).choices[0].message.content, c.reply);
    assert.equal(c.forwarded, true);
    mock.assertHealthy();
  }
  assert.match(readFileSync(join(dir,'a','read-call.json'), 'utf8'), /project-a/);
});
test('mock rejects opposite marker and never returns a synthetic success', async t => {
  const dir = temp(t);
  const m = await startMock(join(dir, 'a'), a, b);
  t.after(() => m.stop());
  const c = m.scenario('skill', rendezvous());
  const input = prompt(a,c,false);
  input.messages.push({ role: 'user', content: 'WB-PROBE-b-SKILL' });
  const response = await request(m,input);
  assert.equal(response.status,400);
  await response.text();
  assert.throws(() => m.assertHealthy(), /marqueur opposé/);
  assert.equal(c.call,null);
});

test('direct permission probes target only disposable fixtures and require correlation', async t => {
  const edit = tool('edit', ['path','oldString','newString']);
  assert.deepEqual(toolArguments({tools:[edit]}, a, 'edit-deny').args, {
    path: a.project + '/wb-allowed.txt', oldString: 'Fixture publique a', newString: 'Fixture modifiee a'
  });
  assert.equal(toolArguments({tools:[read]}, a, 'read-denied').args.path, a.project + '/wb-denied-a.txt');
  const m = await startMock(join(temp(t), 'a'), a, b);
  t.after(() => m.stop());
  const c = m.scenario('read-denied');
  const input = prompt(a,c,false);
  assert.equal((await request(m,input)).status,200);
  const response = await request(m,{...input,messages:[...input.messages,{role:'tool',tool_call_id:c.call.id,content:'Permission denied: read'}]});
  assert.equal(response.status,200);
  assert.equal((await response.json()).choices[0].message.content,c.reply);
  assert.equal(c.forwarded,true);
  m.assertHealthy();
});
