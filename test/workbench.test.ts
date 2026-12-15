import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile, cp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { encode, json, permissions } from '../src/formats.ts';
import { factor, expand } from '../src/policy.ts';
import { exists, sha256 } from '../src/files.ts';
import { capture, checkProfile, compose, init, inspect, readProject, verifySnapshot } from '../src/snapshot.ts';
import { compareRuntime } from '../src/runtime.ts';

const repo = fileURLToPath(new URL('../', import.meta.url));
type Context = { after(fn: () => Promise<void>): void };
async function fixture(t: Context) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'workbench-test-'));
  t.after(() => rm(root, { recursive: true, force: true })); // only our synthetic temp tree
  const project = path.join(root, 'client with spaces');
  await cp(path.join(repo, 'examples/demo-project'), project, { recursive: true });
  const workspace = path.join(root, 'private profile');
  return { root, project, workspace, profile: path.join(workspace, 'profile.json'), reference: path.join(workspace, 'reference') };
}

test('ordered factorization preserves repeated occurrences and late denials', () => {
  const read = { action: 'read', resource: '*', effect: 'allow' as const };
  const secret = { action: 'read', resource: '*.env', effect: 'deny' as const };
  const policy = factor([read, secret, read, secret], { reviewer: [secret] });
  assert.equal(Object.keys(policy.rules).length, 2);
  assert.deepEqual(expand(policy), [read, secret, read, secret]);
  assert.deepEqual(expand(policy, 'reviewer'), [secret]);
});

test('JSONC allows comments/commas and rejects duplicates and truncation', () => {
  assert.deepEqual(json('{"url":"https://example.test/x//y",/*comment*/"a":1,}', 'test'), { url: 'https://example.test/x//y', a: 1 });
  assert.throws(() => json('{"a":1,"a":2}', 'test'), /dupliquées/);
  assert.throws(() => json('{"a":1,', 'test'), /tronqué/);
  assert.throws(() => permissions([{ action: 'read', resource: '*', effect: 'maybe' }], 'test'), /effet/);
});

test('init captures outside the client; compose preserves instructions, rules and models', async t => {
  const f = await fixture(t);
  const before = await readProject(f.project);
  await init(f.project, f.workspace, 'sample');
  const { snapshot } = await checkProfile(f.profile);
  assert.deepEqual(inspect(snapshot).permissions, { global: 4, roles: { reviewer: 2, workflow: 2 }, total: 8, distinctTriplets: 5, repeatedOccurrences: 3 });
  const out = path.join(f.root, 'candidate');
  await compose(f.profile, out);
  const candidate = await readProject(out);
  assert.deepEqual(candidate.config, before.config);
  assert.deepEqual(candidate.agents, before.agents);
  assert.equal(candidate.agents.find(a => a.id === 'reviewer')!.metadata.model, 'example/reviewer');
  assert.deepEqual(candidate.skills, ['example-resource']);
  for (const [name, content] of before.files) assert.equal(sha256(await readFile(path.join(f.project, name))), sha256(content));
  assert.equal(await exists(path.join(f.project, 'profile.json')), false);
  assert.equal(JSON.parse(await readFile(path.join(out, 'WORKBENCH-CANDIDATE.json'), 'utf8')).nativeQualification, 'NOT_RUN');
});

test('composition is deterministic in two fresh destinations', async t => {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  const first = path.join(f.root, 'one'), second = path.join(f.root, 'two');
  await compose(f.profile, first); await compose(f.profile, second);
  const a = await readProject(first), b = await readProject(second);
  assert.deepEqual(a.files, b.files);
  assert.deepEqual(await readFile(path.join(first, 'WORKBENCH-CANDIDATE.json')), await readFile(path.join(second, 'WORKBENCH-CANDIDATE.json')));
});

test('a modified source or new role invalidates the profile', async t => {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  const file = path.join(f.project, '.opencode/agents/reviewer.md');
  await writeFile(file, (await readFile(file, 'utf8')).replace('example/reviewer', 'example/changed'));
  await assert.rejects(() => compose(f.profile, path.join(f.root, 'out')), /source projet modifiée/);
  assert.equal(await exists(path.join(f.root, 'out')), false);
});

test('new project roles cannot be silently omitted', async t => {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  await cp(path.join(f.project, '.opencode/agents/reviewer.md'), path.join(f.project, '.opencode/agents/new-role.md'));
  await assert.rejects(() => checkProfile(f.profile), /inventaire projet modifié/);
});

test('reference hashes and inventory reject edits and unlisted files', async t => {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  const file = path.join(f.reference, 'source/opencode.jsonc');
  const original = await readFile(file);
  await writeFile(file, '{}');
  await assert.rejects(() => verifySnapshot(f.reference), /référence modifiée/);
  await writeFile(file, original);
  await writeFile(path.join(f.reference, 'source/extra.md'), 'not inventoried');
  await assert.rejects(() => verifySnapshot(f.reference), /inventaire de référence/);
});

test('reordering or changing a permission fails parity', async t => {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  const file = path.join(f.reference, 'policy.json');
  const raw = JSON.parse(await readFile(file, 'utf8'));
  raw.global.reverse();
  await writeFile(file, encode(raw));
  await assert.rejects(() => verifySnapshot(f.reference), /permissions globales différentes/);
});

test('unknown and unused catalog rules fail verification', async t => {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  const file = path.join(f.reference, 'policy.json');
  const raw = JSON.parse(await readFile(file, 'utf8'));
  raw.rules.r9999 = { action: 'shell', resource: '*', effect: 'allow' };
  await writeFile(file, encode(raw));
  await assert.rejects(() => verifySnapshot(f.reference), /non utilisées/);
  raw.global.push('r8888');
  await writeFile(file, encode(raw));
  await assert.rejects(() => verifySnapshot(f.reference), /règle inconnue/);
});

test('in-project destinations and existing folders are never overwritten', async t => {
  const f = await fixture(t);
  await assert.rejects(() => init(f.project, path.join(f.project, 'personal'), 'sample'), /hors du projet/);
  await mkdir(f.workspace); await writeFile(path.join(f.workspace, 'human.txt'), 'keep');
  await assert.rejects(() => init(f.project, f.workspace, 'sample'), /déjà existante/);
  assert.equal(await readFile(path.join(f.workspace, 'human.txt'), 'utf8'), 'keep');
});

test('a symlinked destination cannot escape the project guard', async t => {
  const f = await fixture(t);
  await symlink(f.project, path.join(f.root, 'alias'), 'dir');
  await assert.rejects(() => init(f.project, path.join(f.root, 'alias/out'), 'sample'), /hors du projet/);
});

test('symlinked configuration inputs are rejected', async t => {
  const f = await fixture(t);
  const file = path.join(f.project, 'opencode.jsonc');
  const saved = path.join(f.root, 'elsewhere.jsonc');
  await cp(file, saved); await rm(file); await symlink(saved, file);
  await assert.rejects(() => capture(f.project, f.workspace, 'sample'), /sans lien symbolique/);
});

test('duplicate YAML keys and multiple local configuration files fail explicitly', async t => {
  const f = await fixture(t);
  const role = path.join(f.project, '.opencode/agents/workflow.md');
  const original = await readFile(role, 'utf8');
  await writeFile(role, original.replace('mode: primary', 'mode: primary\nmode: all'));
  await assert.rejects(() => readProject(f.project), /YAML invalide/);
  await writeFile(role, original);
  await writeFile(path.join(f.project, '.opencode/opencode.json'), '{}');
  await assert.rejects(() => readProject(f.project), /configuration additionnelle/);
});

async function runtimeFixture(t: Context) {
  const f = await fixture(t); await init(f.project, f.workspace, 'sample');
  const snapshot = await verifySnapshot(f.reference);
  // Construct independently from the imported source arrays, not the policy expander.
  const runtime = snapshot.setup.agents.map(agent => ({ id: agent.id, mode: agent.metadata.mode,
    model: agent.metadata.model, permissions: [...permissions(snapshot.setup.config.permissions, 'config'), ...permissions(agent.metadata.permissions, 'role')] }));
  return { snapshot, runtime };
}

test('runtime comparison leaves an explicit native qualification gap', async t => {
  const { snapshot, runtime } = await runtimeFixture(t);
  runtime[0]!.permissions.unshift({ action: 'read', resource: '*.env', effect: 'allow' });
  const result = compareRuntime(snapshot, encode(runtime));
  assert.equal(result.status, 'PROJECT_SUFFIX_MATCH');
  assert.equal(result.nativeQualification, 'INCOMPLETE');
  assert.equal(result.agents[0]!.unqualifiedPrefixRules, 1);
});

test('runtime comparison accepts the native V2 model pair without qualifying inherited models', async t => {
  const { snapshot, runtime } = await runtimeFixture(t);
  const native = runtime.map(agent => agent.id === 'reviewer'
    ? { ...agent, model: { id: 'reviewer', providerID: 'example' } }
    : { ...agent, model: { id: 'session-model', providerID: 'example' } });
  const result = compareRuntime(snapshot, encode(native));
  assert.equal(result.status, 'PROJECT_SUFFIX_MATCH');
  assert.equal(result.nativeQualification, 'INCOMPLETE');
  assert.equal(result.agents.find(agent => agent.id === 'reviewer')!.modelCheck, 'MATCH');
  assert.equal(result.agents.find(agent => agent.id === 'workflow')!.modelCheck, 'INHERITED_NOT_CHECKED');
});

test('native V2 model comparison rejects different or unsupported pinned model representations', async t => {
  const { snapshot, runtime } = await runtimeFixture(t);
  const invalidModels = [
    { id: 'other', providerID: 'example' },
    { id: 'reviewer', providerID: 'other' },
    { id: 'reviewer', providerId: 'example' },
    { id: 'reviewer', providerID: 'example', extra: true },
    { id: 'reviewer' }, { providerID: 'example' },
    { id: '', providerID: 'example' }, { id: 'reviewer', providerID: '' },
    { id: 'reviewer ', providerID: 'example' },
    { id: 1, providerID: 'example' }, { id: 'reviewer', providerID: 1 },
    ['example', 'reviewer'], null, undefined,
  ];
  for (const model of invalidModels) {
    const native = runtime.map(agent => agent.id === 'reviewer' ? { ...agent, model } : agent);
    assert.throws(() => compareRuntime(snapshot, encode(native)), /modèle épinglé.*reviewer/, JSON.stringify(model));
  }
});

test('runtime comparison rejects changed role/model/order, duplicates and extra roles', async t => {
  const { snapshot, runtime } = await runtimeFixture(t);
  const changed = structuredClone(runtime);
  changed[0]!.model = 'wrong/model';
  assert.throws(() => compareRuntime(snapshot, encode(changed)), /modèle épinglé/);
  const reordered = structuredClone(runtime); reordered[0]!.permissions.reverse();
  assert.throws(() => compareRuntime(snapshot, encode(reordered)), /séquence finale/);
  assert.throws(() => compareRuntime(snapshot, encode(runtime.slice(1))), /agent natif absent/);
  assert.throws(() => compareRuntime(snapshot, encode([...runtime, runtime[0]])), /dupliqué/);
  assert.throws(() => compareRuntime(snapshot, encode([...runtime, { id: 'foreign-role' }])), /additionnels/);
  assert.throws(() => compareRuntime(snapshot, '[{"id":'), /tronqué/);
});

test('CLI reports successful capture and returns nonzero for invalid input', async t => {
  const f = await fixture(t);
  const run = (...args: string[]) => spawnSync(process.execPath, ['src/cli.ts', ...args], { cwd: repo, encoding: 'utf8' });
  const captured = run('init', '--project', f.project, '--out', f.workspace, '--id', 'sample');
  assert.equal(captured.status, 0, captured.stderr);
  assert.equal(JSON.parse(captured.stdout).status, 'CREATED');
  const doctor = run('doctor', '--profile', f.profile);
  assert.equal(doctor.status, 0, doctor.stderr);
  assert.equal(JSON.parse(doctor.stdout).projectFilesMatch, true);
  assert.notEqual(run('init', '--project', f.project, '--project', f.project).status, 0);
  assert.notEqual(run('verify', '--snapshot', f.reference, '--force').status, 0);
  assert.notEqual(run('start').status, 0);
});

test('nested skill resources and a similarly named Markdown file round-trip', async t => {
  const f = await fixture(t);
  const skill = path.join(f.project, '.opencode/skills/example-resource');
  await mkdir(path.join(skill, 'references'));
  await writeFile(path.join(skill, 'references.md'), 'overview');
  await writeFile(path.join(skill, 'references/item.md'), 'detail');
  await init(f.project, f.workspace, 'sample');
  await checkProfile(f.profile);
  const candidate = path.join(f.root, 'out');
  await compose(f.profile, candidate);
  assert.equal(await readFile(path.join(candidate, '.opencode/skills/example-resource/references/item.md'), 'utf8'), 'detail');
});

test('repeated rules within one agent compose without generated YAML aliases', async t => {
  const f = await fixture(t);
  const file = path.join(f.project, '.opencode/agents/reviewer.md');
  const original = await readFile(file, 'utf8');
  await writeFile(file, original.replace('permissions:\n', "permissions:\n  - action: shell\n    resource: '*'\n    effect: deny\n"));
  await init(f.project, f.workspace, 'sample');
  const out = path.join(f.root, 'out');
  await compose(f.profile, out);
  const source = await readProject(f.project), generated = await readProject(out);
  assert.deepEqual(generated.agents, source.agents);
  assert.equal(permissions(generated.agents.find(a => a.id === 'reviewer')!.metadata.permissions, 'role').length, 3);
});

test('agent name overrides and legacy inline agents are refused before capture', async t => {
  const f = await fixture(t);
  const file = path.join(f.project, '.opencode/agents/reviewer.md');
  const original = await readFile(file, 'utf8');
  await writeFile(file, original.replace('mode: subagent', 'mode: subagent\nname: actual-reviewer'));
  await assert.rejects(() => init(f.project, f.workspace, 'sample'), /nom d'agent différent/);
  assert.equal(await exists(f.workspace), false);
  await writeFile(file, original);
  const configFile = path.join(f.project, 'opencode.jsonc');
  const config = JSON.parse(await readFile(configFile, 'utf8').then(text => JSON.stringify(json(text, 'test'))));
  for (const key of ['agents', 'agent', 'mode']) {
    await writeFile(configFile, encode({ ...config, [key]: { extra: { mode: 'subagent' } } }));
    await assert.rejects(() => init(f.project, f.workspace, 'sample'), /inline et alias V1/);
  }
});

test('native comparison expands only documented path actions', async t => {
  const f = await fixture(t);
  const file = path.join(f.project, 'opencode.jsonc');
  const config = json(await readFile(file, 'utf8'), 'test') as { permissions: unknown[] };
  config.permissions.push({ action: 'read', resource: '~/personal/*', effect: 'deny' },
    { action: 'glob', resource: '~/personal/*', effect: 'deny' });
  await writeFile(file, encode(config));
  await init(f.project, f.workspace, 'sample');
  const snapshot = await verifySnapshot(f.reference);
  const runtime = snapshot.setup.agents.map(agent => ({ id: agent.id, mode: agent.metadata.mode,
    model: agent.metadata.model, permissions: [...permissions(snapshot.setup.config.permissions, 'config'), ...permissions(agent.metadata.permissions, 'role')]
      .map(rule => rule.action === 'read' ? { ...rule, resource: rule.resource.replace('~/', '/home/operator/') } : rule) }));
  assert.equal(compareRuntime(snapshot, encode(runtime), '/home/operator').status, 'PROJECT_SUFFIX_MATCH');
  runtime[0]!.permissions = runtime[0]!.permissions.map(rule => rule.action === 'glob' ? { ...rule, resource: rule.resource.replace('~/', '/home/operator/') } : rule);
  assert.throws(() => compareRuntime(snapshot, encode(runtime), '/home/operator'), /séquence finale/);
});

test('2.5.1 comparison requires the exact declared postfix and retains its evidence', async t => {
  const { snapshot, runtime } = await runtimeFixture(t);
  const postfix = permissions([
    { action: 'browser', resource: '*', effect: 'deny' },
    { action: 'skill', resource: 'browser', effect: 'deny' },
  ], 'postfix');
  const native = runtime.map(agent => ({ ...agent, permissions: [...agent.permissions, ...postfix] }));
  const result = compareRuntime(snapshot, encode(native), undefined, '2.5.1');
  assert.equal(result.status, 'PROJECT_BLOCK_AND_POSTFIX_MATCH');
  assert.equal(result.nativeQualification, 'INCOMPLETE');
  assert.deepEqual(result.agents[0]!.observedPostfix, postfix);
  assert.throws(() => compareRuntime(snapshot, encode(native)), /séquence finale/);
  assert.throws(() => compareRuntime(snapshot, encode(native), undefined, '2.0.15'), /séquence finale/);
  assert.throws(() => compareRuntime(snapshot, encode(native), undefined, '2.5.2'), /version/);
  assert.throws(() => compareRuntime(snapshot, encode(runtime), undefined, '2.5.1'), /séquence finale/);
  assert.equal(compareRuntime(snapshot, encode(runtime), undefined, '2.0.15').status, 'PROJECT_SUFFIX_MATCH');
  for (const change of [
    (rules: typeof postfix) => rules.splice(0, 1),
    (rules: typeof postfix) => rules.splice(-1, 1),
    (rules: typeof postfix) => rules.push({ action: '*', resource: '*', effect: 'allow' }),
    (rules: typeof postfix) => rules.push({ action: 'unknown', resource: '*', effect: 'deny' }),
    (rules: typeof postfix) => { const last = rules.pop()!; rules.splice(-1, 0, last); },
    (rules: typeof postfix) => { const first = rules[0]!; rules[0] = rules[1]!; rules[1] = first; },
  ]) {
    const changed = structuredClone(native);
    change(changed[0]!.permissions);
    assert.throws(() => compareRuntime(snapshot, encode(changed), undefined, '2.5.1'), /séquence finale/);
  }
});
