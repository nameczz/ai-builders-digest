import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const output = fileURLToPath(new URL('../out/', import.meta.url));
await rm(output, { recursive: true, force: true });
await cp(new URL('../public/', import.meta.url), output, { recursive: true });

// Keep the original paths for existing clients. Only content-addressed URLs get a long cache lifetime.
async function versionEntry(entry, directory, filenames) {
  const index = join(output, entry);
  let html = await readFile(index, 'utf8');
  const target = join(output, directory, 'static');
  await mkdir(target);
  for (const filename of filenames) {
    const body = await readFile(join(output, directory, filename));
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 12);
    const ext = extname(filename);
    const version = filename.slice(0, -ext.length) + '-' + hash + ext;
    await writeFile(join(target, version), body);
    html = html.replaceAll('/' + directory + '/' + filename, '/' + directory + '/static/' + version);
  }
  await writeFile(index, html);
}

await versionEntry('index.html', 'home', await readdir(join(output, 'home')));
await versionEntry('numberblocks/index.html', 'numberblocks', ['game.css', 'puppets-6-10.js', 'block-cast.js', 'lessons.js', 'screens.js', 'game.js']);
