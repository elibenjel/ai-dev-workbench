import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { engineArgs, identity, request, reservePorts, startServer } from './runtime.mjs';
import { inventory, verifyTrees } from './fixtures.mjs';
import { agentInventory, skillInventory } from './coexistence.mjs';

const a = { p: 'a', project: '/tmp/synthetic/project-a', config: '/tmp/synthetic/external-a' };
const b = { p: 'b', project: '/tmp/synthetic/project-b', config: '/tmp/synthetic/external-b' };
const ids = ['build', 'general', 'explore', 'compaction', 'title', 'summary', 'plan'];
const agents = () => ({ location: { directory: a.project }, data: [
  ...ids.map(id => ({ id })),
  ...['workflow', 'reviewer'].map(role => ({ id: 'wb-probe-a-' + role, prompt: 'WB-PROBE-a-' + role }))
] });
const skills = () => ({ location: { directory: a.project }, data: [
  { id: 'opencode' }, { id: 'report' },
  { id: 'wb-probe-a-skill', path: a.config + '/skills/wb-probe-a-skill/SKILL.md', content: 'WB-PROBE-a-SKILL' }
] });
function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'wb-lab-test.'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test('agent registry: wait only for a subset, never accept a foreign or duplicate agent', () => {
  const raw = agents();
  assert.equal(agentInventory(raw, a, b), true);
  assert.equal(agentInventory({ ...raw, data: [] }, a, b), false);
  assert.throws(() => agentInventory({ ...raw, data: [...raw.data, raw.data[0]] }, a, b));
  assert.throws(() => agentInventory({ ...raw, data: [{ id: 'wb-probe-b-workflow' }] }, a, b));
  raw.data.at(-1).prompt = 'WB-PROBE-b-reviewer';
  assert.throws(() => agentInventory(raw, a, b), /marqueur opposé/);
});
test('skill registry: verify exact path, marker, inventory and location', () => {
  const raw = skills();
  assert.equal(skillInventory(raw, a, b), true);
  assert.equal(skillInventory({ ...raw, data: raw.data.slice(0, 2) }, a, b), false);
  assert.throws(() => skillInventory({ ...raw, location: { directory: b.project } }, a, b));
  raw.data.at(-1).path += '.copy';
  assert.throws(() => skillInventory(raw, a, b), /Source skill/);
});
test('server identity: exact version, URL, PID and temporary directory', () => {
  const url = 'http://127.0.0.1:12345';
  const tmp = '/tmp/fixture';
  const info = { version: '2.0.15', pid: 123, urls: [url], paths: { tmp: tmp + '/opencode' } };
  assert.equal(identity(info, url, tmp, '2.0.15'), info);
  assert.throws(() => identity(info, url, tmp + '-other', '2.0.15'));
  assert.throws(() => identity({ ...info, pid: 0 }, url, tmp, '2.0.15'));
  assert.throws(() => identity({ ...info, version: '2.0.16' }, url, tmp, '2.0.15'));
});
test('inventory detects content changes, new empty directories, and rejects links', t => {
  const dir = temporary(t);
  const f = join(dir, 'fixture');
  writeFileSync(f, 'before');
  const before = inventory(dir);
  verifyTrees([[dir, before]]);
  writeFileSync(f, 'after');
  assert.throws(() => verifyTrees([[dir, before]]));
  writeFileSync(f, 'before');
  mkdirSync(join(dir, 'new'));
  assert.throws(() => verifyTrees([[dir, before]]));
  symlinkSync(f, join(dir, 'link'));
  assert.throws(() => inventory(dir));
});
test('API client saves failures before parsing, forbids redirects and remote destinations', async t => {
  const dir = temporary(t);
  const server = createServer((req, res) => {
    assert.equal(req.headers.authorization, 'Basic fake');
    if (req.url === '/api/redirect') { res.writeHead(302, { Location: '/api/ok' }); res.end(); return; }
    if (req.url === '/api/missing') { res.writeHead(404); res.end('{"error":"missing"}'); return; }
    res.end('{"data":[]}');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = 'http://127.0.0.1:' + server.address().port;
  assert.deepEqual((await request(url, 'Basic fake', dir, 'ok', '/api/ok')).body, { data: [] });
  assert.equal((await request(url, 'Basic fake', dir, 'missing', '/api/missing', undefined, [404])).status, 404);
  await assert.rejects(request(url, 'Basic fake', dir, 'failure', '/api/missing'), /HTTP 404/);
  assert.match(readFileSync(join(dir, 'failure.body'), 'utf8'), /missing/);
  await assert.rejects(request(url, 'Basic fake', dir, 'redirect', '/api/redirect'));
  await assert.rejects(request('http://example.invalid:80', 'Basic fake', dir, 'remote', '/api/ok'));
});
test('private runtime: two fake servers have distinct identities and can be stopped', async t => {
  const dir = temporary(t);
  const fake = join(dir, 'fake-opencode');
  // Fake transport only; does not implement or assert OpenCode semantics.
  writeFileSync(fake, `#!${process.execPath}\nconst http = require('node:http');\nconst port = Number(process.argv[process.argv.indexOf('--port')+1]);\nhttp.createServer((req,res)=>{\nif(req.headers.authorization !== 'Basic '+Buffer.from('opencode:'+process.env.OPENCODE_PASSWORD).toString('base64')){res.writeHead(401);res.end();return;}\nres.end(JSON.stringify({version:'2.0.15',pid:process.pid,urls:['http://127.0.0.1:'+port],paths:{tmp:process.env.TMPDIR+'/opencode'}}));\n}).listen(port,'127.0.0.1');\n`, { mode: 0o700 });
  const ports = await reservePorts(2);
  assert.notEqual(ports[0], ports[1]);
  const first = await startServer({ expectedVersion: '2.0.15', oc: fake, project: dir, config: dir, root: join(dir, 'a'), port: ports[0] });
  t.after(() => first.stop());
  const second = await startServer({ expectedVersion: '2.0.15', oc: fake, project: dir, config: dir, root: join(dir, 'b'), port: ports[1] });
  t.after(() => second.stop());
  assert.notEqual(first.info.pid, second.info.pid);
  assert.notEqual(first.info.paths.tmp, second.info.paths.tmp);
  assert.equal((await first.call('repeat', '/api/info')).body.pid, first.info.pid);
  await first.stop(); await second.stop();
  assert.throws(() => first.alive()); assert.throws(() => second.alive());
});

test('engine selection: explicit version, no implicit acceptance', () => {
  assert.deepEqual(engineArgs(['/bin/opencode', '2.5.1']), { oc: '/bin/opencode', expectedVersion: '2.5.1' });
  for (const args of [['/bin/opencode'], ['opencode', '2.5.1'], ['/bin/opencode', 'latest']]) assert.throws(() => engineArgs(args));
  const url = 'http://127.0.0.1:12345', tmp = '/tmp/fixture';
  const info = { version: '2.5.1', pid: 123, urls: [url], paths: { tmp: tmp + '/opencode' } };
  assert.equal(identity(info, url, tmp, '2.5.1'), info);
  assert.throws(() => identity(info, url, tmp, '2.0.15'));
  assert.throws(() => identity(info, url, tmp));
});

test('2.5.1 skill inventory: exact additional native browser and provenance', () => {
  const raw = skills();
  for (const item of raw.data.slice(0, 2)) item.path = `skill://${item.id}/SKILL.md`;
  raw.data.push({ id: 'browser', path: 'skill://browser/SKILL.md' });
  assert.equal(skillInventory(raw, a, b, '2.5.1'), true);
  assert.throws(() => skillInventory(raw, a, b, '2.0.15'), /unexpectedIds/);
  assert.throws(() => skillInventory(raw, a, b, '2.5.2'), /Version/);
  assert.equal(skillInventory({ ...raw, data: raw.data.slice(0, -1) }, a, b, '2.5.1'), false);
  assert.throws(() => skillInventory({ ...raw, data: [...raw.data, raw.data.at(-1)] }, a, b, '2.5.1'), /duplicateIds/);
  raw.data.at(-1).path = '/tmp/browser/SKILL.md';
  assert.throws(() => skillInventory(raw, a, b, '2.5.1'), /Source skill natif/);
});
