import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { composeMethod } from '../src/method.ts';
import { frontmatter } from '../src/formats.ts';

const ids = ['workflow', 'implementer', 'reviewer', 'investigator', 'tdd-workflow', 'tdd-implementer', 'test-contract-designer', 'test-writer'];
const deny = { action: 'edit', resource: '*', effect: 'deny' };

test('method composition preserves explicit permissions, resolves references and leaves client untouched', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'wb-method-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const project = path.join(root, 'client');
  const profile = path.join(root, 'profile');
  const out = path.join(root, 'candidate with spaces');
  await mkdir(project); await mkdir(profile);
  const config = { permissions: [deny, deny], agents: Object.fromEntries(ids.map(id => [id, { permissions: [deny, deny], ...(id === 'reviewer' ? { model: 'example/model' } : {}) }])) };
  await writeFile(path.join(profile, 'opencode.jsonc'), JSON.stringify(config));
  await writeFile(path.join(profile, 'PROJECT.md'), '# Synthetic project\n');
  await composeMethod(project, profile, out);
  assert.deepEqual(await readdir(project), []);
  assert.deepEqual(JSON.parse(await readFile(path.join(out, 'opencode.jsonc'), 'utf8')), { permissions: config.permissions });
  assert.equal((await readdir(path.join(out, 'agents'))).length, 8);
  assert.equal((await readdir(path.join(out, 'skills'))).length, 6);
  assert.equal(await readFile(path.join(out, 'PROJECT.md'), 'utf8'), '# Synthetic project\n');
  for (const id of ids) {
    const { metadata, body } = frontmatter(await readFile(path.join(out, 'agents', id + '.md'), 'utf8'), id);
    assert.deepEqual(metadata.permissions, [deny, deny]);
    assert.equal(metadata.model, id === 'reviewer' ? 'example/model' : undefined);
    assert.ok(body.includes(path.join(out, 'policies/workflow.md')));
    assert.ok(body.includes(path.join(out, 'PROJECT.md')));
  }
  await assert.rejects(composeMethod(project, profile, out), /destination déjà existante/);
  await assert.rejects(composeMethod(project, profile, path.join(project, 'out')), /hors du projet/);
  await writeFile(path.join(profile, 'opencode.jsonc'), JSON.stringify({ ...config, agents: {} }));
  await assert.rejects(composeMethod(project, profile, path.join(root, 'missing')), /chaque rôle/);
});
