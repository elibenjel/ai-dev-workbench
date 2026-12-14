import { createHash } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fail } from './formats.ts';

export const sha256 = (data: string | Buffer): string => createHash('sha256').update(data).digest('hex');
export function relativePath(value: string): string {
  if (!value || value.includes('\\') || value.includes('\0') || path.posix.isAbsolute(value)
    || value.split('/').some(part => !part || part === '.' || part === '..' || part.includes(':'))) {
    fail('chemin relatif non sûr');
  }
  return value;
}
export function isInside(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return rel === '' || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${path.sep}`));
}
export async function ordinaryPath(root: string, relative: string, kind: 'file' | 'directory'): Promise<string> {
  const parts = relativePath(relative).split('/');
  let current = root;
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]!);
    const info = await lstat(current);
    if (info.isSymbolicLink() || (i < parts.length - 1 || kind === 'directory' ? !info.isDirectory() : !info.isFile())) {
      fail(`objet ordinaire sans lien symbolique requis: ${relative}`);
    }
  }
  return current;
}
export async function readOrdinary(root: string, relative: string): Promise<Buffer> {
  const file = await ordinaryPath(root, relative, 'file');
  const info = await lstat(file);
  if (info.size > 4 * 1024 * 1024) fail(`fichier de configuration trop volumineux: ${relative}`);
  return readFile(file);
}
export async function exists(file: string): Promise<boolean> {
  try { await lstat(file); return true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false; throw error; }
}
export async function walk(root: string, relative = ''): Promise<string[]> {
  const current = relative ? await ordinaryPath(root, relative, 'directory') : root;
  const files: string[] = [];
  for (const entry of (await readdir(current, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const name = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) fail(`lien symbolique non capturé: ${name}`);
    if (entry.isDirectory()) files.push(...await walk(root, name));
    else if (entry.isFile()) files.push(relativePath(name));
    else fail(`objet non ordinaire: ${name}`);
  }
  return files;
}
export async function canonicalFuture(target: string): Promise<string> {
  const absolute = path.resolve(target);
  if (await exists(absolute)) return realpath(absolute);
  const parent = path.dirname(absolute);
  return path.join(await canonicalFuture(parent), path.basename(absolute));
}
export async function assertOutside(destination: string, roots: string[]): Promise<string> {
  const canonical = await canonicalFuture(destination);
  for (const root of roots) {
    const resolved = await canonicalFuture(root);
    if (isInside(resolved, canonical)) fail('la destination doit rester hors du projet et de la référence');
  }
  return canonical;
}
/** Writes only to a brand-new directory. A failure leaves partial evidence;
 * no automatic recursive deletion and no replacement of pre-existing work. */
export async function writeNewTree(destination: string, files: Map<string, string | Buffer>, forbidden: string[]): Promise<void> {
  const target = await assertOutside(destination, forbidden);
  if (await exists(target)) fail('destination déjà existante; choisir un nouveau dossier');
  for (const name of files.keys()) relativePath(name);
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  await mkdir(target, { mode: 0o700 });
  for (const [name, content] of files) {
    const file = path.join(target, name);
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    await writeFile(file, content, { flag: 'wx', mode: 0o600 });
  }
}
