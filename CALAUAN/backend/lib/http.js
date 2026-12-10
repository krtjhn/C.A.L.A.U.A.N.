'use strict';
/* Maliliit na gamit para sa HTTP: error, pagpapadala ng sagot, pagbasa ng body at cookies */

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function send(res, status, data, headers) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (headers) for (const k of Object.keys(headers)) res.setHeader(k, headers[k]);
  res.end(JSON.stringify(data));
}

function sendBuffer(res, status, buf, headers) {
  res.statusCode = status;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (headers) for (const k of Object.keys(headers)) res.setHeader(k, headers[k]);
  res.end(buf);
}

async function readBody(req) {
  // Sa Vercel, may req.body na (naka-parse na). Sa local dev, babasahin natin ang stream.
  let parsed;
  try { parsed = req.body; } catch (e) { throw new HttpError(400, 'Invalid JSON'); }
  if (parsed !== undefined) return parsed && typeof parsed === 'object' ? parsed : {};
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 3 * 1024 * 1024) throw new HttpError(413, 'Request is too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { throw new HttpError(400, 'Invalid JSON'); }
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

module.exports = { HttpError, send, sendBuffer, readBody, parseCookies };
