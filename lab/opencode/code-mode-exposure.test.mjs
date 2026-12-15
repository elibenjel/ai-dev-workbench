import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { codeModeRules } from './fixtures.mjs';
import { captureExposure, startMock } from './simulator.mjs';
import { summarizeExposure, policyProbe } from './code-mode-exposure.mjs';

const rule = action => ({ action, resource: '*', effect: 'deny' });
const tool = name => ({ type: 'function', function: { name, parameters: { type: 'object', properties: {} } } });
const a = { p: 'a', project: '/tmp/project-a', config: '/tmp/config-a' };
const b = { p: 'b', project: '/tmp/project-b', config: '/tmp/config-b' };

test('exposure: synthetic policies add only the two explicit documented denies', () => {
  assert.deepEqual(codeModeRules('baseline'), []);
  assert.deepEqual(codeModeRules('no-execute'), [rule('execute')]);
  assert.deepEqual(codeModeRules('no-execute-browser'), [rule('execute'), rule('browser')]);
  assert.throws(() => codeModeRules('unknown'), /inconnue/);
});
test('exposure: preserve exact direct names and literal catalog headings; reject duplicate or missing names', () => {
  const messages = [
    { role: 'system', content: '# Code Mode\n- browser (45 tools, 9 shown) // Browser\n- opencode (3 tools) // Sessions' },
    { role: 'developer', content: [{ type: 'text', text: '- opencode.session (2 tools)' }] },
    { role: 'user', content: '- browser (100 tools)' }
  ];
  const input = { tools: [tool('read'), tool('execute'), tool('opencode_session_move')], messages };
  assert.deepEqual(captureExposure(input), { tools: ['read', 'execute', 'opencode_session_move'], catalogHeadings: ['- browser (45 tools, 9 shown) // Browser', '- opencode (3 tools) // Sessions', '- opencode.session (2 tools)'] });
  assert.throws(() => captureExposure({ ...input, tools: [...input.tools, tool('read')] }), /dupliqués/);
  assert.throws(() => captureExposure({ ...input, tools: [{}] }), /invalides/);
  assert.throws(() => captureExposure({ messages }), /absent/);
});
test('exposure: a deny decision is not conflated with removal or with absence of direct fallback', () => {
  const baseline = { decisions: { execute: 'allow', browser: 'allow' }, exposure: { tools: ['read', 'execute'], catalogHeadings: ['- browser (45 tools)'] } };
  const candidate = { decisions: { execute: 'deny', browser: 'deny' }, exposure: { tools: ['read', 'browser_preview', 'opencode_session_move'], catalogHeadings: [] } };
  const result = summarizeExposure(baseline, candidate);
  assert.equal(result.executeDeniedAndAbsent, true);
  assert.deepEqual(result.added, ['browser_preview', 'opencode_session_move']);
  assert.deepEqual(result.removed, ['execute']);
  assert.deepEqual(result.browserNamedTools, ['browser_preview']);
  assert.deepEqual(result.sessionNamedTools, ['opencode_session_move']);
  assert.equal(summarizeExposure(baseline, { ...candidate, exposure: baseline.exposure }).executeDeniedAndAbsent, false);
});
test('exposure: simulator observes a main request and returns text only, never invokes exposed tools', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'wb-exposure-test.'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const mock = await startMock(join(dir, 'mock'), a, b);
  t.after(() => mock.stop());
  const s = mock.inspectScenario();
  assert.throws(() => mock.inspectScenario(), /dupliqué/);
  const input = { model: 'wb-model', stream: false, tools: [tool('read'), tool('skill'), tool('browser_preview'), tool('opencode_session_move')], messages: [{ role: 'system', content: 'WB-PROBE-a-workflow' }, { role: 'user', content: s.prompt }] };
  const res = await fetch(mock.baseURL + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(2000) });
  assert.equal(res.status, 200);
  const choice = (await res.json()).choices[0];
  assert.equal(choice.finish_reason, 'stop');
  assert.equal(choice.message.content, s.reply);
  assert.equal(choice.message.tool_calls, undefined);
  assert.equal(s.call, null);
  assert.deepEqual(s.exposure.tools, ['read', 'skill', 'browser_preview', 'opencode_session_move']);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'mock', 'exposure.json'), 'utf8')), s.exposure);
  mock.assertHealthy();
});

test('policy probe: only exact synthetic tool.use denies', () => {
  assert.deepEqual(policyProbe('baseline'), []);
  assert.deepEqual(policyProbe('policy-read'), [{action:'tool.use', resource:'read:*', effect:'deny'}]);
  assert.deepEqual(policyProbe('policy-execute'), [{action:'tool.use', resource:'execute:*', effect:'deny'}]);
  assert.deepEqual(policyProbe('constructor'), []);
});
