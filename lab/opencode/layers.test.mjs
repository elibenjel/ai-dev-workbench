import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { installLayer, registry, relevantRules, decision, validateControl } from './layers.mjs';

const context = { project: '/tmp/project', assets: { external: '/tmp/config', local: '/tmp/project/.opencode' } };
const nativeAgents = ['build', 'general', 'explore', 'compaction', 'title', 'summary', 'plan'];
function agents(sides, collision = sides) {
  return { location: { directory: context.project }, data: [
    ...nativeAgents.map(id => ({ id })),
    ...sides.flatMap(side => ['workflow', 'reviewer'].map(role => ({
      id: `wb-probe-${side === 'external' ? 'a' : 'b'}-${role}`,
      prompt: `WB-PROBE-${side === 'external' ? 'a' : 'b'}-${role}`,
      mode: role === 'workflow' ? 'primary' : 'subagent',
      ...(role === 'reviewer' ? { model: { id: 'reviewer', providerID: 'example' } } : {})
    }))),
    { id: 'wb-layer-shared-agent', mode: 'primary', prompt: collision.map(side => `WB-LAYER-${side.toUpperCase()}-AGENT`).join('\n') }
  ] };
}
function skills(sides, winner) {
  return { location: { directory: context.project }, data: [
    { id: 'opencode' }, { id: 'report' },
    ...sides.map(side => {
      const p = side === 'external' ? 'a' : 'b';
      return { id: `wb-probe-${p}-skill`, path: join(context.assets[side], 'skills', `wb-probe-${p}-skill`, 'SKILL.md'), content: `WB-PROBE-${p}-SKILL` };
    }),
    { id: 'wb-layer-shared-skill', path: join(context.assets[winner], 'skills/wb-layer-shared-skill/SKILL.md'), content: `WB-LAYER-${winner.toUpperCase()}-SKILL` }
  ] };
}
test('layers: fixtures append only the explicit rules and unique collision sources', t => {
  const root = mkdtempSync(join(tmpdir(), 'wb-layer-test.'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const side of ['external', 'local']) {
    const dir = join(root, side); mkdirSync(dir); mkdirSync(join(dir, 'agents')); mkdirSync(join(dir, 'skills'));
    const file = join(dir, 'opencode.jsonc');
    const original = { permissions: [{ action: 'edit', resource: '*', effect: 'deny' }], references: {} };
    writeFileSync(file, JSON.stringify(original)); installLayer(file, dir, side);
    const actual = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(actual.permissions.slice(0, 1), original.permissions);
    assert.deepEqual(actual.permissions.slice(1), [
      { action: 'read', resource: `wb-layer-${side}-only.txt`, effect: 'deny' },
      { action: 'read', resource: 'wb-layer-conflict.txt', effect: side === 'local' ? 'deny' : 'allow' }
    ]);
    assert.deepEqual(actual.references, {});
    assert.match(readFileSync(join(dir, 'agents/wb-layer-shared-agent.md'), 'utf8'), new RegExp(`WB-LAYER-${side.toUpperCase()}-AGENT`));
  }
});
test('layers: agent controls and mixed collisions, never accept partial/foreign/duplicate IDs', () => {
  assert.equal(registry(agents(['external']), context, 'external', 'agent').collision, 'external');
  assert.equal(registry(agents(['local']), context, 'local', 'agent').collision, 'local');
  assert.equal(registry(agents(['external', 'local'], ['local']), context, 'mixed', 'agent').collision, 'local');
  assert.equal(registry(agents(['external', 'local']), context, 'mixed', 'agent').collision, 'external+local');
  assert.equal(registry(agents(['local']), context, 'mixed', 'agent'), null);
  assert.throws(() => registry(agents(['local']), context, 'external', 'agent'));
  assert.throws(() => registry(agents(['external'], ['local']), context, 'external', 'agent'));
  const dup = agents(['external']); dup.data.push(dup.data[0]);
  assert.throws(() => registry(dup, context, 'external', 'agent'));
});
test('layers: skill collision requires consistency of source and content', () => {
  for (const side of ['external', 'local']) assert.equal(registry(skills(['external', 'local'], side), context, 'mixed', 'skill').collision, side);
  const raw = skills(['external', 'local'], 'local');
  raw.data.at(-1).content = 'WB-LAYER-EXTERNAL-SKILL';
  assert.throws(() => registry(raw, context, 'mixed', 'skill'));
  assert.equal(registry(skills(['local'], 'local'), context, 'mixed', 'skill'), null);
});
test('layers: retain rule order and occurrences; reject invalid decisions and divergent controls', () => {
  const allow = { action: 'read', resource: '*', effect: 'allow' };
  const deny = { action: 'read', resource: 'x', effect: 'deny' };
  const other = { action: 'edit', resource: '*', effect: 'deny' };
  assert.deepEqual(relevantRules({ data: [{ id: 'build', permissions: [allow, other, deny, allow] }] }, 'x'), [allow, deny, allow]);
  assert.equal(decision({ data: { effect: 'ask' } }), 'ask');
  assert.throws(() => decision({ data: { effect: 'unknown' } }));
  const decisions = Object.fromEntries(['wb-allowed.txt', 'wb-layer-external-only.txt', 'wb-layer-local-only.txt', 'wb-layer-conflict.txt'].map((name, i) => [name, { effect: ['allow', 'allow', 'deny', 'deny'][i] }]));
  validateControl({ decisions }, 'local');
  assert.throws(() => validateControl({ decisions }, 'external'));
});

test('layers: 2.5.1 exact native skill inventory for all three modes', () => {
  for (const [mode, sides] of [['external', ['external']], ['local', ['local']], ['mixed', ['external', 'local']]]) {
    const raw = skills(sides, sides.at(-1));
    for (const item of raw.data.slice(0, 2)) item.path = `skill://${item.id}/SKILL.md`;
    assert.equal(registry(raw, context, mode, 'skill', '2.5.1'), null);
    raw.data.push({ id: 'browser', path: 'skill://browser/SKILL.md' });
    assert.equal(registry(raw, context, mode, 'skill', '2.5.1').collision, sides.at(-1));
    assert.throws(() => registry(raw, context, mode, 'skill', '2.0.15'), /unexpectedIds/);
    assert.throws(() => registry(raw, context, mode, 'skill', '2.5.2'), /Version/);
    assert.throws(() => registry({ ...raw, data: [...raw.data, raw.data.at(-1)] }, context, mode, 'skill', '2.5.1'), /duplicateIds/);
    assert.throws(() => registry({ ...raw, data: [...raw.data, { id: 'foreign' }] }, context, mode, 'skill', '2.5.1'), /unexpectedIds/);
    raw.data.at(-1).path = '/tmp/browser/SKILL.md';
    assert.throws(() => registry(raw, context, mode, 'skill', '2.5.1'), /Source skill natif/);
  }
});
