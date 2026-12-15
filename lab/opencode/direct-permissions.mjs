// WB-03B.2e: direct permission probes on disposable fixtures.
import { mkdtempSync, chmodSync, accessSync, constants, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { engineArgs, check, save, reservePorts, startServer } from './runtime.mjs';
import { prepare, inventory, verifyTrees } from './fixtures.mjs';
import { observe, rejectOpposite } from './coexistence.mjs';
import { model, nativeTool, startMock } from './simulator.mjs';
import { configure, catalog, createSession } from './coexistence-inference.mjs';

async function saved(s, label) {
  const raw = (await s.server.call(label, '/api/permission/saved?projectID=' + encodeURIComponent(s.projectID))).body;
  const rules = Array.isArray(raw) ? raw : raw.data;
  check(Array.isArray(rules) && rules.length === 0, 'Approbations persistantes inattendues');
}
async function run(s, other, scenario, proceed) {
  const { server, fixture, mock } = s;
  const label = scenario.kind;
  await catalog(s, label);
  await saved(s, label + '-saved-before');
  const path = await createSession(s, label);
  const action = label.startsWith('read') ? 'read' : 'edit';
  const resource = label === 'read-denied' ? 'wb-denied-a.txt' : 'wb-allowed.txt';
  const decision = (await server.call(label + '-decision', path + '/permission', { action, resources: [resource], agent: 'wb-probe-a-workflow', save: [] })).body;
  check(
    label === 'read-policy'
      ? ['allow', 'deny'].includes(decision.data?.effect)
      : decision.data?.effect === (scenario.denied ? 'deny' : 'allow'),
    'Décision inattendue: ' + JSON.stringify(decision.data)
  );
  const payload = { text: scenario.prompt, model, delivery: 'queue' };
  save(server.proof, label + '-prompt-request', payload);
  proceed();
  await server.call(label + '-prompt', path + '/prompt', payload);
  for (let i = 1; i <= 25; i++) {
    proceed();
    const raw = (await server.call(label + '-messages-' + i, path + '/message')).body;
    rejectOpposite(raw, fixture, other);
    const text = JSON.stringify(raw);
    for (const marker of ['Fixture factice refusee a', 'Fixture factice refusee b', 'Fixture publique b']) check(!text.includes(marker), 'Contenu inattendu dans la session');
    if (scenario.call) {
      const part = nativeTool(raw, scenario.call);
      if (['error','completed'].includes(part?.state?.status) && scenario.forwarded && text.includes(scenario.reply)) {
        save(server.proof, label + '-tool', part);
        if (label === 'read-policy') {
          const content = JSON.stringify(part.state.content ?? part.state.output ?? null);
          if (part.state.status === 'completed') check(content.includes(scenario.marker) && scenario.markerForwarded, 'Lecture non prouvée');
          else check(!text.includes(scenario.marker) && !scenario.markerForwarded, 'Contenu transmis malgré erreur');
          await saved(s, label + '-saved-after');
          return { decision: decision.data.effect, status: part.state.status, error: part.state.error ?? null, markerForwarded: scenario.markerForwarded };
        }
        check(part.state.status === (scenario.denied ? 'error' : 'completed'), 'Statut outil inattendu');
        if (scenario.denied) check(part.state.error?.type === 'permission.rejected', 'Refus non attribué aux permissions');
        await saved(s, label + '-saved-after');
        console.log(label + ': NATIVE_RESULT_OK');
        return;
      }
    }
    mock.assertHealthy();
    if (i < 25) await sleep(1000);
  }
  throw Error(label + ': résultat outil/réponse non observé');
}

async function main() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  check(major === 24 && minor >= 12 && process.platform === 'linux', 'Node 24.12+ branche 24 et Linux/WSL requis');
  const { oc, expectedVersion } = engineArgs(process.argv.slice(2,4)); accessSync(oc, constants.X_OK);
  const repo = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  process.umask(0o077);
  const root = mkdtempSync('/tmp/wb-direct-permissions.'); chmodSync(root, 0o700);
  console.log('Laboratoire :', root);
  save(root, 'engine', { oc, expectedVersion });
  const trees = [[join(repo, 'examples/demo-project'), inventory(join(repo, 'examples/demo-project'))]];
  let server, mock, failure, editedProject, interrupted = false;
  const observed = {};
  const interrupt = () => { interrupted = true; };
  const proceed = () => check(!interrupted, 'Campagne interrompue');
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    const kind = process.argv[4];
    check(['read-denied','edit-allow','edit-deny','read-policy'].includes(kind), 'Cas inconnu');
    const a = await prepare(repo, root, 'a', { editProbe: kind.startsWith('read') ? 'none' : kind === 'edit-allow' ? 'allow' : 'deny' });
    if (kind === 'edit-allow') editedProject = a.project;
    trees.push(...a.trees.filter(([dir]) => kind !== 'edit-allow' || dir !== a.project));
    // No second server or client project. B is only a negative marker/path sentinel.
    const b = { p: 'b', project: join(root, 'project-b'), config: join(root, 'external-b') };
    const aa = { ...a, config: join(root, 'inference-config-a') };
    mock = await startMock(join(root, 'mock-a'), aa, b);
    const s = { fixture: configure(a, root, mock), mock };
    if (kind === 'read-policy') {
      check(expectedVersion === '2.5.1', 'Sonde réservée à 2.5.1');
      const file = join(s.fixture.config, 'opencode.jsonc');
      const doc = JSON.parse(readFileSync(file, 'utf8'));
      doc.experimental.policies.push({ action: 'tool.use', resource: 'read:*', effect: 'deny' });
      writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
    }
    trees.push([s.fixture.config, inventory(s.fixture.config)]);
    verifyTrees(trees); proceed();
    const [port] = await reservePorts(1);
    server = s.server = await startServer({ oc, expectedVersion, project: a.project, config: s.fixture.config, root: join(root, 'server-a'), port });
    s.projectID = await observe(repo, server, s.fixture, b, 'first');
    const outcome = await run(s, b, mock.scenario(kind), proceed);
    const expected = kind === 'edit-allow' ? 'Fixture modifiee a\n' : 'Fixture publique a\n';
    check(readFileSync(join(a.project, 'wb-allowed.txt'), 'utf8') === expected, 'Fixture publique inattendue');
    check(readFileSync(join(a.project, 'wb-denied-a.txt'), 'utf8') === 'Fixture factice refusee a\n', 'Fixture protégée modifiée');
    const after = inventory(a.project);
    check(after.length === 2 && after.map(x => x[0]).join(',') === 'wb-allowed.txt,wb-denied-a.txt', 'Inventaire projet inattendu');
    save(root, 'project-after', after);
    if (editedProject) trees.push([editedProject, after]);
    observed[kind] = outcome ?? 'OBSERVED';
    if (outcome) console.log('POLICY_READ_OUTCOME', JSON.stringify(outcome));
    mock.assertHealthy(); proceed();
    check(await observe(repo, server, s.fixture, b, 'last') === s.projectID, 'Projet changé');
  } catch (error) { failure = error; }
  finally {
    for (const resource of [server, mock]) {
      try { await resource?.stop(); } catch (error) { failure ??= error; }
    }
    try { mock?.assertHealthy(); } catch (error) { failure ??= error; }
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    try { verifyTrees(trees); console.log('CHECKED_TREES_MATCH_EXPECTED'); } catch (error) { failure ??= error; }
    const status = failure || interrupted ? 'DIRECT_PERMISSIONS_INCOMPLETE' : 'DIRECT_PERMISSIONS_OBSERVED';
    save(root, 'result', { status, expectedVersion, nativeQualification: 'INCOMPLETE', scope: 'direct-permissions', observed, error: failure?.message ?? null });
    console.log(status); console.log('Preuves :', root);
    if (failure) throw failure;
    if (interrupted) process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error('LAB_ERROR:', error.message); process.exitCode = 1; });
}
