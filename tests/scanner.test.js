'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const scanner = require('../scanner.js');

function ruleIds(code, language) {
  return scanner.analyze(code, language).map((finding) => finding.ruleId);
}

test('detects a hardcoded secret', () => {
  const ids = ruleIds('const API_KEY = "sk-live-123456789";', 'javascript');
  assert.ok(ids.includes('BT101'));
});

test('detects SQL constructed from a string plus input', () => {
  const code = 'const query = "SELECT * FROM users WHERE id = " + id;';
  const ids = ruleIds(code, 'javascript');
  assert.ok(ids.includes('BT102'));
});

test('detects dynamic eval but ignores eval in a string or comment', () => {
  assert.ok(ruleIds('eval(raw);', 'javascript').includes('BT103'));
  assert.equal(ruleIds('const text = "eval(raw)";', 'javascript').includes('BT103'), false);
  assert.equal(ruleIds('// eval(raw);', 'javascript').includes('BT103'), false);
});

test('does not report loose equality inside a string or comment', () => {
  const code = [
    'const label = "a == b";',
    '// value == other',
    'const result = left === right;',
  ].join('\n');
  assert.equal(ruleIds(code, 'javascript').includes('BT106'), false);
});

test('detects real loose equality and innerHTML assignment', () => {
  const code = [
    'if (value == null) {',
    '  target.innerHTML = value;',
    '}',
  ].join('\n');
  const ids = ruleIds(code, 'javascript');
  assert.ok(ids.includes('BT106'));
  assert.ok(ids.includes('BT104'));
});

test('clean JavaScript produces no findings', () => {
  const code = [
    'const add = (a, b) => a + b;',
    'function greet(name) { return `Hello ${name}`; }',
    'console.log(add(1, 2));',
  ].join('\n');
  assert.deepEqual(scanner.analyze(code, 'javascript'), []);
  assert.equal(scanner.calculateScore([]), 100);
});

test('detects Python security and reliability issues', () => {
  const code = [
    'def load_user(options=[]):',
    '    try:',
    '        subprocess.run(command, shell=True)',
    '    except:',
    '        print("failed")',
  ].join('\n');
  const ids = ruleIds(code, 'python');
  assert.ok(ids.includes('BT201'));
  assert.ok(ids.includes('BT202'));
  assert.ok(ids.includes('BT203'));
});

test('detects Java empty catch and string reference comparison', () => {
  const code = [
    'try {',
    '  load();',
    '} catch (Exception e) {}',
    'if (id == "admin") { grantAccess(); }',
  ].join('\n');
  const ids = ruleIds(code, 'java');
  assert.ok(ids.includes('BT301'));
  assert.ok(ids.includes('BT302'));
});

test('includes the file path and keeps findings unique across files', () => {
  const code = 'const API_KEY = "sk-live-123456789";';
  const first = scanner.analyze(code, 'javascript', { file: 'src/a.js' });
  const second = scanner.analyze(code, 'javascript', { file: 'src/b.js' });
  assert.equal(first[0].file, 'src/a.js');
  assert.notEqual(first[0].id, second[0].id);
});

test('counts and scores findings consistently', () => {
  const findings = [
    { severity: 'high' },
    { severity: 'medium' },
    { severity: 'low' },
  ];
  assert.deepEqual(scanner.countFindings(findings), { high: 1, medium: 1, low: 1, total: 3 });
  assert.equal(scanner.calculateScore(findings), 73);
});
