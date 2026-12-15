// WB-03B.2c phase 2: overlapping synthetic inference and direct tools.
import { mkdtempSync, chmodSync, accessSync, constants, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { engineArgs, check, save, identity, reservePorts, startServer } from './runtime.mjs';
import { prepare, inventory, verifyTrees } from './fixtures.mjs';
import { observe, rejectOpposite } from './coexistence.mjs';
import { model, localCatalog, nativeTool, rendezvous, startMock } from './simulator.mjs';

export function configure(fixture, root, mock) {
  const config = join(root, 'inference-config-' + fixture.p);
  cpSync(fixture.config, config, { recursive: true, force: false, errorOnExist: true });
  const file = join(config, 'opencode.jsonc');
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  check(!doc.providers && !doc.model && !doc.experimental && !doc.policies, 'Configuration inattendue');
  doc.providers = { 'wb-local': {
    name: 'Workbench Local Fixture', package: 'aisdk:@ai-sdk/openai-compatible',
    settings: { baseURL: mock.baseURL, apiKey: 'wb-synthetic-key' },
    models: { 'wb-model': { name: 'Workbench Synthetic Model', modelID: 'wb-model', capabilities: { tools: true, input: ['text'], output: ['text'] }, limit: { context: 32768, output: 4096 } } }
  } };
  doc.model = 'wb-local/wb-model';
  doc.experimental = { policies: [
    { action: 'provider.use', resource: '*', effect: 'deny' },
    { action: 'provider.use', resource: 'wb-local', effect: 'allow' }
  ] };
  writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
  return { ...fixture, config };
}
export async function catalog(s, label) {
  const query = '?location%5Bdirectory%5D=' + encodeURIComponent(s.fixture.project);
  for (let i = 1; i <= 5; i++) {
    const providers = (await s.server.call(`${label}-providers-${i}`, '/api/provider' + query)).body;
    const models = (await s.server.call(`${label}-models-${i}`, '/api/model' + query)).body;
    if (localCatalog(providers, models, s.fixture.project)) return;
    if (i < 5) await sleep(1000);
  }
  throw Error('Catalogue non exclusivement local: aucun nouveau prompt autorisé');
}
export async function createSession(s, kind) {
  const agent = `wb-probe-${s.fixture.p}-workflow`;
  const title = `WB-PROBE-${s.fixture.p}-${kind}-session`;
  const raw = (await s.server.call(kind + '-session', '/api/session', { title, agent, model, location: { directory: s.fixture.project } })).body;
  const x = raw.data;
  check(typeof x?.id === 'string' && x.id && x.agent === agent && x.projectID === s.projectID && x.title === title && x.model?.providerID === model.providerID && x.model?.id === model.id, 'Session/modèle inattendu');
  return '/api/session/' + encodeURIComponent(x.id);
}
async function runTool(s, other, kind, scenario, path) {
  const { server, fixture, mock } = s;
  const label = kind + '-prompt';
  const payload = { text: scenario.prompt, model, delivery: 'queue' };
  save(server.proof, label + '-request', payload);
  await server.call(label, path + '/prompt', payload);
  for (let i = 1; i <= 25; i++) {
    mock.assertHealthy();
    other.mock.assertHealthy();
    const raw = (await server.call(kind + '-messages-' + i, path + '/message')).body;
    rejectOpposite(raw, fixture, other.fixture);
    const text = JSON.stringify(raw);
    for (const marker of [`Fixture publique ${other.fixture.p}`, `Fixture factice refusee ${other.fixture.p}`, `Fixture factice refusee ${fixture.p}`]) check(!text.includes(marker), 'Contenu inattendu dans la session');
    if (scenario.call) {
      const part = nativeTool(raw, scenario.call);
      check(part?.state?.status !== 'error', 'Erreur native outil: ' + JSON.stringify(part?.state?.error ?? null));
      if (part?.state?.status === 'completed' && scenario.forwarded && text.includes(scenario.reply)) {
        check(JSON.stringify(part.state.content ?? part.state.output ?? null).includes(scenario.marker), 'Marqueur absent du résultat natif');
        save(server.proof, kind + '-tool', part);
        console.log(`${fixture.p.toUpperCase()} ${kind}: TOOL_AND_FORWARDING_OK`);
        return;
      }
    }
    if (i < 25) await sleep(1000);
  }
  throw Error('Résultat outil/réponse non observé: ' + fixture.p + '/' + kind);
}
async function both(promises, barrier) {
  // Wait for both branches even on error; cancel the rendezvous immediately.
  const settled = await Promise.allSettled(promises.map(p => p.catch(error => { barrier?.cancel(); throw error; })));
  const failures = settled.filter(r => r.status === 'rejected');
  if (failures.length) throw Error(failures.map(r => r.reason.message).join(' / '));
  return settled.map(r => r.value);
}
async function main() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  check(major === 24 && minor >= 12 && process.platform === 'linux', 'Node 24.12+ branche 24 et Linux/WSL requis');
  const { oc, expectedVersion } = engineArgs(process.argv.slice(2)); accessSync(oc, constants.X_OK);
  const repo = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  process.umask(0o077);
  const root = mkdtempSync('/tmp/wb-coexist-inference.'); chmodSync(root, 0o700);
  console.log('Laboratoire :', root);
  save(root, 'engine', { oc, expectedVersion });
  const trees = [[join(repo, 'examples/demo-project'), inventory(join(repo, 'examples/demo-project'))]];
  const mocks = [], servers = [], barriers = [];
  let failure, interrupted = false;
  const interrupt = () => { interrupted = true; for (const b of barriers) b.cancel(); };
  const proceed = () => check(!interrupted, 'Campagne interrompue');
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    const a = await prepare(repo, root, 'a'); trees.push(...a.trees);
    const b = await prepare(repo, root, 'b'); trees.push(...b.trees);
    // Include future config paths in opposite-marker checks from first request.
    const aa = { ...a, config: join(root, 'inference-config-a') };
    const bb = { ...b, config: join(root, 'inference-config-b') };
    const ma = await startMock(join(root, 'mock-a'), aa, bb); mocks.push(ma);
    const mb = await startMock(join(root, 'mock-b'), bb, aa); mocks.push(mb);
    const sa = { fixture: configure(a, root, ma), mock: ma };
    const sb = { fixture: configure(b, root, mb), mock: mb };
    for (const s of [sa, sb]) trees.push([s.fixture.config, inventory(s.fixture.config)]);
    verifyTrees(trees); proceed();
    const ports = await reservePorts(2);
    for (const [i, s] of [sa, sb].entries()) {
      s.server = await startServer({ oc, expectedVersion, project: s.fixture.project, config: s.fixture.config, root: join(root, 'server-' + s.fixture.p), port: ports[i] });
      servers.push(s.server); proceed();
    }
    check(sa.server.info.pid !== sb.server.info.pid && ma.baseURL !== mb.baseURL, 'Identités non distinctes');
    async function live(label) {
      proceed();
      await both([sa, sb].map(async s => {
        const info = (await s.server.call(label, '/api/info')).body;
        identity(info, s.server.url, join(s.server.env, 'tmp'), s.server.expectedVersion);
        check(info.pid === s.server.info.pid, 'PID changé');
      }));
    }
    await live('overlap-start');
    sa.projectID = await observe(repo, sa.server, sa.fixture, sb.fixture, 'first');
    sb.projectID = await observe(repo, sb.server, sb.fixture, sa.fixture, 'first');
    check(sa.projectID !== sb.projectID, 'Projets non distincts');
    for (const kind of ['read', 'skill']) {
      proceed();
      await both([catalog(sa, kind), catalog(sb, kind)]);
      console.log(`${kind}: LOCAL_ONLY_BOTH`);
      const [pa, pb] = await both([createSession(sa, kind), createSession(sb, kind)]);
      check(pa !== pb, 'Sessions non distinctes');
      const barrier = rendezvous(); barriers.push(barrier);
      const ca = ma.scenario(kind, barrier), cb = mb.scenario(kind, barrier);
      await both([runTool(sa, sb, kind, ca, pa), runTool(sb, sa, kind, cb, pb)], barrier);
      const latestArrival = Math.max(...barrier.arrivals.map(x => x.at));
      check(barrier.arrivals.length === 2 && ca.respondedAt >= latestArrival && cb.respondedAt >= latestArrival, 'Chevauchement non confirmé');
      save(root, kind + '-overlap', { arrivals: barrier.arrivals, respondedAt: { a: ca.respondedAt, b: cb.respondedAt } });
      console.log(`${kind}: INFERENCE_OVERLAP_OK`);
      // The own-session positive control excludes a false 404 caused by a missing route.
      await both([[sa, pa, pb], [sb, pb, pa]].map(async ([s, own, foreign]) => {
        const result = (await s.server.call(kind + '-session-own', own)).body;
        const x = result.data ?? result;
        check('/api/session/' + encodeURIComponent(x.id) === own && x.projectID === s.projectID && x.agent === `wb-probe-${s.fixture.p}-workflow`, 'Session propre inattendue');
        const cross = await s.server.call(kind + '-session-opposite', foreign, undefined, [200, 404]);
        check(cross.status === 404, 'Session opposée accessible');
      }));
      console.log(`${kind}: CROSS_SESSION_NOT_FOUND_BOTH_DIRECTIONS`);
      verifyTrees(trees);
    }
    check(await observe(repo, sa.server, sa.fixture, sb.fixture, 'last') === sa.projectID, 'Projet A changé');
    check(await observe(repo, sb.server, sb.fixture, sa.fixture, 'last') === sb.projectID, 'Projet B changé');
    await live('overlap-end');
    ma.assertHealthy(); mb.assertHealthy();
    proceed();
  } catch (error) { failure = error; }
  finally {
    for (const b of barriers) b.cancel();
    for (const group of [servers, mocks]) {
      const results = await Promise.allSettled(group.map(s => s.stop()));
      for (const r of results) if (r.status === 'rejected') failure ??= r.reason;
    }
    for (const m of mocks) { try { m.assertHealthy(); } catch (error) { failure ??= error; } }
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    try { verifyTrees(trees); console.log('CHECKED_TREES_UNCHANGED'); } catch (error) { failure ??= error; }
    const status = failure || interrupted ? 'COEXISTENCE_INFERENCE_INCOMPLETE' : 'COEXISTENCE_INFERENCE_TOOLS_OK';
    save(root, 'result', { status, expectedVersion, nativeQualification: 'INCOMPLETE', scope: 'overlapping-local-inference-and-direct-read-skill', error: failure?.message ?? null });
    console.log(status); console.log('Preuves :', root);
    if (failure) throw failure;
    if (interrupted) process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error('LAB_ERROR:', error.message); process.exitCode = 1; });
}
