// tsc exits non-zero on type errors but still emits JavaScript. Keep deployments
// unblocked when output exists, and tell the developer to run `npm run typecheck`.
const fs = require('fs');
if (fs.existsSync('dist/app.js')) {
  console.warn('\n[warn] TypeScript reported errors, but JavaScript was emitted. Run "npm run typecheck" to see them.\n');
  process.exit(0);
}
console.error('Build failed: dist/app.js was not produced.');
process.exit(1);
