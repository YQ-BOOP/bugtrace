'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const failures = [];

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

function requireFile(file) {
  if (!fs.existsSync(path.join(root, file))) failures.push(`missing file: ${file}`);
}

function checkSyntax(file) {
  try {
    new vm.Script(read(file), { filename: file });
  } catch (error) {
    failures.push(`syntax error in ${file}: ${error.message}`);
  }
}

const pkg = JSON.parse(read('package.json'));
const manifest = JSON.parse(read('manifest.webmanifest'));

[
  'index.html', 'styles.css', 'scanner.js', 'app.js', 'server.js', 'sw.js', 'robots.txt', 'sitemap.xml',
  'manifest.webmanifest', 'privacy.html', 'README.md', 'STORE_LISTING.md',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/icon-1024.png', 'icons/bugtrace.ico', 'store/assetlinks.template.json', 'STORE_PUBLISHING.md',
].forEach(requireFile);

['scanner.js', 'app.js', 'server.js', 'sw.js'].forEach(checkSyntax);

if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) failures.push('package version is not semver');
if (manifest.display !== 'standalone') failures.push('manifest display must be standalone');
if (!manifest.icons || manifest.icons.length < 3) failures.push('manifest requires install icons');

const html = read('index.html');
if (html.indexOf('scanner.js') < 0 || html.indexOf('scanner.js') > html.indexOf('app.js')) {
  failures.push('scanner.js must load before app.js');
}
if (!html.includes(`v${pkg.version}`)) failures.push('index.html version does not match package.json');

const sw = read('sw.js');
if (!sw.includes(`bugtrace-shell-v${pkg.version}`)) failures.push('service worker cache version does not match package.json');
if (!sw.includes("'./scanner.js'")) failures.push('service worker does not cache scanner.js');
if (!html.includes('projectInput')) failures.push('index.html is missing project import controls');
if (!read('app.js').includes('handleProjectFiles')) failures.push('app.js is missing project scanning support');
if (!read('scanner.js').includes('maskCode')) failures.push('scanner.js is missing string/comment masking');
if (!html.includes('rel="canonical"')) failures.push('index.html is missing canonical URL');
if (!html.includes('og:title')) failures.push('index.html is missing Open Graph metadata');
if (!fs.readdirSync(root).some((name) => /^indexnow-[a-f0-9]{32}\.txt$/.test(name))) failures.push('IndexNow key file is missing');

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(`BugTrace ${pkg.version} checks passed.`);



