import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, validateRelease } from '../scripts/build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

async function withDestination(run) {
  const temporary = await mkdtemp(path.join(tmpdir(), 'swaralens-build-test-'));
  try { await run(path.join(temporary, 'release')); }
  finally { await rm(temporary, { recursive: true, force: true }); }
}

test('release includes only public runtime assets, musical sources and license', async () => {
  await withDestination(async (destination) => {
    await build(destination);
    assert.deepEqual((await readdir(destination)).sort(), ['.swaralens-build', 'LICENSE', 'demo', 'docs', 'index.html', 'js', 'style.css']);
    assert.deepEqual(await readdir(path.join(destination, 'docs')), ['RAGA_SOURCES.md']);
    for (const directory of ['js', 'demo']) {
      assert.deepEqual((await readdir(path.join(destination, directory))).sort(), (await readdir(path.join(root, directory))).sort());
    }
    for (const file of ['index.html', 'style.css', 'LICENSE', 'docs/RAGA_SOURCES.md', 'demo/demos.json']) {
      assert.deepEqual(await readFile(path.join(destination, file)), await readFile(path.join(root, file)));
    }
    await validateRelease(destination);
  });
});

test('release validates local HTML, module imports, and demo audio references', async () => {
  await withDestination(async (destination) => {
    await build(destination);
    for (const relative of ['style.css', 'js/pitch.js', 'demo/yaman-clean.wav', 'docs/RAGA_SOURCES.md']) {
      const target = path.join(destination, relative);
      const bytes = await readFile(target);
      await rm(target);
      await assert.rejects(validateRelease(destination), /Missing release asset/);
      await writeFile(target, bytes);
    }
  });
});

test('repeated builds remove stale output while preserving source assets', async () => {
  await withDestination(async (destination) => {
    await build(destination);
    const before = await readFile(path.join(root, 'demo/yaman-clean.wav'));
    await writeFile(path.join(destination, 'stale-private-note.txt'), 'must not ship');
    await build(destination);
    await assert.rejects(stat(path.join(destination, 'stale-private-note.txt')), { code: 'ENOENT' });
    assert.deepEqual(await readFile(path.join(root, 'demo/yaman-clean.wav')), before);
  });
});

test('build refuses destinations that could replace project sources or their ancestors', async () => {
  for (const destination of [path.parse(root).root, root, path.dirname(root), path.join(root, 'js'), path.join(root, 'demo/release')]) {
    await assert.rejects(build(destination), /Unsafe build destination/);
  }
});

test('build refuses source destinations hidden behind a parent symlink', async () => {
  await withDestination(async (destination) => {
    await symlink(root, destination, 'dir');
    await assert.rejects(build(path.join(destination, 'js')), /Unsafe build destination/);
  });
});

test('build preserves existing unowned destinations and allows empty directories', async () => {
  await withDestination(async (destination) => {
    await mkdir(destination);
    await writeFile(path.join(destination, 'keep.txt'), 'private');
    await assert.rejects(build(destination), /Refusing to replace an unowned/);
    assert.equal(await readFile(path.join(destination, 'keep.txt'), 'utf8'), 'private');
    await rm(path.join(destination, 'keep.txt'));
    await build(destination);
    await validateRelease(destination);
  });
});
