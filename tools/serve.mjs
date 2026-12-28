// A tiny file server for this folder, only for this computer: npm start [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
export const serve = (port) => new Promise((resolve, reject) => {
  const server = createServer(async (req, res) => {
    try {
      const path = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (!path.startsWith(root)) throw new Error('outside');
      const file = path.endsWith(sep) ? join(path, 'index.html') : path;
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': `${TYPES[extname(file)] ?? 'application/octet-stream'}; charset=utf-8` }).end(body);
    } catch { res.writeHead(404).end('Not found'); }
  });
  server.on('error', reject);
  server.listen(port, '127.0.0.1', () => resolve(server));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2]) || 8420;
  try { await serve(port); console.log(`Picture Routine: http://127.0.0.1:${port}/  (Ctrl+C to stop)`); } catch (e) {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: npm start ${port + 1}` : e.message);
    process.exitCode = 1;
  }
}
