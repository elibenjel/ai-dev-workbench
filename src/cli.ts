import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { capture, checkProfile, compose, init, inspect, verifySnapshot } from './snapshot.ts';
import { composeMethod } from './method.ts';
import { compareRuntime } from './runtime.ts';
import { encode, fail, nonempty } from './formats.ts';

const help = `AI Dev Workbench — préparation locale, aucun lancement OpenCode

node src/cli.ts init --project <repo> --out <nouveau-dossier-externe> --id <projet>
node src/cli.ts capture --project <repo> --out <nouvelle-reference> --id <projet>
node src/cli.ts verify --snapshot <reference>
node src/cli.ts doctor --profile <profile.json>
node src/cli.ts compose --profile <profile.json> --out <nouveau-candidat-externe>
node src/cli.ts compose-method --project <repo> --profile <dossier> --out <nouveau-dossier-externe>
node src/cli.ts compare --snapshot <reference> --runtime <agents.json> [--home <dossier>] [--engine-version <version>]

La composition conserve la couche projet; elle ne l'active pas.
Les templates method/ sont séparés de la référence importée.
Les sorties ne remplacent jamais un dossier existant.
`;
const commands: Record<string, string[]> = {
  init: ['project', 'out', 'id'], capture: ['project', 'out', 'id'], verify: ['snapshot'],
  'compose-method': ['project', 'profile', 'out'], doctor: ['profile'], compose: ['profile', 'out'], compare: ['snapshot', 'runtime', 'home', 'engine-version'],
};
export async function main(args: string[]): Promise<void> {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major !== 24 || minor! < 12) fail('Node 24.12 ou ultérieur dans la branche 24.x requis');
  const [command, ...rest] = args;
  if (!command || command === '--help' || command === 'help') { process.stdout.write(help); return; }
  if (!Object.hasOwn(commands, command)) fail('commande inconnue; consulter --help');
  const allowed = commands[command]!;
  const { values, tokens } = parseArgs({ args: rest, strict: true, allowPositionals: false, tokens: true,
    options: Object.fromEntries(allowed.map(name => [name, { type: 'string' as const }])) });
  const seen = new Set<string>();
  for (const token of tokens) if (token.kind === 'option') {
    if (seen.has(token.name)) fail('option répétée');
    seen.add(token.name);
  }
  const arg = (name: string) => nonempty(values[name], `--${name}`);
  if (command === 'init' || command === 'capture') {
    await (command === 'init' ? init : capture)(arg('project'), arg('out'), arg('id'));
    process.stdout.write(encode({ status: 'CREATED', directory: arg('out'), nativeQualification: 'NOT_RUN' }));
  } else if (command === 'verify') {
    process.stdout.write(encode(inspect(await verifySnapshot(arg('snapshot')))));
  } else if (command === 'doctor') {
    const { snapshot } = await checkProfile(arg('profile'));
    process.stdout.write(encode({ ...inspect(snapshot), projectFilesMatch: true }));
  } else if (command === 'compose') {
    await compose(arg('profile'), arg('out'));
    process.stdout.write(encode({ status: 'STATIC_PARITY_ONLY', directory: arg('out'), nativeQualification: 'NOT_RUN' }));
  } else if (command === 'compose-method') {
    await composeMethod(arg('project'), arg('profile'), arg('out'));
    process.stdout.write(encode({ status: 'METHOD_PREPARED', directory: arg('out'), nativeQualification: 'NOT_RUN' }));
  } else if (command === 'compare') {
    const snapshot = await verifySnapshot(arg('snapshot'));
    const runtime = await readFile(arg('runtime'), 'utf8');
    const home = values.home === undefined ? undefined : arg('home');
    process.stdout.write(encode(compareRuntime(snapshot, runtime, home, values['engine-version'] === undefined ? undefined : arg('engine-version'))));
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    process.stderr.write(`WORKBENCH_ERROR: ${error instanceof Error ? error.message : 'erreur inconnue'}\n`);
    process.exitCode = 1;
  });
}
