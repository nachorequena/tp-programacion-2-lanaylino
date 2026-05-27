/**
 * Dev server: sirve los archivos estáticos del frontend en :5500 y proxea
 * /api/* al backend en :4000. Esto es necesario porque el backend no tiene
 * CORS habilitado y CLAUDE.md prohíbe modificarlo, así que la única forma
 * de que el navegador haga fetch al backend es estar en el mismo origen
 * que el dev server.
 *
 * Uso: node dev-server.cjs   (desde /frontend/)
 *      node frontend/dev-server.cjs   (desde la raíz del proyecto)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.FRONTEND_PORT || 5500);
const BACKEND_PORT = Number(process.env.BACKEND_PORT || 4000);
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.mjs':  'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
};

function proxyToBackend(req, res) {
  const headers = { ...req.headers };
  delete headers.host;
  delete headers.origin;
  delete headers.referer;

  const options = {
    host: '127.0.0.1',
    port: BACKEND_PORT,
    method: req.method,
    path: req.url,
    headers,
  };

  const upstream = http.request(options, (upRes) => {
    res.writeHead(upRes.statusCode || 502, upRes.headers);
    upRes.pipe(res);
  });

  upstream.on('error', (err) => {
    console.error(`[proxy] ${req.method} ${req.url} -> backend error:`, err.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
    }
    res.end(JSON.stringify({
      codigo: -1,
      mensaje: `Backend no disponible en :${BACKEND_PORT}. ${err.message}`,
      payload: [],
    }));
  });

  req.pipe(upstream);
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath.endsWith('/')) urlPath += 'index.html';

  const safePath = path.normalize(urlPath).replace(/^([\/\\])+/, '');
  const filePath = path.join(ROOT, safePath);

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`404 - ${urlPath} no encontrado`);
      return;
    }
    if (stat.isDirectory()) {
      res.writeHead(302, { Location: urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath + '/' });
      res.end();
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return proxyToBackend(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end('Method Not Allowed');
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Frontend dev server: http://127.0.0.1:${PORT}`);
  console.log(`Proxy:               /api/* -> http://127.0.0.1:${BACKEND_PORT}`);
});
