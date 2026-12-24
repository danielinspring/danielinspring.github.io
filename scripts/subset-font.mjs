// Writes a copy of Wanted Sans that holds only the characters this site uses.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const source = 'node_modules/@fontsource-variable/wanted-sans/files/wanted-sans-korean-wght-normal.woff2';
const target = 'src/assets/fonts/wanted-sans-subset.woff2';

const files = (await readdir('src', { recursive: true })).filter((f) => /\.(astro|ts)$/.test(f));
const text = (await Promise.all(files.map((f) => readFile(join('src', f), 'utf8')))).join('');
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

const font = await subsetFont(await readFile(source), ascii + text, { targetFormat: 'woff2' });
await mkdir('src/assets/fonts', { recursive: true });
await writeFile(target, font);
console.log(`${target}: ${(font.length / 1024).toFixed(0)} KB, ${new Set(text).size} characters`);
