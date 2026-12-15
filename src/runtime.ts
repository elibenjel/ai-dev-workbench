import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fail, identifier, json, object, permissions } from './formats.ts';
import type { Permission } from './formats.ts';
import { sha256 } from './files.ts';
import { expectedRules } from './snapshot.ts';
import type { Snapshot } from './snapshot.ts';

const nativeIds = new Set(['build', 'compaction', 'explore', 'general', 'plan', 'summary', 'title']);
const pathActions = new Set(['read', 'edit', 'external_directory']);
function normalize(rule: Permission, home?: string): Permission {
  if (!home || !pathActions.has(rule.action)) return rule;
  const resource = rule.resource.replace(/^(?:~|\$HOME)(?=\/|$)/, home.replace(/\/$/, ''));
  return { ...rule, resource };
}
// Accept the source string and the exact native V2 model pair. Do not coerce,
// trim or discard unknown fields when qualifying a pinned model.
function matchesPinnedModel(actual: unknown, expected: unknown): boolean {
  if (typeof expected !== 'string') return false;
  if (typeof actual === 'string') return actual === expected;
  if (!actual || typeof actual !== 'object' || Array.isArray(actual)) return false;
  const model = actual as Record<string, unknown>;
  if (Object.keys(model).sort().join(',') !== 'id,providerID') return false;
  const { providerID, id } = model;
  if (typeof providerID !== 'string' || typeof id !== 'string' ||
      !providerID.trim() || !id.trim() || providerID.includes('/')) return false;
  return `${providerID}/${id}` === expected;
}
/** Compare only what the export exposes. Unknown preceding rules are retained
 * as unqualified evidence; matching a suffix never proves effective access. */
export function compareRuntime(snapshot: Snapshot, text: string, home?: string, engineVersion?: string) {
  if (engineVersion !== undefined && !['2.0.15', '2.5.1'].includes(engineVersion)) fail('version de comparaison non prise en charge');
  const postfix: Permission[] = engineVersion === '2.5.1' ? [
    { action: 'browser', resource: '*', effect: 'deny' },
    { action: 'skill', resource: 'browser', effect: 'deny' },
  ] : [];
  if (home !== undefined && !path.isAbsolute(home)) fail('--home doit être absolu');
  const input = json(text, 'export natif');
  if (!Array.isArray(input)) fail('export natif: tableau JSON attendu');
  const agents = new Map<string, Record<string, unknown>>();
  for (const raw of input) {
    const record = object(raw, 'agent natif');
    const id = identifier(record.id);
    if (agents.has(id)) fail(`agent natif dupliqué: ${id}`);
    agents.set(id, record);
  }
  const projectIds = new Set(snapshot.setup.agents.map(a => a.id));
  const unexpected = [...agents.keys()].filter(id => !projectIds.has(id) && !nativeIds.has(id));
  if (unexpected.length) fail(`agents additionnels à qualifier: ${unexpected.join(', ')}`);
  const results = snapshot.setup.agents.map(expected => {
    const actual = agents.get(expected.id);
    if (!actual) fail(`agent natif absent: ${expected.id}`);
    if (actual.mode !== expected.metadata.mode) fail(`mode natif différent: ${expected.id}`);
    if (expected.metadata.model !== undefined && !matchesPinnedModel(actual.model, expected.metadata.model)) fail(`modèle épinglé différent ou forme non prise en charge: ${expected.id}`);
    const actualRules = permissions(actual.permissions, `permissions natives ${expected.id}`).map(rule => normalize(rule, home));
    const expectedList = expectedRules(snapshot, expected.id).map(rule => normalize(rule, home));
    const tail = [...expectedList, ...postfix];
    if (actualRules.length < tail.length || !isDeepStrictEqual(actualRules.slice(actualRules.length - tail.length), tail)) {
      fail(`séquence finale de permissions différente: ${expected.id}`);
    }
    const prefix = actualRules.slice(0, actualRules.length - tail.length);
    return { id: expected.id, projectRulesMatch: true, modelCheck: expected.metadata.model === undefined ? 'INHERITED_NOT_CHECKED' : 'MATCH',
      observedPostfix: actualRules.slice(actualRules.length - postfix.length),
      unqualifiedPrefixRules: prefix.length, prefixSha256: sha256(JSON.stringify(prefix)) };
  });
  return { status: postfix.length ? 'PROJECT_BLOCK_AND_POSTFIX_MATCH' : 'PROJECT_SUFFIX_MATCH', declaredEngineVersion: engineVersion ?? null, nativeQualification: 'INCOMPLETE', exportSha256: sha256(text), agents: results,
    additionalKnownIds: [...agents.keys()].filter(id => nativeIds.has(id) && !projectIds.has(id)),
    limits: ['Les préfixes, agents natifs, prompts, skills et refus effectifs restent à qualifier.',
      'Le fichier fourni ne prouve ni sa date, ni le serveur, ni le modèle effectivement servi.'] };
}
