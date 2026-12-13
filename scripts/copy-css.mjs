import { copyFile,readFile,writeFile } from 'node:fs/promises';
for (const name of ['styles.css', 'tokens.css','advanced.css']) {
  await copyFile(new URL('../src/' + name, import.meta.url), new URL('../dist/' + name, import.meta.url));
}
const styles = await readFile('src/styles.css','utf8');
await writeFile('dist/base.css', styles.replace('@import "./advanced.css";',''));
