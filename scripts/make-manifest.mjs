// Lager webOS Homebrew-manifestet som ligger ved siden av IPK-filen i en release.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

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

// Eget Homebrew-repo: Homebrew Channel leser en apps.json med alle pakker.
const tag = process.env.GITHUB_REF_NAME || `v${app.version}`;
const release = `https://github.com/${REPO}/releases/download/${tag}`;
const catalog = {
  paging: { page: 1, count: 1, maxPage: 1, itemsTotal: 1, prevUrl: null, nextUrl: null },
  packages: [
    {
      id: app.id,
      title: app.title,
      iconUri: manifest.iconUri,
      manifestUrl: `${release}/${out}`,
      manifest: { ...manifest, ipkUrl: `${release}/${ipk}` },
      pool: 'main',
      category: 'homemedia',
      shortDescription: manifest.appDescription,
    },
  ],
};
mkdirSync('site', { recursive: true });
writeFileSync('site/apps.json', JSON.stringify(catalog, null, 2) + '\n');
console.log('Wrote site/apps.json');
