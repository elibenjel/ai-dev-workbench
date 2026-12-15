// Qualification only: controlled local/external configuration collisions, no inference.
import { mkdtempSync, mkdirSync, chmodSync, cpSync, readFileSync, writeFileSync, accessSync, constants } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { isDeepStrictEqual as equal } from 'node:util';
import { engineArgs, check, save, reservePorts, startServer, identity } from './runtime.mjs';
import { inventory, verifyTrees, prepare, checkAncestors } from './fixtures.mjs';

const nativeAgents = ['build', 'general', 'explore', 'compaction', 'title', 'summary', 'plan'];
const nativeSkills = ['opencode', 'report'];
const sharedAgent = 'wb-layer-shared-agent';
const sharedSkill = 'wb-layer-shared-skill';
const conflict = 'wb-layer-conflict.txt';
const targets = ['wb-allowed.txt', 'wb-layer-external-only.txt', 'wb-layer-local-only.txt', conflict];
const sidesFor = mode => ({ external: ['external'], local: ['local'], mixed: ['external', 'local'] })[mode];
const profileFor = side => side === 'external' ? 'a' : 'b';
const marker = (side, kind) => `WB-LAYER-${side.toUpperCase()}-${kind.toUpperCase()}`;
const rule = (resource, effect) => ({ action: 'read', resource, effect });

export function installLayer(configFile, assets, side) {
  check(['external', 'local'].includes(side), 'Couche inconnue');
  const doc = JSON.parse(readFileSync(configFile, 'utf8'));
  check(Array.isArray(doc.permissions), 'Configuration synthétique inattendue');
  doc.permissions.push(rule(`wb-layer-${side}-only.txt`, 'deny'), rule(conflict, side === 'local' ? 'deny' : 'allow'));
  writeFileSync(configFile, JSON.stringify(doc, null, 2) + '\n');
  writeFileSync(join(assets, 'agents', sharedAgent + '.md'), `---\ndescription: Synthetic layer collision agent\nmode: primary\n---\n${marker(side, 'agent')}\n`, { flag: 'wx' });
  const skillDir = join(assets, 'skills', sharedSkill);
  mkdirSync(skillDir);
  writeFileSync(join(skillDir, 'SKILL.md'), `---\nname: ${sharedSkill}\ndescription: Synthetic layer collision skill\n---\n${marker(side, 'skill')}\n`, { flag: 'wx' });
}

// Only a subset of the expected IDs may be transient. Never accept unknown IDs
// or duplicates, and never turn a missing layer into an observed success.
export function registry(raw, context, mode, kind, expectedVersion = '2.0.15') {
  check(['2.0.15', '2.5.1'].includes(expectedVersion), 'Version inventaire non qualifiée');
  const sides = sidesFor(mode);
  check(sides && ['agent', 'skill'].includes(kind), 'Mode d’inventaire invalide');
  check(raw.location?.directory === context.project && Array.isArray(raw.data), 'Contexte ou format inattendu');
  const shared = kind === 'agent' ? sharedAgent : sharedSkill;
  const idsFor = side => kind === 'agent'
    ? ['workflow', 'reviewer'].map(role => `wb-probe-${profileFor(side)}-${role}`)
    : [`wb-probe-${profileFor(side)}-skill`];
  const expected = [...(kind === 'agent' ? nativeAgents : [...nativeSkills, ...(expectedVersion === '2.5.1' ? ['browser'] : [])]), shared, ...sides.flatMap(idsFor)];
  const ids = raw.data.map(x => x.id);
  const unexpectedIds = ids.filter(id => !expected.includes(id));
  const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  const missingIds = expected.filter(id => !ids.includes(id));
  check(!unexpectedIds.length && !duplicateIds.length, 'Inventaire couches: ' + JSON.stringify({ unexpectedIds, duplicateIds, missingIds }));
  if (kind === 'skill' && expectedVersion === '2.5.1') {
    for (const item of raw.data.filter(x => [...nativeSkills, 'browser'].includes(x.id))) {
      check(item.path === `skill://${item.id}/SKILL.md`, 'Source skill natif différente: ' + item.id);
    }
  }
  for (const side of ['external', 'local'].filter(s => !sides.includes(s))) {
    const text = JSON.stringify(raw);
    check(!text.includes(marker(side, kind)) && !text.includes(`WB-PROBE-${profileFor(side)}-`), 'Marqueur de couche inactive');
  }
  if (!equal([...ids].sort(), expected.sort())) return null;
  for (const side of sides) {
    const p = profileFor(side);
    for (const id of idsFor(side)) {
      const item = raw.data.find(x => x.id === id);
      if (kind === 'agent') {
        const role = id.endsWith('reviewer') ? 'reviewer' : 'workflow';
        check(JSON.stringify(item).includes(`WB-PROBE-${p}-${role}`), 'Marqueur agent distinct absent');
        check(item.mode === (role === 'reviewer' ? 'subagent' : 'primary'), 'Mode agent distinct inattendu');
        if (role === 'reviewer') check(equal(item.model, { id: 'reviewer', providerID: 'example' }), 'Modèle épinglé inattendu');
      } else {
        check(item.path === join(context.assets[side], 'skills', id, 'SKILL.md'), 'Source skill distinct inattendue');
        check(typeof item.content === 'string' && item.content.includes(`WB-PROBE-${p}-SKILL`), 'Marqueur skill distinct absent');
      }
    }
  }
  const item = raw.data.find(x => x.id === shared);
  if (kind === 'agent') check(item.mode === 'primary', 'Mode agent en collision inattendu');
  const text = kind === 'skill' ? item.content : JSON.stringify(item);
  check(typeof text === 'string', 'Contenu collision absent');
  const observed = sides.filter(side => text.includes(marker(side, kind)));
  check(observed.length > 0, 'Aucun marqueur de collision reconnu');
  if (kind === 'skill') {
    const source = sides.find(side => item.path === join(context.assets[side], 'skills', shared, 'SKILL.md'));
    check(source && equal(observed, [source]), 'Source/contenu du skill en collision incohérents');
  }
  return { ids, collision: observed.join('+'), ...(kind === 'skill' ? { path: item.path } : {}) };
}

// Preserve the ordered native read rules relevant to these exact synthetic names.
// This is an observation of the export, not a generic glob evaluator.
export function relevantRules(agents, resource) {
  const build = agents.data.find(x => x.id === 'build');
  check(Array.isArray(build?.permissions), 'Permissions build absentes');
  return build.permissions.filter(r => ['*', 'read'].includes(r.action) && ['*', resource].includes(r.resource));
}
export function decision(raw) {
  const effect = raw?.data?.effect;
  check(['allow', 'deny', 'ask'].includes(effect), 'Décision non reconnue');
  return effect;
}
async function ready(server, context, mode, kind) {
  const query = '?location%5Bdirectory%5D=' + encodeURIComponent(context.project);
  for (let i = 1; i <= 10; i++) {
    const raw = (await server.call(`${kind}-${i}`, `/api/${kind}` + query)).body;
    const result = registry(raw, context, mode, kind, server.expectedVersion);
    if (result) return { raw, result };
    if (i < 10) await sleep(2000);
  }
  throw Error(`${mode}: inventaire ${kind} incomplet, couches non qualifiées`);
}
async function observe(server, context, mode) {
  const query = '?location%5Bdirectory%5D=' + encodeURIComponent(context.project);
  const location = (await server.call('location', '/api/location' + query)).body;
  check(location.directory === context.project && typeof location.project?.id === 'string' && location.project.id, 'Contexte projet inattendu');
  const agents = await ready(server, context, mode, 'agent');
  const skills = await ready(server, context, mode, 'skill');
  const config = (await server.call('config', '/api/config' + query)).body;
  check(Array.isArray(config), 'Structure sources config inattendue');
  const sources = JSON.stringify(config);
  const sourceVisibility = { external: sources.includes(context.external), local: sources.includes(context.localFile) };
  // The exact source representation is recorded; registry and permission evidence are separate.
  const projectID = location.project.id;
  const saved = async label => {
    const x = (await server.call(label, '/api/permission/saved?projectID=' + encodeURIComponent(projectID))).body;
    const rules = Array.isArray(x) ? x : x.data;
    check(Array.isArray(rules) && rules.length === 0, 'Approbations persistantes inattendues');
  };
  await saved('saved-before');
  const agent = 'build', title = 'WB-LAYER-' + mode;
  const payload = { title, agent, location: { directory: context.project } };
  save(server.proof, 'session-request', payload);
  const session = (await server.call('session', '/api/session', payload)).body.data;
  check(typeof session?.id === 'string' && session.id && session.agent === agent && session.projectID === projectID && session.title === title, 'Session inattendue');
  const decisions = {};
  for (const resource of targets) {
    const payload = { action: 'read', resources: [resource], agent, save: [] };
    const label = 'permission-' + resource;
    save(server.proof, label + '-request', payload);
    const effect = decision((await server.call(label, '/api/session/' + encodeURIComponent(session.id) + '/permission', payload)).body);
    decisions[resource] = { effect, orderedRules: relevantRules(agents.raw, resource) };
  }
  await saved('saved-after');
  const after = (await server.call('identity-final', '/api/info')).body;
  identity(after, server.url, join(server.env, 'tmp'), server.expectedVersion);
  check(after.pid === server.info.pid, 'PID changé');
  const result = { mode, projectID, agents: agents.result, skills: skills.result, sourceVisibility, decisions };
  save(server.proof, 'observation', result);
  console.log(mode, JSON.stringify({ agentCollision: result.agents.collision, skillCollision: result.skills.collision, sourceVisibility, decisions: Object.fromEntries(Object.entries(decisions).map(([k, v]) => [k, v.effect])) }));
  return result;
}
export function validateControl(result, mode) {
  check(['external', 'local'].includes(mode), 'Témoin inconnu');
  const expected = ['allow', mode === 'external' ? 'deny' : 'allow', mode === 'local' ? 'deny' : 'allow', mode === 'local' ? 'deny' : 'allow'];
  for (const [i, resource] of targets.entries()) check(result.decisions[resource]?.effect === expected[i], 'Témoin divergent: ' + mode + '/' + resource);
}
async function main() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  check(major === 24 && minor >= 12 && process.platform === 'linux', 'Node 24.12+ branche 24 et Linux/WSL requis');
  const { oc, expectedVersion } = engineArgs(process.argv.slice(2)); accessSync(oc, constants.X_OK);
  const repo = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  process.umask(0o077);
  const root = mkdtempSync('/tmp/wb-layers.'); chmodSync(root, 0o700);
  console.log('Laboratoire :', root);
  save(root, 'engine', { oc, expectedVersion });
  const trees = [[join(repo, 'examples/demo-project'), inventory(join(repo, 'examples/demo-project'))]];
  const results = [];
  let failure, interrupted = false;
  const interrupt = () => { interrupted = true; };
  const proceed = () => check(!interrupted, 'Campagne interrompue');
  process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
  try {
    const a = await prepare(repo, root, 'a'); trees.push(...a.trees);
    const b = await prepare(repo, root, 'b'); trees.push(...b.trees);
    const external = join(root, 'layer-external'), empty = join(root, 'layer-empty');
    const plain = join(root, 'layer-project-plain'), local = join(root, 'layer-project-local');
    cpSync(a.config, external, { recursive: true, force: false, errorOnExist: true });
    mkdirSync(empty); mkdirSync(plain); mkdirSync(local);
    checkAncestors(plain); checkAncestors(local);
    const localAssets = join(local, '.opencode'), localFile = join(local, 'opencode.jsonc');
    mkdirSync(localAssets);
    for (const name of ['agents', 'skills']) cpSync(join(b.config, name), join(localAssets, name), { recursive: true, force: false, errorOnExist: true });
    cpSync(join(b.config, 'opencode.jsonc'), localFile, { force: false, errorOnExist: true });
    installLayer(join(external, 'opencode.jsonc'), external, 'external');
    installLayer(localFile, localAssets, 'local');
    for (const project of [plain, local]) for (const target of targets) writeFileSync(join(project, target), 'Synthetic layer fixture: ' + target + '\n', { flag: 'wx' });
    for (const dir of [external, empty, plain, local]) trees.push([dir, inventory(dir)]);
    save(root, 'trees-before', trees);
    for (const mode of ['external', 'local', 'mixed']) {
      proceed(); verifyTrees(trees);
      const project = mode === 'external' ? plain : local;
      const context = { project, external, localFile, assets: { external, local: localAssets } };
      const [port] = await reservePorts(1);
      const server = await startServer({ oc, expectedVersion, project, config: mode === 'local' ? empty : external, root: join(root, 'server-' + mode), port });
      try {
        const result = await observe(server, context, mode);
        results.push(result);
        if (mode !== 'mixed') validateControl(result, mode);
      } finally { await server.stop(); }
      proceed(); verifyTrees(trees);
    }
    check(results[1].projectID === results[2].projectID, 'Projet local différent entre témoin et mixte');
    console.log('LAYER_CONTROLS_AND_COLLISIONS_OBSERVED');
  } catch (error) { failure = error; }
  finally {
    process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
    try { verifyTrees(trees); console.log('CHECKED_TREES_UNCHANGED'); } catch (error) { failure ??= error; }
    const status = failure ? 'LAYERS_INCOMPLETE' : 'LAYERS_OBSERVED';
    save(root, 'result', { status, expectedVersion, nativeQualification: 'INCOMPLETE', scope: 'local-external-discovery-and-read-decisions-no-inference', observations: results, error: failure?.message ?? null });
    console.log(status); console.log('Preuves :', root);
    if (failure) throw failure;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error('LAB_ERROR:', error.message); process.exitCode = 1; });
}
