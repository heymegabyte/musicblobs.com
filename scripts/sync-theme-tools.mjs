import { readFile, writeFile } from 'node:fs/promises';

const banner = '/* Generated from @theme-tools/themes. Do not edit directly. */\n';
const canonicalCss = await readFile(
  new URL('../node_modules/@theme-tools/themes/dist/tokens.css', import.meta.url),
  'utf8',
);
const adapters = await readFile(
  new URL(
    '../node_modules/@theme-tools/themes/src/product-adapters/musicblobs.css',
    import.meta.url,
  ),
  'utf8',
);
const css = `${banner}${canonicalCss.trim()}\n${adapters.trim()}\n`;

await Promise.all([
  writeFile(new URL('../src/theme/theme-tools.scss', import.meta.url), css),
  writeFile(new URL('../src-web/theme/theme-tools.scss', import.meta.url), css),
]);
