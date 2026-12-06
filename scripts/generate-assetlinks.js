'use strict';

const fs = require('node:fs');
const path = require('node:path');

const fingerprint = process.argv[2];
const packageName = process.argv[3] || 'io.github.yqboop.bugtrace';

if (!fingerprint) {
  console.error('Usage: node scripts/generate-assetlinks.js "AA:BB:CC:...:FF" [package.name]');
  process.exit(1);
}

const normalized = fingerprint.replace(/:/g, '').toUpperCase();
if (!/^[0-9A-F]{64}$/.test(normalized)) {
  console.error('Fingerprint must be a SHA-256 value with 32 colon-separated bytes or 64 hex characters.');
  process.exit(1);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(packageName)) {
  console.error('Invalid Android package name.');
  process.exit(1);
}

const formatted = normalized.match(/.{2}/g).join(':');
const payload = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: packageName,
      sha256_cert_fingerprints: [formatted],
    },
  },
];

const root = path.resolve(__dirname, '..');
const storeDir = path.join(root, 'store');
const wellKnownDir = path.join(root, '.well-known');
fs.mkdirSync(storeDir, { recursive: true });
fs.mkdirSync(wellKnownDir, { recursive: true });
const json = JSON.stringify(payload, null, 2) + '\n';
fs.writeFileSync(path.join(storeDir, 'assetlinks.json'), json);
fs.writeFileSync(path.join(wellKnownDir, 'assetlinks.json'), json);
console.log('Generated store/assetlinks.json and .well-known/assetlinks.json');
console.log('For a custom domain, deploy .well-known/assetlinks.json at the domain root.');
