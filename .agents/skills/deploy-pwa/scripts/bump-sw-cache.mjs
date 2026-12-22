import fs from 'node:fs';
import path from 'node:path';

const swPath = path.join(process.cwd(), 'public', 'sw.js');
const dryRun = process.argv.includes('--dry-run');

if (!fs.existsSync(swPath)) {
  console.error('Error: public/sw.js not found.');
  process.exit(1);
}

const content = fs.readFileSync(swPath, 'utf8');
const match = content.match(/(CACHE_NAME\s*=\s*['"]cuteplants-pwa-v)(\d+)(['"])/);

if (!match) {
  console.error('Error: Could not find cuteplants-pwa-v<N> CACHE_NAME in public/sw.js');
  process.exit(1);
}

const currentVersion = Number(match[2]);
const nextVersion = currentVersion + 1;
const updated = content.replace(match[0], `${match[1]}${nextVersion}${match[3]}`);

if (dryRun) {
  console.log(`[dry-run] Would bump CACHE_NAME: cuteplants-pwa-v${currentVersion} -> cuteplants-pwa-v${nextVersion}`);
  process.exit(0);
}

fs.writeFileSync(swPath, updated, 'utf8');
console.log(`Bumped CACHE_NAME: cuteplants-pwa-v${currentVersion} -> cuteplants-pwa-v${nextVersion}`);
