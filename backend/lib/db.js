'use strict';
/* Koneksyon sa database.
   - Sa Vercel/produksyon: Postgres (Neon) gamit ang DATABASE_URL
   - Sa local dev/test: dev-server.js ang naglalagay ng local Postgres (PGlite) sa global.__CAL_DB__ */

let pool;

function getDb() {
  if (global.__CAL_DB__) return global.__CAL_DB__;
  if (!pool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) {
      throw new Error('DATABASE_URL is not set. Connect a Postgres database (Neon) to the project.');
    }
    const { Pool } = require('pg');
    pool = new Pool({ connectionString: url, max: 1, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 });
    pool.on('error', () => { /* huwag mag-crash kapag naputol ang idle na koneksyon */ });
  }
  return pool;
}

async function query(text, params) {
  const r = await getDb().query(text, params || []);
  return r.rows;
}

module.exports = { query };
