import { copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const defaultDestination = path.join(root, 'dist');
const marker = '.swaralens-build';
const markerContent = 'SwaraLens static release v1\n';

async function canonicalPath(target) {
  try { return await realpath(target); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return path.join(await canonicalPath(path.dirname(target)), path.basename(target));
  }
}

async function checkDestination(output) {
  const source = await realpath(root);
  const canonical = await canonicalPath(output);
  const relative = path.relative(source, canonical);
  if (!relative || relative === '..' || canonical === path.parse(canonical).root || source.startsWith(canonical + path.sep)
      || (!relative.startsWith('..' + path.sep) && canonical !== path.join(source, 'dist'))) {
    throw new Error(`Unsafe build destination: ${output}`);
  }
  let entries;
  try { entries = await readdir(output); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  if (!entries.length) return;
  let owned = false;
  try { owned = await readFile(path.join(output, marker), 'utf8') === markerContent; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (!owned) throw new Error(`Refusing to replace an unowned build destination: ${output}`);
}

async function requireAsset(directory, relative) {
  const target = path.resolve(directory, relative);
  if (!target.startsWith(path.resolve(directory) + path.sep)) throw new Error(`Asset escapes release: ${relative}`);
  try {
    if (!(await stat(target)).isFile()) throw new Error('Not a file');
  } catch {
    throw new Error(`Missing release asset: ${relative}`);
  }
}

export async function validateRelease(directory) {
  const html = await readFile(path.join(directory, 'index.html'), 'utf8');
  for (const [, reference] of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(reference)) continue;
    await requireAsset(directory, reference.split(/[?#]/)[0]);
  }
  for (const name of await readdir(path.join(directory, 'js'))) {
    const javascript = await readFile(path.join(directory, 'js', name), 'utf8');
    for (const [, reference] of javascript.matchAll(/\b(?:from\s*|import\s*)['"]([^'"]+)['"]/g)) {
      if (reference.startsWith('.')) await requireAsset(directory, path.join('js', reference));
    }
  }
  const css = await readFile(path.join(directory, 'style.css'), 'utf8');
  for (const [, reference] of css.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)) {
    if (!/^(?:[a-z]+:|\/\/|#)/i.test(reference)) await requireAsset(directory, reference.split(/[?#]/)[0]);
  }
  const demos = JSON.parse(await readFile(path.join(directory, 'demo/demos.json'), 'utf8'));
  for (const demo of demos) await requireAsset(directory, path.join('demo', demo.file));
}

/** Package an allowlist of public files; importing this module never builds. */
export async function build(destination = defaultDestination) {
  const output = path.resolve(destination);
  await checkDestination(output);
  await mkdir(path.dirname(output), { recursive: true });
  const staging = await mkdtemp(path.join(path.dirname(output), '.swaralens-build-'));
  try {
    for (const file of ['index.html', 'style.css', 'LICENSE', 'docs/RAGA_SOURCES.md']) {
      await mkdir(path.dirname(path.join(staging, file)), { recursive: true });
      await copyFile(path.join(root, file), path.join(staging, file));
    }
    for (const [directory, extension] of [['js', /\.js$/], ['demo', /\.(?:wav|json)$/]]) {
      await mkdir(path.join(staging, directory));
      for (const entry of await readdir(path.join(root, directory), { withFileTypes: true })) {
        if (entry.isFile() && extension.test(entry.name)) {
          await copyFile(path.join(root, directory, entry.name), path.join(staging, directory, entry.name));
        }
      }
    }
    await writeFile(path.join(staging, marker), markerContent);
    await validateRelease(staging);
    await rm(output, { recursive: true, force: true });
    await rename(staging, output);
    return output;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build().then((destination) => console.log(`Validated static release: ${destination}`)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
