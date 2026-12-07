/**
 * Static hosts serve /calendar from dist/calendar/index.html but not from
 * dist/calendar.html. Expo's static export writes flat .html files, so mirror
 * every route into a directory index copy to keep deep links working.
 */
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'dist';
const entries = await readdir(dir);
let created = 0;

for (const name of entries) {
  if (!name.endsWith('.html')) continue;
  const base = name.slice(0, -'.html'.length);
  if (base === 'index' || base.startsWith('+') || base.startsWith('_')) continue;
  const target = join(dir, base);
  await mkdir(target, { recursive: true });
  await copyFile(join(dir, name), join(target, 'index.html'));
  created += 1;
}

console.log(`static route directories: ${created}`);
