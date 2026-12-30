import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

type Rule = { action: string; resource: string; effect: 'allow' | 'deny' | 'ask' };
type Profile = { permissions: Rule[]; policies: Rule[]; agents: Record<string, { permissions: Rule[]; model?: string }> };
const profile: Profile = JSON.parse(readFileSync(new URL('../adapters/nia-sante/profile/opencode.jsonc', import.meta.url), 'utf8'));
const root = '/home/elibenjel/dev/nia-sante';
const candidate = '/home/elibenjel/.local/state/ai-dev-workbench/nia-sante/candidate';
const mockups = '/home/elibenjel/dev/nia-sante-resources/maquettes';

// Model the documented whole-string wildcards/last match only. This is not a native OpenCode test.
function matches(pattern: string, value: string): boolean {
  const regex = (s: string) => s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${regex(pattern)}$`, 'u').test(value) ||
    (pattern.endsWith(' *') && new RegExp(`^${regex(pattern.slice(0, -2))}$`, 'u').test(value));
}
function last(rules: Rule[], action: string, resource: string): Rule['effect'] | undefined {
  return rules.findLast(r => matches(r.action, action) && matches(r.resource, resource))?.effect;
}
function decision(role: string, action: string, resource: string): Rule['effect'] {
  const agent = profile.agents[role];
  if (!agent) throw new Error(`unknown role: ${role}`);
  if (last(profile.policies, 'tool.use', `${action}:${resource}`) === 'deny') return 'deny';
  return last([...profile.permissions, ...agent.permissions], action, resource) ?? 'ask';
}

test('NIA static protected paths and external resources for all eight roles', () => {
  const roles = Object.keys(profile.agents);
  assert.equal(roles.length, 8);
  for (const role of roles) {
    for (const file of ['.env', '.env.local', 'apps/api/.env.test', 'infra/keys/demo', 'infra/terraform.tfvars', 'apps/api/ssh_keys/demo', 'x.pem', '.claude/settings.local.json', '.git/config']) {
      for (const path of [file, `${root}/${file}`]) {
        assert.equal(decision(role, 'read', path), 'deny', `${role} read ${path}`);
        assert.equal(decision(role, 'edit', path), 'deny', `${role} edit ${path}`);
      }
    }
    for (const file of ['.env.example', 'apps/pwa/.env.example']) {
      assert.equal(last(profile.policies, 'tool.use', `read:${file}`), 'allow');
      assert.equal(decision(role, 'edit', file), 'deny');
    }
    assert.equal(decision(role, 'read', `${candidate}/PROJECT.md`), 'allow');
    assert.equal(decision(role, 'external_directory', `${candidate}/*`), 'allow');
    assert.equal(decision(role, 'external_directory', '/home/elibenjel/dev/implementation-library/*'), 'deny');
    assert.equal(decision(role, 'edit', `${candidate}/PROJECT.md`), 'deny');
    assert.equal(decision(role, 'grep', 'session'), 'deny');
    assert.equal(decision(role, 'execute', '*'), 'deny');
    for (const file of ['.claude/hooks/file-guard.mjs', 'scripts/harness/cli.mjs', 'lefthook.yml', 'docs/agents/workflow.md', 'docs/reviews/suivi.md', '.harness/reviews/probe.json', '.opencode/missions/probe.md', 'apps/api/CLAUDE.md', 'apps/api/package.json', 'infra/docker/docker-compose.yml']) {
      for (const path of [file, `${root}/${file}`]) assert.equal(decision(role, 'edit', path), 'deny', `${role} edit ${path}`);
    }
    for (const cmd of ['git push', 'git --no-optional-locks push origin main', 'git commit -m probe', 'git add -A', 'gh pr merge', 'pnpm db:migrate:reset', 'pnpm db:migrate:dev', 'pnpm db:migrate:deploy', 'pnpm install', 'cat .env', 'git diff --name-only --patch', 'git diff --no-index a b', 'git diff --no-ext-diff --no-textconv HEAD -- .env', 'pnpm harness review:push', 'pnpm exec oxfmt apps/api/src/probe.ts']) assert.equal(decision(role, 'shell', cmd), 'deny', `${role} shell ${cmd}`);
  }
  assert.equal(decision('reviewer', 'read', '.env.example'), 'allow');
  assert.equal(decision('reviewer', 'read', 'apps/pwa/.env.example'), 'allow');
  assert.equal(last(profile.policies, 'mcp.use', 'github'), 'deny');
  assert.equal(last(profile.policies, 'provider.use', 'anthropic'), 'deny');
});

test('NIA mockups: narrow external scope and read-only access for every role', () => {
  for (const role of Object.keys(profile.agents)) {
    for (const path of [mockups, `${mockups}/INDEX.md`, `${mockups}/01-administrateur/patient.pdf`]) {
      assert.equal(decision(role, 'external_directory', path), 'allow');
      assert.equal(last(profile.policies, 'tool.use', `external_directory:${path}`), 'allow');
      assert.equal(decision(role, 'edit', path), 'deny');
      assert.equal(last(profile.policies, 'tool.use', `edit:${path}`), 'deny');
    }
    for (const path of [`${mockups}/INDEX.md`, `${mockups}/01-administrateur/patient.pdf`]) {
      assert.equal(decision(role, 'read', path), 'allow');
    }
    for (const path of [mockups + '-other/file.pdf', '/home/elibenjel/dev/nia-sante-resources/notes.pdf', '/home/elibenjel/dev/athanase-resources/INDEX.md']) {
      assert.equal(decision(role, 'external_directory', path), 'deny');
    }
    assert.equal(decision(role, 'read', `${mockups}/.env`), 'deny');
    assert.equal(decision(role, 'grep', 'patient'), 'deny');
    assert.equal(decision(role, 'shell', `cat ${mockups}/INDEX.md`), 'deny');
    assert.equal(decision(role, 'execute', '*'), 'deny');
  }
  for (const role of ['workflow', 'tdd-workflow']) {
    assert.equal(decision(role, 'read', `${root}/apps/api/src/probe.ts`), 'deny');
    assert.equal(decision(role, 'glob', '*'), 'deny');
  }
});

test('NIA static role ownership and representative useful commands', () => {
  const code = 'apps/api/src/probe.ts';
  const spec = 'apps/api/src/probe.spec.ts';
  const fixture = 'apps/api/test/e2e-support.ts';
  const checkpoint = '.opencode/work/nia-sante-handoff-demo.md';
  const contract = '.opencode/work/nia-sante-contract-demo-v1.md';
  for (const role of Object.keys(profile.agents)) {
    assert.equal(decision(role, 'edit', checkpoint), ['workflow', 'tdd-workflow'].includes(role) ? 'allow' : 'deny');
    assert.equal(decision(role, 'edit', contract), role === 'test-contract-designer' ? 'allow' : 'deny');
    assert.equal(decision(role, 'edit', code), ['implementer', 'tdd-implementer'].includes(role) ? 'allow' : 'deny');
    for (const path of [spec, fixture]) assert.equal(decision(role, 'edit', path), ['implementer', 'test-writer'].includes(role) ? 'allow' : 'deny');
    assert.equal(decision(role, 'shell', 'git --no-optional-locks status --short --branch --untracked-files=all'), ['workflow', 'tdd-workflow'].includes(role) ? 'deny' : 'allow');
  }
  assert.equal(decision('workflow', 'subagent', 'reviewer'), 'allow');
  assert.equal(decision('workflow', 'subagent', 'general'), 'deny');
  assert.equal(decision('reviewer', 'subagent', 'implementer'), 'deny');
  assert.equal(decision('reviewer', 'shell', 'pnpm harness review:base'), 'allow');
  assert.equal(decision('reviewer', 'shell', 'pnpm harness risk:tier abc'), 'allow');
  assert.equal(decision('reviewer', 'shell', 'git diff --no-ext-diff --no-textconv abc...HEAD -- apps/api/src/probe.ts'), 'allow');
  assert.equal(decision('implementer', 'shell', 'pnpm db:generate'), 'allow');
  assert.equal(decision('test-writer', 'shell', 'pnpm db:generate'), 'deny');
  assert.equal(decision('test-writer', 'shell', 'pnpm --filter @app/api test:integration'), 'allow');
});
