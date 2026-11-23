import { writeFile } from 'node:fs/promises';
import { DEFAULT_THEME_CSS } from '@theme-tools/themes/css';

const banner = '/* Generated from @theme-tools/themes. Do not edit directly. */\n';
const adapters = `
:root {
  --musicblobs-primary: var(--primary, #62d6b8);
  --musicblobs-surface: var(--card, #203045);
  --musicblobs-text: var(--foreground, #ffffff);
}
`;
const css = `${banner}${DEFAULT_THEME_CSS.trim()}${adapters}`;

await Promise.all([
  writeFile(new URL('../src/theme/theme-tools.scss', import.meta.url), css),
  writeFile(new URL('../src-web/theme/theme-tools.scss', import.meta.url), css),
]);
