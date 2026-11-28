import { readdirSync } from 'node:fs';

for (const dosya of readdirSync(new URL('./', import.meta.url)).sort()) {
  if (dosya.endsWith('.test.js')) await import('./' + dosya);
}
