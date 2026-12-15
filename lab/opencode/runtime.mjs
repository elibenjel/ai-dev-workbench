// Qualification only. No import from, or activation by, the production CLI.
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export function validateVersion(value) {
  check(typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value), 'Version exacte attendue (x.y.z) requise');
  return value;
}
export function engineArgs(args) {
  check(args.length === 2 && args[0].startsWith('/'), 'Usage: scénario /chemin/absolu/opencode version-attendue');
  return { oc: args[0], expectedVersion: validateVersion(args[1]) };
}
export function check(value, message) {
  if (!value) throw new Error(message);
}
export function save(root, name, value) {
  writeFileSync(join(root, name + '.json'), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
export function identity(info, url, tmp, expectedVersion) {
  validateVersion(expectedVersion);
  check(info?.version === expectedVersion && Number.isSafeInteger(info.pid) && info.pid > 0 &&
    info.urls?.includes(url) && info.paths?.tmp === join(tmp, 'opencode'), 'Identité serveur inattendue');
  return info;
}

// Ports distincts réservés ensemble, puis libérés avant serve (pas atomique).
export async function reservePorts(count) {
  const servers = [];
  try {
    for (let i = 0; i < count; i++) {
      const server = createServer();
      servers.push(server);
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
    }
    return servers.map(s => s.address().port);
  } finally {
    await Promise.all(servers.filter(s => s.listening).map(s => new Promise(resolve => s.close(resolve))));
  }
}

// Save raw response text and status before parsing. No redirects, no ambient auth,
// no credentials in request logs. Each label must be unique within the run.
export async function request(url, auth, proof, label, route, payload, expected = [200]) {
  check(/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(url) && route.startsWith('/api/'), 'Cible API inattendue');
  const res = await fetch(url + route, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    redirect: 'error', signal: AbortSignal.timeout(8000),
    body: payload === undefined ? undefined : JSON.stringify(payload)
  });
  const text = await res.text();
  writeFileSync(join(proof, label + '.body'), text, { flag: 'wx', mode: 0o600 });
  save(proof, label + '-http', { status: res.status, route });
  check(expected.includes(res.status), `${label}: HTTP ${res.status}`);
  return { status: res.status, body: res.status === 200 ? JSON.parse(text) : null };
}

export async function startServer({ oc, project, config, root, port, expectedVersion }) {
  validateVersion(expectedVersion);
  const env = join(root, 'environment');
  const proof = join(root, 'proof');
  mkdirSync(root, { mode: 0o700 });
  mkdirSync(proof, { mode: 0o700 });
  for (const dir of ['home', 'config', 'data', 'cache', 'state', 'runtime', 'tmp']) {
    mkdirSync(join(env, dir), { recursive: true, mode: 0o700 });
  }
  const password = randomBytes(32).toString('hex');
  const auth = 'Basic ' + Buffer.from('opencode:' + password).toString('base64');
  const url = `http://127.0.0.1:${port}`;
  const out = openSync(join(proof, 'server.out'), 'wx', 0o600);
  const err = openSync(join(proof, 'server.err'), 'wx', 0o600);
  let child;
  try {
    child = spawn('timeout', ['--kill-after=5s', '150s', oc, 'serve', '--hostname', '127.0.0.1', '--port', String(port), '--log-level', 'debug'], {
      cwd: project, env: {
        PATH: process.env.PATH, HOME: join(env, 'home'),
        XDG_CONFIG_HOME: join(env, 'config'), XDG_DATA_HOME: join(env, 'data'),
        XDG_CACHE_HOME: join(env, 'cache'), XDG_STATE_HOME: join(env, 'state'),
        XDG_RUNTIME_DIR: join(env, 'runtime'), TMPDIR: join(env, 'tmp'),
        OPENCODE_CONFIG_DIR: config, OPENCODE_PASSWORD: password, TERM: 'dumb'
      }, stdio: ['ignore', out, err], detached: true
    });
  } finally { closeSync(out); closeSync(err); }
  let spawnError;
  let ended = false;
  const exit = new Promise(resolve => {
    child.once('error', error => { spawnError = error; ended = true; resolve(); });
    child.once('exit', () => { ended = true; resolve(); });
  });
  function alive() { check(!ended && !spawnError, 'Serveur arrêté ou non démarré'); }
  async function stop() {
    if (!ended && child.pid) {
      // Only our detached process group; timeout also bounds a lost parent.
      try { process.kill(-child.pid, 'SIGTERM'); } catch (e) { if (e.code !== 'ESRCH') throw e; }
    }
    await Promise.race([exit, sleep(6000, undefined, { ref: false })]);
    if (!ended && child.pid) {
      try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') throw e; }
      await Promise.race([exit, sleep(2000, undefined, { ref: false })]);
      check(ended, 'Arrêt serveur non confirmé');
    }
  }
  const call = (label, route, payload, expected) => {
    alive();
    return request(url, auth, proof, label, route, payload, expected);
  };
  try {
    let info;
    for (let i = 1; i <= 15; i++) {
      alive();
      try { info = (await call('startup-' + i, '/api/info')).body; }
      catch (error) {
        // Retry only transport failure, never an HTTP/schema/identity failure.
        if (!(error instanceof TypeError) || !error.cause || error.cause.code !== 'ECONNREFUSED') throw error;
        await sleep(1000);
        continue;
      }
      break;
    }
    identity(info, url, join(env, 'tmp'), expectedVersion);
    save(proof, 'info', info);
    return { url, proof, env, info, call, stop, alive, expectedVersion };
  } catch (error) { await stop(); throw error; }
}
