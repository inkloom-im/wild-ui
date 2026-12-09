import { copyFile } from 'node:fs/promises';
for (const name of ['styles.css', 'tokens.css']) {
  await copyFile(new URL('../src/' + name, import.meta.url), new URL('../dist/' + name, import.meta.url));
}
