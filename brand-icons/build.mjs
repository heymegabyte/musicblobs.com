import { copyFile, mkdir, writeFile } from 'node:fs/promises';

const assets = new URL('./.build/', import.meta.url);
const source = new URL('../src/assets/icon/', import.meta.url);
const destination = new URL('assets/icon/', assets);
const icons = [
  'android-chrome-192x192.png',
  'android-chrome-512x512.png',
  'apple-touch-icon.png',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'favicon.ico',
];

await mkdir(destination, { recursive: true });
await Promise.all(icons.map((name) => copyFile(new URL(name, source), new URL(name, destination))));
await writeFile(new URL('_headers', assets), '/*\n  Cache-Control: public, max-age=0, must-revalidate\n  X-Content-Type-Options: nosniff\n');
