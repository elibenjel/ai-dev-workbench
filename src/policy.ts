import { isDeepStrictEqual } from 'node:util';
import { fail, identifier, object, permissions } from './formats.ts';
import type { Permission } from './formats.ts';

export type Policy = {
  schemaVersion: 1;
  rules: Record<string, Permission>;
  global: string[];
  agents: Record<string, string[]>;
};
export function factor(global: Permission[], agents: Record<string, Permission[]>): Policy {
  const rules: Record<string, Permission> = Object.create(null) as Record<string, Permission>;
  const seen = new Map<string, string>();
  const sequence = (input: Permission[]) => input.map(rule => {
    const key = JSON.stringify([rule.action, rule.resource, rule.effect]);
    let id = seen.get(key);
    if (!id) { id = `r${String(seen.size + 1).padStart(4, '0')}`; seen.set(key, id); rules[id] = rule; }
    return id;
  });
  const globalIds = sequence(global);
  const agentIds: Record<string, string[]> = Object.create(null) as Record<string, string[]>;
  for (const id of Object.keys(agents).sort()) agentIds[id] = sequence(agents[id]!);
  return { schemaVersion: 1, rules, global: globalIds, agents: agentIds };
}
export function parsePolicy(input: unknown): Policy {
  const doc = object(input, 'policy');
  if (doc.schemaVersion !== 1) fail('version de policy non prise en charge');
  const rules: Record<string, Permission> = Object.create(null) as Record<string, Permission>;
  for (const [id, raw] of Object.entries(object(doc.rules, 'policy.rules'))) {
    if (!/^r\d{4,}$/.test(id)) fail('identifiant de règle invalide');
    rules[id] = permissions([raw], 'policy.rules')[0]!;
  }
  const sequence = (raw: unknown): string[] => {
    if (!Array.isArray(raw)) fail('séquence de règles attendue');
    return raw.map((id: unknown) => {
      if (typeof id !== 'string' || !Object.hasOwn(rules, id)) fail('référence de règle inconnue');
      return id;
    });
  };
  const agents: Record<string, string[]> = Object.create(null) as Record<string, string[]>;
  for (const [id, raw] of Object.entries(object(doc.agents, 'policy.agents'))) agents[identifier(id)] = sequence(raw);
  return { schemaVersion: 1, rules, global: sequence(doc.global), agents };
}
export function expand(policy: Policy, agent?: string): Permission[] {
  const ids = agent === undefined ? policy.global : policy.agents[agent];
  if (!ids) fail('rôle absent de la policy');
  return ids.map(id => policy.rules[id]!);
}
export function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (!isDeepStrictEqual(actual, expected)) fail(message);
}
export function policySummary(policy: Policy) {
  const globalCount = policy.global.length;
  const roleCounts = Object.fromEntries(Object.entries(policy.agents).map(([id, rules]) => [id, rules.length]));
  const roleTotal = Object.values(roleCounts).reduce((a, b) => a + b, 0);
  const unique = Object.keys(policy.rules).length;
  return { global: globalCount, roles: roleCounts, total: globalCount + roleTotal, distinctTriplets: unique,
    repeatedOccurrences: globalCount + roleTotal - unique };
}
