import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

test('optional overrides replace only matching method files before composition', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'wb-overrides-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const project = path.join(root, 'client');
  const profile = path.join(root, 'profile');
  const out = path.join(root, 'candidate');
  await mkdir(project); await mkdir(profile);
  await writeFile(path.join(profile, 'opencode.jsonc'), JSON.stringify({ permissions: [deny], agents: Object.fromEntries(ids.map(id => [id, { permissions: [deny], ...(id === 'reviewer' ? { model: 'example/model' } : {}) }])) }));
  await writeFile(path.join(profile, 'PROJECT.md'), '# Project\n');
  const overrides = path.join(profile, 'overrides');
  for (const dir of ['agents', 'policies', 'skills/independent-review']) await mkdir(path.join(overrides, dir), { recursive: true });
  const agent = path.join(overrides, 'agents/reviewer.md');
  const body = '---\ndescription: Specific reviewer\nmode: all\n---\nSpecific review [workflow](../policies/workflow.md)\n';
  await writeFile(agent, body);
  await writeFile(path.join(overrides, 'policies/workflow.md'), '# Specific workflow\n');
  await writeFile(path.join(overrides, 'skills/independent-review/SKILL.md'), '---\nname: independent-review\ndescription: Specific review\n---\nSpecific skill [workflow](../../policies/workflow.md)\n');
  await composeMethod(project, profile, out);
  const reviewer = frontmatter(await readFile(path.join(out, 'agents/reviewer.md'), 'utf8'), 'reviewer');
  assert.equal(reviewer.metadata.description, 'Specific reviewer');
  assert.equal(reviewer.metadata.model, 'example/model');
  assert.deepEqual(reviewer.metadata.permissions, [deny]);
  assert.ok(reviewer.body.includes('Specific review'));
  assert.ok(!reviewer.body.includes('## Mode de revue'));
  assert.ok(reviewer.body.includes(path.join(out, 'policies/workflow.md')));
  assert.equal(await readFile(path.join(out, 'policies/workflow.md'), 'utf8'), '# Specific workflow\n');
  assert.ok((await readFile(path.join(out, 'skills/independent-review/SKILL.md'), 'utf8')).includes(path.join(out, 'policies/workflow.md')));
  assert.ok((await readFile(path.join(out, 'agents/implementer.md'), 'utf8')).includes(path.join(out, 'policies/workflow.md')));
  assert.deepEqual(await readdir(project), []);
  assert.equal(await readFile(agent, 'utf8'), body);
  const unknown = path.join(overrides, 'agents/typo.md');
  await writeFile(unknown, body);
  await assert.rejects(composeMethod(project, profile, path.join(root, 'invalid')), /surcharge sans fichier générique/);
  await rm(unknown);
  await writeFile(agent, body.replace('mode: all', 'mode: all\nmodel: other/model'));
  await assert.rejects(composeMethod(project, profile, path.join(root, 'invalid')), /modèles et permissions/);
  await rm(agent);
  await symlink(path.join(profile, 'PROJECT.md'), agent);
  await assert.rejects(composeMethod(project, profile, path.join(root, 'invalid')), /lien symbolique/);
  assert.deepEqual((await readdir(root)).sort(), ['candidate', 'client', 'profile']);
});


test('NIA profile composes its two overrides and preserves native policies', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'wb-nia-profile-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const project = path.join(root, 'client');
  const out = path.join(root, 'candidate');
  await mkdir(project);
  const profile = new URL('../adapters/nia-sante/profile/', import.meta.url);
  const profilePath = fileURLToPath(profile);
  const source = JSON.parse(await readFile(new URL('opencode.jsonc', profile), 'utf8'));
  await composeMethod(project, profilePath, out);
  const { agents, ...native } = source;
  assert.deepEqual(JSON.parse(await readFile(path.join(out, 'opencode.jsonc'), 'utf8')), native);
  assert.deepEqual(await readdir(project), []);
  assert.equal((await readdir(path.join(out, 'agents'))).length, 8);
  assert.equal((await readdir(path.join(out, 'skills'))).length, 6);
  for (const id of ids) {
    const { metadata, body } = frontmatter(await readFile(path.join(out, 'agents', id + '.md'), 'utf8'), id);
    assert.deepEqual(metadata.permissions, agents[id].permissions);
    assert.equal(metadata.model, agents[id].model);
    assert.equal(body.includes('NIA_DELIVERY'), id === 'workflow' || id === 'reviewer');
  }
});
