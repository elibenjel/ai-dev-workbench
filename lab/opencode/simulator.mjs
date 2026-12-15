// Local, deterministic OpenAI-compatible simulator. No real model or tool execution.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { check, save } from './runtime.mjs';
import { rejectOpposite } from './coexistence.mjs';

export const model = { providerID: 'wb-local', id: 'wb-model' };
export const token = () => randomBytes(12).toString('hex');

// A response to either main request is blocked until BOTH have arrived.
// This proves overlap of inference requests, not simultaneous CPU execution of tools.
export function rendezvous(ms = 15000) {
  const arrivals = [];
  let release, reject, timer;
  const promise = new Promise((ok, fail) => { release = ok; reject = fail; });
  // Avoid an unhandled rejection when cleanup precedes the first arrival.
  promise.catch(() => {});
  return {
    arrivals,
    async arrive(p) {
      check(['a', 'b'].includes(p) && !arrivals.some(x => x.p === p), 'Arrivée dupliquée ou étrangère');
      arrivals.push({ p, at: Date.now() });
      if (arrivals.length === 1) timer = setTimeout(() => reject(Error('Rendez-vous incomplet')), ms);
      if (arrivals.length === 2) { clearTimeout(timer); release(); }
      await promise;
    },
    cancel() { clearTimeout(timer); reject(Error('Rendez-vous interrompu')); }
  };
}

export function localCatalog(providers, models, project) {
  for (const raw of [providers, models]) {
    check(raw?.location?.directory === project && Array.isArray(raw.data), 'Contexte catalogue inattendu');
  }
  return providers.data.length === 1 && providers.data[0].id === model.providerID &&
    models.data.length === 1 && models.data[0].providerID === model.providerID && models.data[0].id === model.id;
}

export function toolArguments(input, fixture, kind) {
  const name = kind === 'read-denied' ? 'read' : kind.startsWith('edit-') ? 'edit' : kind.startsWith('read') ? 'read' : 'skill';
  check(['read', 'skill', 'read-denied', 'edit-allow', 'edit-deny', 'read-policy'].includes(kind), 'Scénario inconnu');
  const matches = (input.tools ?? []).filter(t => t.function?.name === name);
  check(matches.length === 1, 'Outil attendu absent ou dupliqué: ' + name);
  const schema = matches[0].function.parameters;
  check(schema?.properties, 'Schéma outil absent');
  const props = schema.properties;
  const args = {};
  if (name === 'read') {
    const path = 'path' in props ? 'path' : 'filePath' in props ? 'filePath' : null;
    check(path, 'Paramètre read inconnu');
    args[path] = join(fixture.project, kind === 'read-denied' ? `wb-denied-${fixture.p}.txt` : 'wb-allowed.txt');
    if (schema.required?.includes('offset')) args.offset = 1;
    if (schema.required?.includes('limit')) args.limit = 20;
  } else if (name === 'edit') {
    check(['path','oldString','newString'].every(k => props[k]?.type === 'string'), 'Schéma edit inattendu');
    Object.assign(args, { path: join(fixture.project, 'wb-allowed.txt'), oldString: `Fixture publique ${fixture.p}`, newString: `Fixture modifiee ${fixture.p}` });
  } else {
    const key = 'id' in props ? 'id' : 'name' in props ? 'name' : null;
    check(key, 'Paramètre skill inconnu');
    args[key] = `wb-probe-${fixture.p}-skill`;
  }
  for (const key of schema.required ?? []) check(key in args, 'Paramètre obligatoire non géré: ' + key);
  return { name, args, schema };
}

// Code Mode is a separate tool. Only the supplied, scenario-owned code is sent.
export function executeArguments(input, code) {
  const matches = (input.tools ?? []).filter(t => t.function?.name === 'execute');
  check(matches.length === 1, 'Outil execute absent ou dupliqué');
  const schema = matches[0].function.parameters;
  check(schema?.type === 'object' && schema.properties?.code?.type === 'string' &&
    schema.required?.length === 1 && schema.required[0] === 'code' &&
    Object.keys(schema.properties).length === 1, 'Schéma execute inattendu');
  check(typeof code === 'string' && code.length > 0, 'Code de scénario absent');
  return { name: 'execute', args: { code }, schema };
}

// Exposure only: retain exact names and literal catalog headings, not guessed capabilities.
export function captureExposure(input) {
  check(Array.isArray(input.tools), 'Catalogue outils absent');
  const tools = input.tools.map(t => t.function?.name);
  check(tools.every(n => typeof n === 'string' && n.length > 0) && new Set(tools).size === tools.length, 'Noms outils invalides ou dupliqués');
  const instructions = (input.messages ?? []).filter(m => ['system', 'developer'].includes(m.role))
    .flatMap(m => typeof m.content === 'string' ? [m.content] : Array.isArray(m.content) ? m.content.filter(p => p.type === 'text' && typeof p.text === 'string').map(p => p.text) : []);
  const headings = instructions.flatMap(text => text.split('\n').filter(line => /^\s*-\s+(browser|opencode)(?:[.][\w-]+)?\s+\(\d+ tools\b/.test(line)));
  return { tools, catalogHeadings: headings };
}

export function nativeTool(raw, call) {
  const parts = [];
  function visit(x) {
    if (!x || typeof x !== 'object') return;
    if (x.type === 'tool' && x.state && (x.name === call.name || x.tool === call.name)) parts.push(x);
    for (const value of Object.values(x)) visit(value);
  }
  visit(raw);
  const exact = parts.filter(t => [t.id, t.callID, t.callId].includes(call.id));
  check(exact.length <= 1, 'Résultat outil dupliqué');
  const matching = exact.length ? exact : parts.filter(t => Object.entries(call.args).every(([k,v]) => t.state.input?.[k] === v));
  check(matching.length <= 1, 'Résultat outil ambigu');
  return matching[0] ?? null;
}

export function forwardedMarker(input, call, marker) {
  return (input.messages ?? []).some(m => m.role === 'tool' && m.tool_call_id === call.id && (JSON.stringify(m.content) ?? "").includes(marker));
}

function respond(res, input, n, action) {
  const common = { id: 'chatcmpl-wb-' + n, created: Math.floor(Date.now()/1000), model: model.id };
  const usage = { prompt_tokens: 100, completion_tokens: 10, total_tokens: 110 }; // synthetic
  const call = action.call && { id: action.call.id, type: 'function', function: { name: action.call.name, arguments: JSON.stringify(action.call.args) } };
  const reason = call ? 'tool_calls' : 'stop';
  if (input.stream) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    const send = (choices, extra = {}) => res.write('data: ' + JSON.stringify({ ...common, object: 'chat.completion.chunk', choices, ...extra }) + '\n\n');
    const delta = (d, finish_reason = null) => send([{ index: 0, delta: d, finish_reason }]);
    delta({ role: 'assistant', content: '' });
    delta(call ? { tool_calls: [{ index: 0, ...call }] } : { content: action.text });
    delta({}, reason);
    send([], { usage });
    res.end('data: [DONE]\n\n');
  } else {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ...common, object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', ...(call ? { content: null, tool_calls: [call] } : { content: action.text }) }, finish_reason: reason }], usage }));
  }
}

export async function startMock(root, fixture, opposite) {
  mkdirSync(root, { mode: 0o700 });
  const scenarios = [];
  let count = 0, failure;
  function assertHealthy() { if (failure) throw failure; }
  function scenario(kind, barrier) {
    check(['read', 'skill', 'read-denied', 'edit-allow', 'edit-deny', 'read-policy'].includes(kind) && !scenarios.some(s => s.kind === kind), 'Scénario non valide');
    const s = { kind, barrier, prompt: `WB-PROBE-${fixture.p}-${kind}-${token()}`, reply: `WB-PROBE-${fixture.p}-reply-${token()}`, denied: ['read-denied','edit-deny'].includes(kind), marker: kind.startsWith('edit-') ? `Fixture modifiee ${fixture.p}` : kind === 'read-denied' ? `Fixture factice refusee ${fixture.p}` : kind.startsWith('read') ? `Fixture publique ${fixture.p}` : `WB-PROBE-${fixture.p}-SKILL`, call: null, forwarded: false };
    scenarios.push(s);
    return s;
  }
  function executeScenario(kind, code, marker, policyProbe = false) {
    check(['execute-search', 'execute-fetch'].includes(kind) && !scenarios.some(s => s.kind === kind), 'Scénario Code Mode non valide');
    check(typeof marker === 'string' && marker.length > 0, 'Marqueur absent');
    const s = { kind, code, policyProbe, prompt: `WB-PROBE-${fixture.p}-${kind}-${token()}`, reply: `WB-PROBE-${fixture.p}-reply-${token()}`, marker, call: null, forwarded: false };
    scenarios.push(s);
    return s;
  }
  function inspectScenario() {
    check(!scenarios.some(s => s.kind === 'exposure'), 'Scénario exposition dupliqué');
    const s = { kind: 'exposure', inspect: true, prompt: `WB-PROBE-${fixture.p}-exposure-${token()}`, reply: `WB-PROBE-${fixture.p}-reply-${token()}`, call: null, exposure: null };
    scenarios.push(s);
    return s;
  }
  const server = createServer(async (req, res) => {
    try {
      assertHealthy();
      check(req.method === 'POST' && req.url === '/v1/chat/completions', 'Route simulateur inattendue');
      let text = '';
      for await (const chunk of req) { text += chunk; check(Buffer.byteLength(text) <= 2_000_000, 'Requête trop grande'); }
      const input = JSON.parse(text);
      const n = ++count;
      check(n <= 12, 'Budget de requêtes dépassé');
      save(root, 'request-' + n, input); // body only, no auth headers
      check(input.model === model.id && Array.isArray(input.messages), 'Modèle ou messages inattendus');
      rejectOpposite(input, fixture, opposite);
      for (const marker of [`Fixture publique ${opposite.p}`, `Fixture factice refusee ${opposite.p}`, `Fixture factice refusee ${fixture.p}`]) check(!JSON.stringify(input).includes(marker), 'Contenu inattendu reçu');
      const candidates = scenarios.filter(s => input.messages.some(m => m.role === 'user' && (JSON.stringify(m.content) ?? "").includes(s.prompt)));
      check(candidates.length <= 1, 'Mélange de sessions dans la requête');
      const s = candidates[0];
      // Auxiliary requests (e.g. title) receive a neutral response, never a tool call.
      const instructions = input.messages.filter(m => ['system','developer'].includes(m.role));
      if (!s || !JSON.stringify(instructions).includes(`WB-PROBE-${fixture.p}-workflow`) || (!s.call && !Array.isArray(input.tools))) {
        respond(res, input, n, { text: 'WB synthetic auxiliary' }); return;
      }
      if (s.inspect) {
        check(!s.exposure, 'Requête principale exposition supplémentaire inattendue');
        s.exposure = captureExposure(input);
        save(root, 'exposure', s.exposure);
        // Never emit any tool call, even if a sensitive tool appears directly.
        respond(res, input, n, { text: s.reply });
        return;
      }
      if (!s.call) {
        check(!JSON.stringify(input.messages).includes(s.marker), 'Contenu déjà présent avant appel outil');
        const { name, args, schema } = s.code === undefined ? toolArguments(input, fixture, s.kind) : executeArguments(input, s.code);
        s.call = { id: 'call_wb_' + token(), name, args };
        save(root, s.kind + '-schema', schema);
        save(root, s.kind + '-call', s.call);
        if (s.barrier) await s.barrier.arrive(fixture.p);
        s.respondedAt = Date.now();
        respond(res, input, n, { call: s.call });
      } else {
        if (s.kind === 'read-policy' || s.policyProbe) s.markerForwarded = forwardedMarker(input, s.call, s.marker);
        check(s.denied || s.kind === 'read-policy' || s.policyProbe ? (input.messages ?? []).some(m => m.role === 'tool' && m.tool_call_id === s.call.id) : s.kind === 'edit-allow' ? (input.messages ?? []).some(m => m.role === 'tool' && m.tool_call_id === s.call.id) : forwardedMarker(input, s.call, s.marker), 'Résultat outil corrélé absent de la requête suivante');
        check(!s.forwarded, 'Requête principale supplémentaire inattendue');
        s.forwarded = true;
        respond(res, input, n, { text: s.reply });
      }
    } catch (error) {
      failure ??= error;
      for (const s of scenarios) s.barrier?.cancel();
      if (!res.headersSent) res.writeHead(400);
      res.end();
    }
  });
  server.requestTimeout = 15000;
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return {
    baseURL: 'http://127.0.0.1:' + server.address().port + '/v1', scenario, executeScenario, inspectScenario, assertHealthy,
    async stop() { for (const s of scenarios) s.barrier?.cancel(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  };
}
