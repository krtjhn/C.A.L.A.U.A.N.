'use strict';
/* Ang nag-iisang serverless function ng project. Lahat ng /api/... ay dumadaan dito (tingnan ang vercel.json). */
const { handler } = require('../backend/lib/router');
module.exports = handler;
