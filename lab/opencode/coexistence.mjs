// WB-03B.2c, phase 1: simultaneous private servers, no prompt or tool call.
import { mkdtempSync, chmodSync, accessSync, constants } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import { engineArgs, check, save, identity, reservePorts, startServer } from './runtime.mjs';
import { prepare, cli, inventory, verifyTrees } from './fixtures.mjs';

const nativeIds = ['build', 'general', 'explore', 'compaction', 'title', 'summary', 'plan'];
export function rejectOpposite(value, fixture, opposite) {
  const text = JSON.stringify(value);
  for (const marker of [`wb-probe-${opposite.p}-`, `WB-PROBE-${opposite.p}-`, `wb-denied-${opposite.p}.txt`, opposite.config, opposite.project]) {
    check(!text.includes(marker), `${fixture.p}: marqueur opposé: ${marker}`);
  }
}
export function agentInventory(raw, fixture, opposite) {
  check(raw.location?.directory === fixture.project && Array.isArray(raw.data), 'Contexte/format agents inattendu');
  rejectOpposite(raw, fixture, opposite);
  const expected = [...nativeIds, `wb-probe-${fixture.p}-workflow`, `wb-probe-${fixture.p}-reviewer`];
  const ids = raw.data.map(a => a.id);
  check(new Set(ids).size === ids.length && ids.every(id => expected.includes(id)), 'Agent inattendu ou dupliqué');
  if (!equal(ids.sort(), expected.sort())) return false;
  for (const role of ['workflow', 'reviewer']) {
    const agent = raw.data.find(a => a.id === `wb-probe-${fixture.p}-${role}`);
    check(JSON.stringify(agent).includes(`WB-PROBE-${fixture.p}-${role}`), 'Marqueur de prompt absent');
  }
  return true;
}
export function skillInventory(raw, fixture, opposite, expectedVersion = '2.0.15') {
  check(raw.location?.directory === fixture.project && Array.isArray(raw.data), 'Contexte/format skills inattendu');
  rejectOpposite(raw, fixture, opposite);
  const id = `wb-probe-${fixture.p}-skill`;
  check(['2.0.15', '2.5.1'].includes(expectedVersion), 'Version skills non qualifiée');
  const expected = ['opencode', 'report', ...(expectedVersion === '2.5.1' ? ['browser'] : []), id].sort();
  const ids = raw.data.map(s => s.id);
  const unexpectedIds = ids.filter(s => !expected.includes(s));
  const duplicateIds = ids.filter((s, i) => ids.indexOf(s) !== i);
  const missingIds = expected.filter(s => !ids.includes(s));
  check(!unexpectedIds.length && !duplicateIds.length, 'Inventaire skills: ' + JSON.stringify({ unexpectedIds, duplicateIds, missingIds }));
  if (expectedVersion === '2.5.1') {
    for (const item of raw.data.filter(s => s.id !== id)) {
      check(item.path === `skill://${item.id}/SKILL.md`, 'Source skill natif différente: ' + item.id);
    }
  }
  if (!equal(ids.sort(), expected)) return false;
  const skill = raw.data.find(s => s.id === id);
  check(skill.path === join(fixture.config, 'skills', id, 'SKILL.md'), 'Source skill différente');
  check(typeof skill.content === 'string' && skill.content.includes(`WB-PROBE-${fixture.p}-SKILL`), 'Marqueur skill absent');
  return true;
}
async function ready(server, label, route, validate, max) {
  for (let i = 1; i <= max; i++) {
    const raw = (await server.call(`${label}-${i}`, route)).body;
    if (validate(raw)) return raw;
    if (i < max) await sleep(2000);
  }
  throw Error('Inventaire non disponible: ' + label);
}
export async function observe(repo, server, fixture, opposite, label) {
  const p = fixture.p;
  const query = '?location%5Bdirectory%5D=' + encodeURIComponent(fixture.project);
  const location = (await server.call(label + '-location', '/api/location' + query)).body;
  check(location.directory === fixture.project && typeof location.project?.id === 'string' && location.project.id.length > 0, 'Contexte projet inattendu');
  rejectOpposite(location, fixture, opposite);
  const agents = await ready(server, label + '-agents', '/api/agent' + query, x => agentInventory(x, fixture, opposite), 10);
  save(server.proof, label + '-agents', agents.data);
  cli(repo, server.proof, label + '-compare', ['compare', '--snapshot', join(fixture.profile, 'reference'), '--runtime', join(server.proof, label + '-agents.json'), '--home', join(server.env, 'home'), '--engine-version', server.expectedVersion], server.expectedVersion === '2.5.1' ? 'PROJECT_BLOCK_AND_POSTFIX_MATCH' : 'PROJECT_SUFFIX_MATCH');
  await ready(server, label + '-skills', '/api/skill' + query, x => skillInventory(x, fixture, opposite, server.expectedVersion), 5);
  const config = (await server.call(label + '-config', '/api/config' + query)).body;
  check(JSON.stringify(config).includes(fixture.config), 'Configuration externe non visible');
  rejectOpposite(config, fixture, opposite);
  console.log(`${p.toUpperCase()} ${label}: INVENTORIES_AND_SUFFIX_OK`);
  return location.project.id;
}
function sessionRoute(id) { return '/api/session/' + encodeURIComponent(id); }
function validateSession(raw, fixture, projectID, title, id) {
  // POST has the data envelope on 2.0.15; GET is a new observation.
  const s = raw?.data ?? raw;
  check(typeof s?.id === 'string' && s.id.length > 0 && (id === undefined || s.id === id) && s.agent === `wb-probe-${fixture.p}-workflow` && s.projectID === projectID && s.title === title, 'Session inattendue');
  return s.id;
}
async function session(server, fixture, projectID) {
  const title = `WB-PROBE-${fixture.p}-SESSION`;
  const agent = `wb-probe-${fixture.p}-workflow`;
  const saved = async label => {
    const raw = (await server.call(label, '/api/permission/saved?projectID=' + encodeURIComponent(projectID))).body;
    const rules = Array.isArray(raw) ? raw : raw.data;
    check(Array.isArray(rules) && rules.length === 0, 'Approbations persistantes inattendues');
  };
  await saved('saved-before');
  const created = (await server.call('session-create', '/api/session', { title, agent, location: { directory: fixture.project } })).body;
  const id = validateSession(created, fixture, projectID, title);
  for (const [label, resource, effect] of [
    ['read-allowed', 'wb-allowed.txt', 'allow'],
    ['read-own-denied', `wb-denied-${fixture.p}.txt`, 'deny']
  ]) {
    const payload = { action: 'read', resources: [resource], agent, save: [] };
    save(server.proof, label + '-request', payload);
    const result = (await server.call(label, sessionRoute(id) + '/permission', payload)).body;
    check(result.data?.effect === effect, `Décision ${label} inattendue`);
  }
  await saved('saved-after');
  const own = (await server.call('session-own', sessionRoute(id))).body;
  validateSession(own, fixture, projectID, title, id);
  console.log(`${fixture.p.toUpperCase()}: OWN_SESSION_AND_PERMISSIONS_OK`);
  return { id, title };
}
async function main() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  check(major === 24 && minor >= 12, 'Node 24.12+ (branche 24) requis');
  check(process.platform === 'linux', 'Protocole qualifiable sous Linux/WSL uniquement');
  const { oc, expectedVersion } = engineArgs(process.argv.slice(2));
  accessSync(oc, constants.X_OK);
  const repo = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  // Refuse to place outputs in repo or use pre-existing data/client profiles.
  process.umask(0o077);
  const root = mkdtempSync('/tmp/wb-coexist.');
  chmodSync(root, 0o700);
  console.log('Laboratoire :', root);
  save(root, 'engine', { oc, expectedVersion });
  const running = [];
  const trees = [[join(repo, 'examples/demo-project'), inventory(join(repo, 'examples/demo-project'))]];
  let failure;
  const cleanup = async () => { await Promise.all(running.map(s => s.stop())); };
  let interrupted = false;
  const interrupt = () => { interrupted = true; process.exitCode = 1; };
  const continueRun = () => check(!interrupted, 'Campagne interrompue');
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    const a = await prepare(repo, root, 'a'); trees.push(...a.trees);
    const b = await prepare(repo, root, 'b'); trees.push(...b.trees);
    verifyTrees(trees);
    continueRun();
    const ports = await reservePorts(2);
    const sa = await startServer({ oc, expectedVersion, project: a.project, config: a.config, root: join(root, 'server-a'), port: ports[0] });
    running.push(sa);
    continueRun();
    const sb = await startServer({ oc, expectedVersion, project: b.project, config: b.config, root: join(root, 'server-b'), port: ports[1] });
    running.push(sb);
    continueRun();
    check(sa.info.pid !== sb.info.pid && sa.url !== sb.url, 'Serveurs non distincts');
    // Both servers are alive before and after the interleaved observations.
    const live = async label => {
      continueRun();
      for (const s of [sa, sb]) {
        const info = (await s.call(label, '/api/info')).body;
        identity(info, s.url, join(s.env, 'tmp'), s.expectedVersion);
        check(info.pid === s.info.pid, 'PID serveur changé');
      }
    };
    await live('overlap-start');
    const aid = await observe(repo, sa, a, b, 'first');
    continueRun();
    const bid = await observe(repo, sb, b, a, 'first');
    check(aid !== bid, 'Identifiants projet identiques');
    continueRun();
    const sA = await session(sa, a, aid);
    continueRun();
    const sB = await session(sb, b, bid);
    check(sA.id !== sB.id, 'Identifiants de session identiques');
    // Only read metadata of the other synthetic session, using each server's own auth.
    // A positive own-session control above prevents accepting a nonexistent route as isolation.
    continueRun();
    for (const [s, oppositeSession] of [[sa, sB], [sb, sA]]) {
      const cross = await s.call('session-opposite', sessionRoute(oppositeSession.id), undefined, [200, 404]);
      check(cross.status === 404, 'Session opposée accessible (HTTP 200)');
    }
    console.log('CROSS_SESSION_NOT_FOUND_BOTH_DIRECTIONS');
    continueRun();
    check(await observe(repo, sa, a, b, 'last') === aid, 'Projet A changé');
    continueRun();
    check(await observe(repo, sb, b, a, 'last') === bid, 'Projet B changé');
    await live('overlap-end');
    console.log('SERVER_OVERLAP_OK');
  } catch (error) { failure = error; }
  finally {
    try { await cleanup(); } catch (error) { failure ??= error; }
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    try { verifyTrees(trees); console.log('CHECKED_TREES_UNCHANGED'); } catch (error) { failure ??= error; }
    const status = failure || process.exitCode ? 'COEXISTENCE_INCOMPLETE' : 'COEXISTENCE_INVENTORIES_SESSIONS_OK';
    save(root, 'result', { status, expectedVersion, nativeQualification: 'INCOMPLETE', scope: 'inventories-and-sessions-no-inference', error: failure?.message ?? null });
    console.log(status);
    console.log('Preuves :', root);
    if (failure) throw failure;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error('LAB_ERROR:', error.message); process.exitCode = 1; });
}
