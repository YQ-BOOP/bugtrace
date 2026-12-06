'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const keyFile = fs.readdirSync(root).find((name) => /^indexnow-[a-f0-9]{32}\.txt$/.test(name));
if (!keyFile) {
  console.error('IndexNow key file not found.');
  process.exit(1);
}
const key = fs.readFileSync(path.join(root, keyFile), 'utf8').trim();
const baseUrl = 'https://yq-boop.github.io/bugtrace/';
const payload = {
  host: 'yq-boop.github.io',
  key,
  keyLocation: `${baseUrl}${keyFile}`,
  urlList: [baseUrl, `${baseUrl}privacy.html`],
};

fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
})
  .then(async (response) => {
    console.log(`IndexNow status: ${response.status} ${response.statusText}`);
    if (!response.ok) {
      console.error(await response.text());
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

