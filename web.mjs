import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReadStream } from 'node:fs';
import { cp, mkdir, stat } from 'node:fs/promises';

const root = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const assets = ['index.html', 'styles.css', 'app.js', 'icons.js', 'composer.js', 'install.js', 'install.css', 'assets', 'engine', 'platforms/README.md', 'platforms/typeshow-rime.zip', 'platforms/personalize.js', 'platforms/package-worker.js', 'platforms/vendor/fflate.js', 'platforms/vendor/fflate-LICENSE'];
const dist = path.join(root, 'dist');
if (args.includes('--build')) {
  await mkdir(dist, { recursive: true });
  for (const file of assets) await cp(path.join(root, file), path.join(dist, file), { recursive: true });
  console.log('网页工作台已构建到 dist/');
} else {
  const dir = args.includes('--preview') ? dist : root;
  const option = (name, fallback) => {
    const position = args.indexOf(name);
    return position >= 0 && args[position + 1] && !args[position + 1].startsWith('--') ? args[position + 1] : fallback;
  };
  const host = option('--host', '127.0.0.1');
  const port = Number(option('--port', process.env.PORT || 5173));
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.tsv': 'text/tab-separated-values; charset=utf-8', '.zip': 'application/zip', '.md': 'text/plain; charset=utf-8' };
  const server = http.createServer(async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
      const file = path.resolve(dir, relative);
      const allowed = assets.some(asset => relative === asset || (['assets', 'engine'].includes(asset) && relative.startsWith(asset + '/')));
      if (!allowed || !file.startsWith(dir + path.sep) || relative.split('/').some(part => part.startsWith('.'))) { res.writeHead(404).end(); return; }
      const info = await stat(file);
      if (!info.isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      if (req.method === 'HEAD') res.end(); else createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
  });
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, host, () => console.log('竹序输入法已启动 http://' + host + ':' + server.address().port));
}
