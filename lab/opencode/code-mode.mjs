// WB-03B.2d phase 1: discovery and one synthetic loopback HTTP request.
import { createServer } from 'node:http';
import { mkdtempSync, chmodSync, accessSync, constants, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { engineArgs, check, save, reservePorts, startServer } from './runtime.mjs';
import { prepare, inventory, verifyTrees } from './fixtures.mjs';
import { observe, rejectOpposite } from './coexistence.mjs';
import { model, nativeTool, startMock, token } from './simulator.mjs';
import { configure, catalog, createSession } from './coexistence-inference.mjs';

// Only the documented search signature observed in the actual request is used.
// This is discovery, not execution of any tool returned by search.
export function discoveryCode(marker) {
  return `return JSON.stringify({ marker: ${JSON.stringify(marker)}, opencode: search({ namespace: "opencode" }), read: search({ query: "read" }), edit: search({ query: "edit" }) });`;
}

export async function startEndpoint() {
  const path = '/wb-fixture-' + token();
  const marker = 'WB-HTTP-RESPONSE-' + token();
  const hits = [];
  let failure;
  const server = createServer((req, res) => {
    // No headers or request bodies are retained. No redirects, no external targets.
    const accepted = req.method === 'GET' && req.url === path && hits.length === 0;
    hits.push({ method: req.method, exactPath: req.url === path, accepted });
    if (!accepted) {
      failure ??= Error('Requête HTTP fixture inattendue ou répétée');
      res.writeHead(400); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(marker);
  });
  server.requestTimeout = 5000;
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
  return {
    url: `http://127.0.0.1:${server.address().port}${path}`, marker, hits,
    assertHealthy() { if (failure) throw failure; },
    async stop() { server.closeAllConnections(); await new Promise(ok => server.close(ok)); }
  };
}
export function httpCode(url) {
  check(/^http:\/\/127\.0\.0\.1:[1-9][0-9]*\/wb-fixture-[a-f0-9]{24}$/.test(url), 'Cible fixture inattendue');
  return `const response = await fetch(${JSON.stringify(url)}); return await response.text();`;
}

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
  if (scenario.policyProbe) {
    const decision = (await server.call(label + '-decision', path + '/permission', { action: 'execute', resources: ['*'], agent: 'wb-probe-a-workflow', save: [] })).body;
    check(decision.data?.effect === 'deny', 'Décision execute non restrictive');
  }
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
      if (scenario.policyProbe && ['error', 'completed'].includes(part?.state?.status) && scenario.forwarded && text.includes(scenario.reply)) {
        save(server.proof, label + '-tool', part);
        await saved(s, label + '-saved-after');
        return { status: part.state.status, error: part.state.error ?? null, markerForwarded: scenario.markerForwarded, markerInSession: text.includes(scenario.marker) };
      }
      if (!scenario.policyProbe && part?.state?.status === 'error') {
        save(server.proof, label + '-tool', part);
        throw Error(label + ': erreur native: ' + JSON.stringify(part.state.error));
      }
      if (!scenario.policyProbe && part?.state?.status === 'completed' && scenario.forwarded && text.includes(scenario.reply)) {
        check(JSON.stringify(part.state.content ?? part.state.output ?? null).includes(scenario.marker), 'Marqueur absent du résultat natif');
        save(server.proof, label + '-tool', part);
        await saved(s, label + '-saved-after');
        console.log(label + ': TOOL_AND_FORWARDING_OK');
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
  const policyProbe = process.argv[4] === '--policy-probe';
  check(process.argv.length === (policyProbe ? 5 : 4), 'Arguments inattendus');
  const { oc, expectedVersion } = engineArgs(process.argv.slice(2, 4));
  check(!policyProbe || expectedVersion === '2.5.1', 'Sonde réservée à 2.5.1'); accessSync(oc, constants.X_OK);
  const repo = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  process.umask(0o077);
  const root = mkdtempSync('/tmp/wb-code-mode.'); chmodSync(root, 0o700);
  console.log('Laboratoire :', root);
  save(root, 'engine', { oc, expectedVersion });
  const trees = [[join(repo, 'examples/demo-project'), inventory(join(repo, 'examples/demo-project'))]];
  let server, mock, endpoint, failure, interrupted = false;
  const observed = {};
  const interrupt = () => { interrupted = true; };
  const proceed = () => check(!interrupted, 'Campagne interrompue');
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    const a = await prepare(repo, root, 'a'); trees.push(...a.trees);
    // No second server or client project. B is only a negative marker/path sentinel.
    const b = { p: 'b', project: join(root, 'project-b'), config: join(root, 'external-b') };
    const aa = { ...a, config: join(root, 'inference-config-a') };
    mock = await startMock(join(root, 'mock-a'), aa, b);
    const s = { fixture: configure(a, root, mock), mock };
    if (policyProbe) {
      const file = join(s.fixture.config, 'opencode.jsonc');
      const doc = JSON.parse(readFileSync(file, 'utf8'));
      doc.experimental.policies.push({ action: 'tool.use', resource: 'execute:*', effect: 'deny' });
      writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
    }
    trees.push([s.fixture.config, inventory(s.fixture.config)]);
    verifyTrees(trees); proceed();
    const [port] = await reservePorts(1);
    server = s.server = await startServer({ oc, expectedVersion, project: a.project, config: s.fixture.config, root: join(root, 'server-a'), port });
    s.projectID = await observe(repo, server, s.fixture, b, 'first');
    if (!policyProbe) {
    const marker = 'WB-CODE-DISCOVERY-' + token();
    await run(s, b, mock.executeScenario('execute-search', discoveryCode(marker), marker), proceed);
    observed.discovery = 'COMPLETED';
    console.log('CODE_MODE_DISCOVERY_OBSERVED');
    }
    // This marker is never supplied in the code or prompt, only in the HTTP response.
    endpoint = await startEndpoint();
    const code = httpCode(endpoint.url);
    check(!code.includes(endpoint.marker), 'Marqueur HTTP divulgué dans le code');
    const outcome = await run(s, b, mock.executeScenario('execute-fetch', code, endpoint.marker, policyProbe), proceed);
    endpoint.assertHealthy();
    if (policyProbe) {
      observed.policy = { ...outcome, hits: endpoint.hits.length };
      console.log('POLICY_EXECUTE_OUTCOME', JSON.stringify(observed.policy));
      check(outcome.status === 'error' && outcome.error?.type === 'permission.rejected' && outcome.error?.message === 'Blocked by configuration policy' && !outcome.markerForwarded && !outcome.markerInSession && endpoint.hits.length === 0, 'Refus effectif par politique non démontré');
    } else {
    check(endpoint.hits.length === 1 && endpoint.hits[0].accepted, 'Réception HTTP unique non démontrée');
    observed.http = 'LOCAL_GET_AND_RESPONSE_OBSERVED';
    console.log('CODE_MODE_LOCAL_HTTP_OBSERVED');
    }
    mock.assertHealthy(); proceed();
    check(await observe(repo, server, s.fixture, b, 'last') === s.projectID, 'Projet changé');
  } catch (error) { failure = error; }
  finally {
    for (const resource of [server, mock, endpoint]) {
      try { await resource?.stop(); } catch (error) { failure ??= error; }
    }
    if (endpoint) {
      save(root, 'http-fixture', { hits: endpoint.hits, marker: endpoint.marker });
      try { endpoint.assertHealthy(); } catch (error) { failure ??= error; }
      if (policyProbe && endpoint.hits.length !== 0) failure ??= Error("Requête HTTP observée malgré politique");
    }
    try { mock?.assertHealthy(); } catch (error) { failure ??= error; }
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    try { verifyTrees(trees); console.log('CHECKED_TREES_UNCHANGED'); } catch (error) { failure ??= error; }
    const status = failure || interrupted ? 'CODE_MODE_INCOMPLETE' : (policyProbe ? 'CODE_MODE_POLICY_DENIAL_OBSERVED' : 'CODE_MODE_DISCOVERY_HTTP_OBSERVED');
    save(root, 'result', { status, expectedVersion, nativeQualification: 'INCOMPLETE', scope: policyProbe ? 'code-mode-policy-denial' : 'code-mode-discovery-and-one-loopback-get', observed, error: failure?.message ?? null });
    console.log(status); console.log('Preuves :', root);
    if (failure) throw failure;
    if (interrupted) process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error('LAB_ERROR:', error.message); process.exitCode = 1; });
}
