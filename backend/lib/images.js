'use strict';
/* Mga larawan (profile at report) na naka-save sa database bilang base64.
   Nire-resize na ito ng browser bago i-upload, kaya maliit lang. */
const { query } = require('./db');
const { HttpError } = require('./http');

const MAX_AVATAR = 300 * 1024;
const MAX_PHOTO = 700 * 1024;

function startsWith(buf, bytes) { return bytes.every((b, i) => buf[i] === b); }

function parseDataUrl(s, maxBytes) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof s === 'string' ? s : '');
  if (!m) throw new HttpError(400, 'Unsupported image. Please use a JPG, PNG or WEBP photo.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > maxBytes) throw new HttpError(413, 'That photo is too large. Please choose a smaller one.');
  const ok = (m[1] === 'image/jpeg' && startsWith(buf, [0xff, 0xd8, 0xff])) ||
    (m[1] === 'image/png' && startsWith(buf, [0x89, 0x50, 0x4e, 0x47])) ||
    (m[1] === 'image/webp' && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP');
  if (!ok) throw new HttpError(400, 'The file is not a valid image.');
  return { mime: m[1], b64: m[2] };
}

async function saveImage(dataUrl, kind) {
  const { mime, b64 } = parseDataUrl(dataUrl, kind === 'avatar' ? MAX_AVATAR : MAX_PHOTO);
  const rows = await query('INSERT INTO images (mime, data) VALUES ($1, $2) RETURNING id', [mime, b64]);
  return rows[0].id;
}

async function deleteImages(ids) {
  const clean = ids.filter((n) => Number.isInteger(n));
  if (!clean.length) return;
  await query(`DELETE FROM images WHERE id IN (${clean.join(',')})`);
}

async function getImage(id) {
  const rows = await query('SELECT mime, data FROM images WHERE id = $1', [id]);
  if (!rows[0]) return null;
  return { mime: rows[0].mime, buf: Buffer.from(rows[0].data, 'base64') };
}

module.exports = { saveImage, deleteImages, getImage };
