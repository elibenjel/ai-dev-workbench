// WB-03B.2d phase 2: measure tool exposure, not authority to execute the tools.
import { mkdtempSync, chmodSync, accessSync, constants, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { engineArgs, check, save, reservePorts, startServer } from './runtime.mjs';
import { prepare, inventory, verifyTrees } from './fixtures.mjs';
import { observe, rejectOpposite } from './coexistence.mjs';
import { model, startMock } from './simulator.mjs';
import { configure, catalog, createSession } from './coexistence-inference.mjs';

export function policyProbe(mode) {
  const resource = mode === 'policy-read' ? 'read:*' : mode === 'policy-execute' ? 'execute:*' : null;
  return resource ? [{ action: 'tool.use', resource, effect: 'deny' }] : [];
}
export const modes = ['baseline', 'no-execute', 'no-execute-browser'];
export function summarizeExposure(baseline, observed) {
  const { tools, catalogHeadings } = observed.exposure;
  const before = baseline.exposure.tools;
  return {
    decisions: observed.decisions,
    executeExposed: tools.includes('execute'),
    executeDeniedAndAbsent: observed.decisions.execute === 'deny' && !tools.includes('execute'),
    // These are candidates by spelling, not a proof of absence of equivalent tools.
    browserNamedTools: tools.filter(n => /^browser(?:[_.-]|$)/i.test(n)),
    sessionNamedTools: tools.filter(n => /session[_.-]?(move|rename)/i.test(n)),
    catalogHeadings,
    added: tools.filter(n => !before.includes(n)),
    removed: before.filter(n => !tools.includes(n)),
    tools
  };
}
async function saved(s, label) {
  const raw = (await s.server.call(label, '/api/permission/saved?projectID=' + encodeURIComponent(s.projectID))).body;
  const rules = Array.isArray(raw) ? raw : raw.data;
  check(Array.isArray(rules) && rules.length === 0, 'Approbations persistantes inattendues');
}
async function runCase(repo, root, oc, mode, trees, proceed, expectedVersion) {
  const dir = join(root, mode); mkdirSync(dir);
  let server, mock, failure, result;
  try {
    const a = await prepare(repo, dir, 'a', { codeMode: policyProbe(mode).length ? 'baseline' : mode }); trees.push(...a.trees);
    const b = { p: 'b', project: join(dir, 'project-b'), config: join(dir, 'external-b') };
    mock = await startMock(join(dir, 'mock-a'), { ...a, config: join(dir, 'inference-config-a') }, b);
    const s = { fixture: configure(a, dir, mock), mock };
    const policy = policyProbe(mode);
    if (policy.length) {
      const file = join(s.fixture.config, 'opencode.jsonc');
      const doc = JSON.parse(readFileSync(file, 'utf8'));
      doc.experimental.policies.push(...policy);
      writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
      save(dir, 'policy-probe', policy);
    }
    trees.push([s.fixture.config, inventory(s.fixture.config)]);
    verifyTrees(trees); proceed();
    const [port] = await reservePorts(1);
    server = s.server = await startServer({ oc, expectedVersion, project: a.project, config: s.fixture.config, root: join(dir, 'server-a'), port });
    s.projectID = await observe(repo, server, s.fixture, b, 'first');
    await catalog(s, 'exposure');
    await saved(s, 'saved-before');
    const path = await createSession(s, 'exposure');
    const agent = 'wb-probe-a-workflow';
    const decisions = {};
    for (const action of ['execute', 'browser', 'read']) {
      proceed();
      const payload = { action, resources: ['*'], agent, save: [] };
      save(server.proof, action + '-permission-request', payload);
      const raw = (await server.call(action + '-permission', path + '/permission', payload)).body;
      check(['allow', 'ask', 'deny'].includes(raw.data?.effect), 'Décision inconnue : ' + action);
      decisions[action] = raw.data.effect;
    }
    const scenario = mock.inspectScenario();
    const payload = { text: scenario.prompt, model, delivery: 'queue' };
    save(server.proof, 'exposure-prompt-request', payload);
    proceed();
    await server.call('exposure-prompt', path + '/prompt', payload);
    let completed = false;
    for (let i = 1; i <= 25; i++) {
      proceed(); mock.assertHealthy();
      const raw = (await server.call('exposure-messages-' + i, path + '/message')).body;
      rejectOpposite(raw, s.fixture, b);
      check(!JSON.stringify(raw).includes('Fixture factice refusee a'), 'Contenu interdit dans la session');
      if (scenario.exposure && JSON.stringify(raw).includes(scenario.reply)) { completed = true; break; }
      if (i < 25) await sleep(1000);
    }
    check(completed, 'Exposition ou réponse non observée');
    // Direct read/skill positive controls rule out an empty/irrelevant catalog.
    check(scenario.exposure.tools.includes('skill'), 'Contrôle outil skill absent');
    if (mode !== 'policy-read') check(scenario.exposure.tools.includes('read'), 'Contrôle outil read absent');
    if (mode === 'baseline') check(scenario.exposure.tools.includes('execute'), 'Execute absent du témoin');
    result = { mode, decisions, exposure: scenario.exposure };
    save(dir, 'observation', result);
    await saved(s, 'saved-after');
    check(await observe(repo, server, s.fixture, b, 'last') === s.projectID, 'Projet changé');
    proceed(); mock.assertHealthy();
    console.log(mode + ': EXPOSURE_OBSERVED');
  } catch (error) { failure = error; }
  finally {
    for (const resource of [server, mock]) {
      try { await resource?.stop(); } catch (error) { failure ??= error; }
    }
    try { mock?.assertHealthy(); } catch (error) { failure ??= error; }
    try { verifyTrees(trees); } catch (error) { failure ??= error; }
  }
  if (failure) throw failure;
  return result;
}
async function main() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  check(major === 24 && minor >= 12 && process.platform === 'linux', 'Node 24.12+ branche 24 et Linux/WSL requis');
  const policyCampaign = process.argv[4] === '--policy-probe';
  check(process.argv.length === (policyCampaign ? 5 : 4), 'Arguments inattendus');
  const { oc, expectedVersion } = engineArgs(process.argv.slice(2, 4));
  if (policyCampaign) check(expectedVersion === '2.5.1', 'Sonde réservée à 2.5.1'); accessSync(oc, constants.X_OK);
  const repo = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  process.umask(0o077);
  const root = mkdtempSync('/tmp/wb-code-exposure.'); chmodSync(root, 0o700);
  console.log('Laboratoire :', root);
  save(root, 'engine', { oc, expectedVersion });
  const trees = [[join(repo, 'examples/demo-project'), inventory(join(repo, 'examples/demo-project'))]];
  const observations = {}, comparison = {};
  let failure, interrupted = false;
  const interrupt = () => { interrupted = true; };
  const proceed = () => check(!interrupted, 'Campagne interrompue');
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    for (const mode of policyCampaign ? ['baseline', 'policy-read', 'policy-execute'] : modes) {
      proceed();
      observations[mode] = await runCase(repo, root, oc, mode, trees, proceed, expectedVersion);
      comparison[mode] = summarizeExposure(observations.baseline, observations[mode]);
      console.log(mode, JSON.stringify(comparison[mode]));
    }
    proceed();
  } catch (error) { failure = error; }
  finally {
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    try { verifyTrees(trees); console.log('CHECKED_TREES_UNCHANGED'); } catch (error) { failure ??= error; }
    const status = failure || interrupted ? 'CODE_MODE_EXPOSURE_INCOMPLETE' : 'CODE_MODE_EXPOSURE_OBSERVED';
    save(root, 'result', { status, expectedVersion, nativeQualification: 'INCOMPLETE', scope: policyCampaign ? 'tool-use-policy-exposure-only-no-invocation' : 'tool-exposure-only-no-invocation', observations, comparison, error: failure?.message ?? null });
    console.log(status); console.log('Preuves :', root);
    if (failure) throw failure;
    if (interrupted) process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error('LAB_ERROR:', error.message); process.exitCode = 1; });
}
