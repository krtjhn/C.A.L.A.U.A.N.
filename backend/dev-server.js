'use strict';
/* Pang-local na pagpapatakbo: node dev-server.js  (o: npm start)
   Walang kailangang i-setup na database. Gumagamit ito ng local Postgres (PGlite)
   at inaalala ang data sa folder na .data/. May demo accounts ito. */
const http = require('http');
const fs = require('fs');
const path = require('path');

if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
  const { PGlite } = require('@electric-sql/pglite');
  if (process.env.DEV_DB === 'memory') {
    global.__CAL_DB__ = new PGlite();
  } else {
    const dir = path.join(__dirname, '.data', 'pglite');
    fs.mkdirSync(dir, { recursive: true });
    global.__CAL_DB__ = new PGlite(dir);
  }
  if (process.env.SEED_DEMO === undefined) process.env.SEED_DEMO = '1';
}

const { handler } = require('./lib/router');
const PUBLIC = path.join(__dirname, '..', 'frontend');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain' };

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return handler(req, res);
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(PUBLIC, path.normalize(rel));
    if (!file.startsWith(PUBLIC)) { res.statusCode = 403; return res.end('Forbidden'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.statusCode = 404; return res.end('Not found'); }
      res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(data);
    });
  });
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createServer().listen(port, () => {
    console.log(`\n  C.A.L.A.U.A.N. is running:  http://localhost:${port}\n`);
    if (process.env.SEED_DEMO === '1') console.log('  Demo accounts: maria / maria123 (resident), jun / jun123 (collector), municipal / admin123 (admin)\n');
  });
}
module.exports = { createServer };
