import { parse as parseJsonc, visit } from 'jsonc-parser';
import type { ParseError } from 'jsonc-parser';
import { parseDocument, stringify } from 'yaml';

export type JsonObject = Record<string, unknown>;
export type Permission = { action: string; resource: string; effect: 'allow' | 'deny' | 'ask' };
export type Agent = { id: string; path: string; metadata: JsonObject; body: string };

export function fail(message: string): never { throw new Error(message); }
export function object(value: unknown, label: string): JsonObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${label}: objet attendu`);
  return value as JsonObject;
}
export function nonempty(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) fail(`${label}: texte non vide attendu`);
  return value;
}
export function identifier(value: unknown): string {
  const id = nonempty(value, 'identifiant');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) fail('identifiant: minuscules, chiffres et tirets requis');
  return id;
}
export function json(text: string, label: string): unknown {
  // JSONC supports comments and trailing commas; duplicate keys would silently
  // discard a policy, so reject them before any output is written.
  const errors: ParseError[] = [];
  const stack: Set<string>[] = [];
  let duplicate = false;
  visit(text, {
    onObjectBegin() { stack.push(new Set()); },
    onObjectProperty(name) {
      const current = stack.at(-1);
      if (current?.has(name)) duplicate = true;
      current?.add(name);
    },
    onObjectEnd() { stack.pop(); },
  }, { allowTrailingComma: true });
  const value: unknown = parseJsonc(text, errors, { allowTrailingComma: true });
  if (errors.length || duplicate) fail(`${label}: JSON/JSONC invalide, tronqué ou clés dupliquées`);
  return value;
}
export function permissions(value: unknown, label: string): Permission[] {
  if (!Array.isArray(value)) fail(`${label}: tableau de permissions V2 attendu`);
  return value.map((raw: unknown, index: number) => {
    const rule = object(raw, `${label}[${index}]`);
    if (Object.keys(rule).sort().join(',') !== 'action,effect,resource') fail(`${label}: forme de règle non prise en charge`);
    const action = nonempty(rule.action, 'action');
    const resource = nonempty(rule.resource, 'resource');
    const effect = rule.effect;
    if (effect !== 'allow' && effect !== 'deny' && effect !== 'ask') fail(`${label}: effet invalide`);
    return { action, resource, effect };
  });
}
export function frontmatter(text: string, label: string): { metadata: JsonObject; body: string } {
  const match = /^(?:\uFEFF)?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!match) fail(`${label}: frontmatter YAML obligatoire`);
  const doc = parseDocument(match[1]!, { uniqueKeys: true });
  if (doc.errors.length || doc.warnings.length) fail(`${label}: YAML invalide ou non pris en charge`);
  const metadata = object(doc.toJS({ maxAliasCount: 0 }), label);
  return { metadata, body: match[2]! };
}
export function parseAgent(id: string, path: string, text: string): Agent {
  const { metadata, body } = frontmatter(text, path);
  if (metadata.name !== undefined && metadata.name !== id) fail(`${path}: un nom d'agent différent du fichier n'est pas pris en charge`);
  nonempty(metadata.description, `${path}: description`);
  if (!['primary', 'subagent', 'all'].includes(String(metadata.mode))) fail(`${path}: mode non pris en charge`);
  if (metadata.model !== undefined) nonempty(metadata.model, `${path}: model`);
  permissions(metadata.permissions, path);
  return { id: identifier(id), path, metadata, body };
}
export function renderAgent(agent: Agent, rules: Permission[]): string {
  return `---\n${stringify({ ...agent.metadata, permissions: rules }, { lineWidth: 0, aliasDuplicateObjects: false })}---\n${agent.body}`;
}
export function encode(value: unknown): string { return `${JSON.stringify(value, null, 2)}\n`; }
