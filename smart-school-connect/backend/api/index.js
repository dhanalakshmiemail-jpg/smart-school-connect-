// Vercel serverless entry point. The Express app is compiled to dist/ by `npm run build`.
const mod = require('../dist/app');
module.exports = mod.default || mod;
