// Lager webOS Homebrew-manifestet som ligger ved siden av IPK-filen i en release.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const REPO = process.env.GITHUB_REPOSITORY || 'kamia033/Amplitude';
const app = JSON.parse(readFileSync('public/appinfo.json', 'utf8'));
const ipk = readdirSync('.').find((f) => f === `${app.id}_${app.version}_all.ipk`);
if (!ipk) throw new Error(`Fant ikke ${app.id}_${app.version}_all.ipk. Har du kjørt npm run package?`);

const manifest = {
  id: app.id,
  version: app.version,
  type: app.type,
  title: app.title,
  appDescription: 'Navidrome music player for TVs',
  iconUri: `https://github.com/${REPO}/releases/latest/download/largeIcon.png`,
  sourceUrl: `https://github.com/${REPO}`,
  rootRequired: false,
  ipkUrl: ipk,
  ipkHash: { sha256: createHash('sha256').update(readFileSync(ipk)).digest('hex') },
};

const out = `${app.id}.manifest.json`;
writeFileSync(out, JSON.stringify(manifest) + '\n');
console.log(`Wrote ${out}`);
