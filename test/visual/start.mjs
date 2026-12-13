import { preview } from 'vite';

export default async function start(config) {
  const url = new URL(config.projects[0].use.baseURL);
  if (url.href === (process.env.WILD_VISUAL_URL && new URL(process.env.WILD_VISUAL_URL).href)) return;
  const server = await preview({ build: { outDir: 'site-dist' },
    preview: { host: '127.0.0.1', port: Number(url.port), strictPort: true } });
  return () => server.close();
}
