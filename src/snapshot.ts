import { readdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { encode, fail, frontmatter, identifier, json, nonempty, object, parseAgent, permissions, renderAgent } from './formats.ts';
import type { Agent, JsonObject, Permission } from './formats.ts';
import { exists, ordinaryPath, readOrdinary, relativePath, sha256, walk, writeNewTree } from './files.ts';
import { assertEqual, expand, factor, parsePolicy, policySummary } from './policy.ts';
import type { Policy } from './policy.ts';

export type Setup = { files: Map<string, Buffer>; configPath: string; config: JsonObject; agents: Agent[]; skills: string[] };
export type Manifest = { schemaVersion: 1; id: string; coverage: 'project-files-only'; files: { path: string; sha256: string }[] };
export type Snapshot = { manifest: Manifest; setup: Setup; policy: Policy; digest: string };
export type Profile = { schemaVersion: 1; id: string; projectRoot: string; referenceDir: string };

function parseSetup(files: Map<string, Buffer>): Setup {
  const configs = ['opencode.jsonc', 'opencode.json'].filter(file => files.has(file));
  if (configs.length !== 1) fail('une unique configuration racine opencode.json(c) est requise');
  const configPath = configs[0]!;
  const config = object(json(files.get(configPath)!.toString('utf8'), configPath), configPath);
  permissions(config.permissions, configPath);
  if (['agents', 'agent', 'mode'].some(key => config[key] !== undefined)) fail('agents inline et alias V1 non pris en charge dans ce lot; aucune capture partielle');
  const agents: Agent[] = [];
  const skills: string[] = [];
  for (const [file, bytes] of files) {
    if (file === configPath) continue;
    const agent = /^\.opencode\/agents\/([a-z0-9-]+)\.md$/.exec(file);
    if (agent) { agents.push(parseAgent(agent[1]!, file, bytes.toString('utf8'))); continue; }
    const skill = /^\.opencode\/skills\/([a-z0-9-]+)\/(.+)$/.exec(file);
    if (!skill) fail(`fichier hors du périmètre de capture: ${file}`);
    const skillId = identifier(skill[1]);
    if (skill[2] === 'SKILL.md') {
      const { metadata } = frontmatter(bytes.toString('utf8'), file);
      if (metadata.name !== skillId) fail(`nom de skill différent de son dossier: ${file}`);
      nonempty(metadata.description, `${file}: description`);
      skills.push(skillId);
    }
  }
  for (const file of files.keys()) {
    const match = /^\.opencode\/skills\/([^/]+)\//.exec(file);
    if (match && !skills.includes(match[1]!)) fail('un dossier de skill ne possède pas de SKILL.md');
  }
  if (!agents.length) fail('aucun agent de projet à capturer');
  return { files, configPath, config, agents: agents.sort((a, b) => a.id < b.id ? -1 : 1), skills: skills.sort() };
}
export async function readProject(root: string): Promise<Setup> {
  const canonical = await realpath(root);
  const files = new Map<string, Buffer>();
  for (const name of ['opencode.jsonc', 'opencode.json']) if (await exists(path.join(canonical, name))) files.set(name, await readOrdinary(canonical, name));
  // This format is deliberately limited to the project layer. Detect another
  // local config rather than presenting a partial merge as equivalent.
  for (const name of ['.opencode/opencode.json', '.opencode/opencode.jsonc']) {
    if (await exists(path.join(canonical, name))) fail('configuration additionnelle .opencode non prise en charge');
  }
  const agentDir = await ordinaryPath(canonical, '.opencode/agents', 'directory');
  for (const entry of (await readdir(agentDir, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : 1)) {
    if (!entry.isFile() || !/^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(entry.name)) fail('dossier agents: fichier non pris en charge');
    const name = `.opencode/agents/${entry.name}`;
    files.set(name, await readOrdinary(canonical, name));
  }
  if (await exists(path.join(canonical, '.opencode/skills'))) {
    for (const name of await walk(canonical, '.opencode/skills')) files.set(name, await readOrdinary(canonical, name));
  }
  return parseSetup(files);
}
export function snapshotFiles(setup: Setup, id: string): Map<string, string | Buffer> {
  const agentRules = Object.fromEntries(setup.agents.map(agent => [agent.id, permissions(agent.metadata.permissions, agent.path)]));
  const policy = factor(permissions(setup.config.permissions, setup.configPath), agentRules);
  const manifest: Manifest = { schemaVersion: 1, id: identifier(id), coverage: 'project-files-only',
    files: [...setup.files].map(([name, content]) => ({ path: name, sha256: sha256(content) })).sort((a, b) => a.path < b.path ? -1 : 1) };
  return new Map<string, string | Buffer>([
    ['snapshot.json', encode(manifest)], ['policy.json', encode(policy)],
    ...[...setup.files].map(([name, content]): [string, Buffer] => [`source/${name}`, content]),
  ]);
}
export async function capture(project: string, out: string, id: string): Promise<void> {
  const root = await realpath(project);
  const setup = await readProject(root);
  await writeNewTree(out, snapshotFiles(setup, id), [root]);
}
export async function init(project: string, out: string, id: string): Promise<void> {
  const root = await realpath(project);
  const setup = await readProject(root);
  const files = new Map<string, string | Buffer>([...snapshotFiles(setup, id)].map(([name, content]) => [`reference/${name}`, content]));
  const profile: Profile = { schemaVersion: 1, id: identifier(id), projectRoot: root, referenceDir: './reference' };
  files.set('profile.json', encode(profile));
  await writeNewTree(out, files, [root]);
}
export async function loadProfile(file: string): Promise<Profile> {
  const parent = await realpath(path.dirname(path.resolve(file)));
  const raw = object(json((await readOrdinary(parent, path.basename(file))).toString('utf8'), 'profile'), 'profile');
  if (raw.schemaVersion !== 1 || Object.keys(raw).sort().join(',') !== 'id,projectRoot,referenceDir,schemaVersion') fail('profil v1 invalide');
  const projectRoot = nonempty(raw.projectRoot, 'projectRoot');
  if (!path.isAbsolute(projectRoot)) fail('projectRoot doit être absolu');
  return { schemaVersion: 1, id: identifier(raw.id), projectRoot: await realpath(projectRoot),
    referenceDir: await realpath(path.resolve(parent, nonempty(raw.referenceDir, 'referenceDir'))) };
}
export async function verifySnapshot(directory: string): Promise<Snapshot> {
  const root = await realpath(directory);
  const manifestBytes = await readOrdinary(root, 'snapshot.json');
  const raw = object(json(manifestBytes.toString('utf8'), 'snapshot'), 'snapshot');
  if (raw.schemaVersion !== 1 || raw.coverage !== 'project-files-only' || !Array.isArray(raw.files)) fail('snapshot v1 invalide');
  const entries = raw.files.map((input: unknown) => {
    const item = object(input, 'fichier snapshot');
    const file = relativePath(nonempty(item.path, 'path'));
    const hash = nonempty(item.sha256, 'sha256');
    if (!/^[a-f0-9]{64}$/.test(hash)) fail('empreinte SHA-256 invalide');
    return { path: file, sha256: hash };
  });
  if (new Set(entries.map(e => e.path)).size !== entries.length) fail('fichier dupliqué dans le snapshot');
  const source = await ordinaryPath(root, 'source', 'directory');
  assertEqual((await walk(source)).sort(), entries.map(e => e.path).sort(), 'inventaire de référence différent du manifeste');
  const files = new Map<string, Buffer>();
  for (const entry of entries) {
    const content = await readOrdinary(source, entry.path);
    if (sha256(content) !== entry.sha256) fail(`référence modifiée: ${entry.path}`);
    files.set(entry.path, content);
  }
  const setup = parseSetup(files);
  const policy = parsePolicy(json((await readOrdinary(root, 'policy.json')).toString('utf8'), 'policy'));
  assertEqual(Object.keys(policy.agents).sort(), setup.agents.map(a => a.id), 'rôles différents dans la policy');
  assertEqual(expand(policy), permissions(setup.config.permissions, setup.configPath), 'permissions globales différentes de la référence');
  for (const agent of setup.agents) assertEqual(expand(policy, agent.id), permissions(agent.metadata.permissions, agent.path), `permissions différentes: ${agent.id}`);
  // No surplus dictionary entry: the policy is a faithful factorization, not
  // an unreviewed alternate policy mixed into an apparently green snapshot.
  const used = new Set([...policy.global, ...Object.values(policy.agents).flat()]);
  assertEqual([...used].sort(), Object.keys(policy.rules).sort(), 'règles non utilisées dans le catalogue');
  return { manifest: { schemaVersion: 1, id: identifier(raw.id), coverage: 'project-files-only', files: entries },
    setup, policy, digest: sha256(manifestBytes) };
}
export async function checkProfile(profileFile: string): Promise<{ profile: Profile; snapshot: Snapshot }> {
  const profile = await loadProfile(profileFile);
  const snapshot = await verifySnapshot(profile.referenceDir);
  if (snapshot.manifest.id !== profile.id) fail('le profil et la référence ont des identifiants différents');
  const current = await readProject(profile.projectRoot);
  assertEqual([...current.files.keys()].sort(), [...snapshot.setup.files.keys()].sort(), 'inventaire projet modifié depuis la capture');
  for (const [name, content] of current.files) {
    if (!content.equals(snapshot.setup.files.get(name)!)) fail(`source projet modifiée depuis la capture: ${name}`);
  }
  return { profile, snapshot };
}
export function inspect(snapshot: Snapshot) {
  return { status: 'OFFLINE_OK', project: snapshot.manifest.id, snapshotSha256: snapshot.digest,
    coverage: snapshot.manifest.coverage, files: snapshot.manifest.files.length,
    permissions: policySummary(snapshot.policy), skills: snapshot.setup.skills,
    agents: snapshot.setup.agents.map(a => ({ id: a.id, mode: a.metadata.mode, model: a.metadata.model ?? 'inherit-session' })),
    nativeQualification: 'NOT_RUN',
    limits: ['Couche projet uniquement; ni configuration globale/système ni plugins exécutés.',
      'Aucune exécution OpenCode, aucun test de refus, aucune isolation OS démontrée.'] };
}
export async function compose(profileFile: string, out: string): Promise<void> {
  const { profile, snapshot } = await checkProfile(profileFile);
  const { setup, policy } = snapshot;
  const files = new Map<string, string | Buffer>(setup.files);
  // Preserve all non-policy configuration values, models and prompt bodies.
  files.set(setup.configPath, encode({ ...setup.config, permissions: expand(policy) }));
  for (const agent of setup.agents) files.set(agent.path, renderAgent(agent, expand(policy, agent.id)));
  const generated = parseSetup(new Map([...files].map(([name, content]) => [name, Buffer.from(content)])));
  assertEqual(generated.config, setup.config, 'configuration générée non équivalente');
  assertEqual(generated.agents, setup.agents, 'agents générés non équivalents');
  files.set('WORKBENCH-CANDIDATE.json', encode({ schemaVersion: 1, project: profile.id, sourceSnapshotSha256: snapshot.digest,
    status: 'STATIC_PARITY_ONLY', nativeQualification: 'NOT_RUN',
    files: [...files].map(([name, content]) => ({ path: name, sha256: sha256(content) })) }));
  await writeNewTree(out, files, [profile.projectRoot, profile.referenceDir]);
}
export function expectedRules(snapshot: Snapshot, agent: string): Permission[] {
  return [...expand(snapshot.policy), ...expand(snapshot.policy, agent)];
}
