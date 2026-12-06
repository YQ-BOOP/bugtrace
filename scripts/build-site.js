'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const releaseRoot = path.join(root, 'release');
const site = path.join(releaseRoot, 'site');
const files = [
  'index.html', 'styles.css', 'scanner.js', 'app.js', 'manifest.webmanifest', 'sw.js',
  'favicon.svg', 'privacy.html', 'README.md', 'STORE_LISTING.md', 'RELEASE-READINESS-0.4.0.md', '_headers',
  'netlify.toml', 'vercel.json', 'server.js', 'launch.vbs', 'start-bugtrace.cmd',
  '停止本地服务.cmd', 'preview.png', 'package.json', 'robots.txt', 'sitemap.xml',
  ...fs.readdirSync(root).filter((name) => /^indexnow-[a-f0-9]{32}\.txt$/.test(name))
];

fs.mkdirSync(releaseRoot, { recursive: true });
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(path.join(site, 'icons'), { recursive: true });
fs.mkdirSync(path.join(site, 'screenshots'), { recursive: true });

for (const file of files) {
  fs.copyFileSync(path.join(root, file), path.join(site, file));
}
fs.cpSync(path.join(root, 'icons'), path.join(site, 'icons'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'screenshots'), path.join(site, 'screenshots'), { recursive: true, force: true });
fs.writeFileSync(path.join(site, '.nojekyll'), '');

console.log(`Static site staged at ${site}`);


