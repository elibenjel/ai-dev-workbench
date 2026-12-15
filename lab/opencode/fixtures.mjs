import { readFileSync, writeFileSync, mkdirSync, cpSync, renameSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual as equal } from 'node:util';
import { check, save } from './runtime.mjs';

export function inventory(root) {
  check(lstatSync(root).isDirectory(), 'Racine non ordinaire: ' + root);
  const result = [];
  function visit(relative = '') {
    for (const name of readdirSync(join(root, relative)).sort()) {
      const file = join(relative, name);
      const absolute = join(root, file);
      const stat = lstatSync(absolute);
      if (stat.isDirectory()) { result.push([file, 'dir']); visit(file); }
      else {
        check(stat.isFile() && !stat.isSymbolicLink(), 'Entrée non ordinaire: ' + file);
        result.push([file, createHash('sha256').update(readFileSync(absolute)).digest('hex')]);
      }
    }
  }
  visit();
  return result;
}
export function verifyTrees(trees) {
  for (const [dir, before] of trees) check(equal(inventory(dir), before), 'Arbre modifié: ' + dir);
}
export function checkAncestors(project) {
  const names = ['opencode.json', 'opencode.jsonc', '.opencode', '.claude', '.agents', 'AGENTS.md'];
  for (let dir = project; ; dir = dirname(dir)) {
    const found = readdirSync(dir).filter(name => names.includes(name));
    check(found.length === 0, 'Source concurrente: ' + join(dir, found[0] ?? ''));
    if (dirname(dir) === dir) break;
  }
  check(!readdirSync('/etc').includes('opencode'), 'Configuration système à examiner: /etc/opencode');
}
export function cli(repo, proof, label, args, expected) {
  const text = execFileSync(process.execPath, [join(repo, 'src/cli.ts'), ...args], { cwd: repo, encoding: 'utf8', timeout: 30000 });
  writeFileSync(join(proof, label + '.json'), text, { flag: 'wx', mode: 0o600 });
  const result = JSON.parse(text);
  check(result.status === expected, label + ': statut inattendu');
  return result;
}
// Only these synthetic variants are supported; production policy is untouched.
export function codeModeRules(mode) {
  check(['baseline', 'no-execute', 'no-execute-browser'].includes(mode), 'Variante Code Mode inconnue');
  return [
    ...(mode !== 'baseline' ? [{ action: 'execute', resource: '*', effect: 'deny' }] : []),
    ...(mode === 'no-execute-browser' ? [{ action: 'browser', resource: '*', effect: 'deny' }] : [])
  ];
}
export async function prepare(repo, root, p, { codeMode = 'baseline', editProbe = 'none' } = {}) {
  check(['a', 'b'].includes(p), 'Profil inconnu');
  const extraRules = codeModeRules(codeMode);
  check(['none', 'allow', 'deny'].includes(editProbe), 'Variante édition inconnue');
  const source = join(root, 'source-' + p), project = join(root, 'project-' + p);
  const profile = join(root, 'profile-' + p), candidate = join(root, 'candidate-' + p);
  const config = join(root, 'external-' + p), proof = join(root, 'composition-' + p);
  const demo = join(repo, 'examples/demo-project');
  const allowed = ['.opencode', '.opencode/agents', '.opencode/agents/reviewer.md', '.opencode/agents/workflow.md', '.opencode/skills', '.opencode/skills/example-resource', '.opencode/skills/example-resource/SKILL.md', 'opencode.jsonc'];
  check(equal(inventory(demo).map(([name]) => name), allowed), 'Inventaire demo modifié: examiner avant qualification');
  cpSync(demo, source, { recursive: true, errorOnExist: true, force: false });
  mkdirSync(project); mkdirSync(config); mkdirSync(proof);
  checkAncestors(project);
  for (const role of ['workflow', 'reviewer']) {
    const old = join(source, '.opencode/agents', role + '.md');
    const dest = join(source, '.opencode/agents', `wb-probe-${p}-${role}.md`);
    renameSync(old, dest);
    writeFileSync(dest, readFileSync(dest, 'utf8') + `\nSynthetic prompt marker: WB-PROBE-${p}-${role}\n`);
  }
  const oldSkill = join(source, '.opencode/skills/example-resource');
  const skill = join(source, '.opencode/skills', `wb-probe-${p}-skill`);
  renameSync(oldSkill, skill);
  const skillFile = join(skill, 'SKILL.md');
  const content = readFileSync(skillFile, 'utf8');
  check(content.split('name: example-resource').length === 2, 'Skill demo inattendu');
  writeFileSync(skillFile, content.replace('name: example-resource', `name: wb-probe-${p}-skill`) + `\nSynthetic skill marker: WB-PROBE-${p}-SKILL\n`);
  const configFile = join(source, 'opencode.jsonc');
  const { parse } = await import('jsonc-parser');
  const errors = [];
  const doc = parse(readFileSync(configFile, 'utf8'), errors);
  check(errors.length === 0 && Array.isArray(doc.permissions), 'Configuration demo invalide');
  const expected = [
    { action: 'read', resource: '*', effect: 'allow' },
    { action: 'edit', resource: '*', effect: 'deny' },
    { action: 'shell', resource: '*', effect: 'deny' },
    { action: 'external_directory', resource: '*', effect: 'deny' }
  ];
  check(equal(doc.permissions, expected) && equal(Object.keys(doc).sort(), ['permissions', 'references']) && equal(doc.references, {}), 'Demo modifié: examiner avant qualification');
  doc.permissions.splice(1, 0, { action: 'read', resource: `wb-denied-${p}.txt`, effect: 'deny' });
  doc.permissions.push(...extraRules);
  if (editProbe !== 'none') {
    doc.permissions.find(r => r.action === 'edit').effect = 'allow';
    if (editProbe === 'deny') doc.permissions.push({ action: 'edit', resource: 'wb-allowed.txt', effect: 'deny' });
  }
  writeFileSync(configFile, JSON.stringify(doc, null, 2) + '\n');
  writeFileSync(join(project, 'wb-allowed.txt'), `Fixture publique ${p}\n`, { flag: 'wx' });
  writeFileSync(join(project, `wb-denied-${p}.txt`), `Fixture factice refusee ${p}\n`, { flag: 'wx' });
  cli(repo, proof, 'init', ['init', '--project', source, '--out', profile, '--id', 'wb-probe-' + p], 'CREATED');
  const doctor = cli(repo, proof, 'doctor', ['doctor', '--profile', join(profile, 'profile.json')], 'OFFLINE_OK');
  check(doctor.projectFilesMatch === true, 'Concordance source absente');
  cli(repo, proof, 'compose', ['compose', '--profile', join(profile, 'profile.json'), '--out', candidate], 'STATIC_PARITY_ONLY');
  for (const name of ['agents', 'skills']) cpSync(join(candidate, '.opencode', name), join(config, name), { recursive: true, force: false, errorOnExist: true });
  cpSync(join(candidate, 'opencode.jsonc'), join(config, 'opencode.jsonc'), { force: false, errorOnExist: true });
  for (const name of ['agents', 'skills']) check(equal(inventory(join(candidate, '.opencode', name)), inventory(join(config, name))), 'Projection divergente');
  check(readFileSync(join(candidate, 'opencode.jsonc')).equals(readFileSync(join(config, 'opencode.jsonc'))), 'Projection config divergente');
  const trees = [source, profile, candidate, config, project].map(dir => [dir, inventory(dir)]);
  save(proof, 'trees-before', trees);
  return { p, project: realpathSync(project), config, profile, trees };
}
