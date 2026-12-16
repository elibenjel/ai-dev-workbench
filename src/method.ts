import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertOutside, exists, readOrdinary, walk, writeNewTree } from './files.ts';
import { encode, fail, frontmatter, json, nonempty, object, permissions, renderAgent } from './formats.ts';

const method = fileURLToPath(new URL('../method/', import.meta.url));

/** Prepare only: no engine launch, no implicit permissions or model selection. */
export async function composeMethod(project: string, profile: string, out: string): Promise<void> {
  const root = await realpath(project);
  if (!(await stat(root)).isDirectory()) fail('racine projet: dossier attendu');
  const input = await assertOutside(await realpath(profile), [root]);
  const target = await assertOutside(out, [root, input, method]);
  const config = object(json((await readOrdinary(input, 'opencode.jsonc')).toString('utf8'), 'opencode.jsonc'), 'configuration');
  permissions(config.permissions, 'permissions globales');
  if (config.agent !== undefined || config.mode !== undefined) fail('alias de configuration agent/mode non pris en charge');
  const roles = object(config.agents, 'agents du profil');
  const agentFiles = await walk(method, 'agents');
  const sharedFiles = [...agentFiles, ...await walk(method, 'policies'), ...await walk(method, 'skills')];
  const overrides = new Set<string>();
  if (await exists(path.join(input, 'overrides'))) {
    for (const file of await walk(input, 'overrides')) {
      const relative = file.slice('overrides/'.length);
      if (!sharedFiles.includes(relative)) fail(`surcharge sans fichier générique correspondant: ${relative}`);
      overrides.add(relative);
    }
  }
  const readMethod = (file: string) => overrides.has(file)
    ? readOrdinary(input, `overrides/${file}`) : readOrdinary(method, file);
  const ids = agentFiles.map(file => path.basename(file, '.md'));
  if (Object.keys(roles).sort().join(',') !== ids.sort().join(',')) fail('paramètres explicites requis pour chaque rôle de la méthode');
  const files = new Map<string, string | Buffer>();
  const context = await readOrdinary(input, 'PROJECT.md');
  if (!context.toString('utf8').trim()) fail('PROJECT.md vide');
  files.set('PROJECT.md', context);
  for (const file of sharedFiles) {
    if (!file.startsWith('agents/')) files.set(file, await readMethod(file));
  }
  // Absolute paths are unambiguous even when the model reads from the client cwd.
  const links = (body: string) => body.replace(/\]\((?:\.\.\/)+policies\/([a-z-]+\.md)(#[^)]+)?\)/g,
    (_match, name: string, fragment: string | undefined) => {
      if (!files.has(`policies/${name}`)) fail(`politique absente: ${name}`);
      return `](<${path.join(target, 'policies', name)}${fragment ?? ''}>)`;
    });
  for (const [file, content] of files) {
    if (file.startsWith('skills/') && file.endsWith('.md')) files.set(file, links(content.toString()));
  }
  for (const file of agentFiles) {
    const id = path.basename(file, '.md');
    const role = object(roles[id], id);
    if (Object.keys(role).some(key => !['permissions', 'model'].includes(key))) fail(`paramètre de rôle inconnu: ${id}`);
    const rules = permissions(role.permissions, id);
    const { metadata, body } = frontmatter((await readMethod(file)).toString('utf8'), file);
    if (overrides.has(file)) {
      if (metadata.name !== undefined && metadata.name !== id) fail(`${file}: nom d'agent incompatible`);
      nonempty(metadata.description, `${file}: description`);
      if (!['primary', 'subagent', 'all'].includes(String(metadata.mode))) fail(`${file}: mode non pris en charge`);
      if (metadata.model !== undefined || metadata.permissions !== undefined || metadata.permission !== undefined) {
        fail(`${file}: modèles et permissions à définir dans opencode.jsonc du profil`);
      }
    }
    if (role.model !== undefined) metadata.model = nonempty(role.model, `${id}: model`);
    files.set(file, renderAgent({ id, path: file, metadata, body: `\nLire l'adaptation active : ${path.join(target, 'PROJECT.md')}. Les chemins des politiques ci-dessous sont absolus ; lire les fichiers applicables avec les outils autorisés.\n${links(body)}` }, rules));
  }
  delete config.agents;
  files.set('opencode.jsonc', encode(config));
  await writeNewTree(target, files, [root, input, method]);
}
