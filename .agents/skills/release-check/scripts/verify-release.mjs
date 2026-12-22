import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
  else console.log(`PASS: ${message}`);
}

// 1. Required PWA build outputs
const requiredFiles = ['index.html', 'manifest.webmanifest', 'sw.js', 'icons/icon.svg'];
for (const rel of requiredFiles) {
  const full = path.join(distDir, rel);
  check(fs.existsSync(full) && fs.statSync(full).size > 0, `dist/${rel} exists and is non-empty`);
}

// 2. Production CSP verification
const htmlPath = path.join(distDir, 'index.html');
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  check(html.includes('http-equiv="Content-Security-Policy"'), 'Production CSP meta tag present');
  check(html.includes("script-src 'self'"), "CSP enforces script-src 'self'");
  check(html.includes("object-src 'none'"), "CSP enforces object-src 'none'");
  check(!html.includes('user-scalable=no'), 'Viewport allows pinch-to-zoom accessibility');
}

// 3. Service Worker verification
const swPath = path.join(distDir, 'sw.js');
if (fs.existsSync(swPath)) {
  const sw = fs.readFileSync(swPath, 'utf8');
  check(/CACHE_NAME\s*=\s*['"]cuteplants-pwa-v\d+['"]/.test(sw), 'Service worker has versioned CACHE_NAME');
  check(sw.includes('url.origin !== self.location.origin'), 'Service worker restricts caching to same-origin');
}

// 4. Main JS chunk gzip size budget (<= 110 kB)
const assetsDir = path.join(distDir, 'assets');
if (fs.existsSync(assetsDir)) {
  const entryJs = fs
    .readdirSync(assetsDir)
    .find((f) => /^index-.*\.js$/.test(f));
  check(Boolean(entryJs), 'Main entry JS bundle found');
  if (entryJs) {
    const raw = fs.readFileSync(path.join(assetsDir, entryJs));
    const gzipKb = +(zlib.gzipSync(raw).length / 1024).toFixed(2);
    check(gzipKb <= 110, `Main entry JS gzip size (${gzipKb} kB) within 110 kB budget`);
  }
}

if (failures.length > 0) {
  console.error('\nRelease check FAILED:');
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}

console.log('\nAll release artifact checks PASSED.');
