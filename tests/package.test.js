const assert = require('node:assert/strict');
const test = require('node:test');

const pkg = require('../package.json');

test('package metadata is ready for npm installation', () => {
  assert.equal(pkg.name, '@huaweicloud-mate/hcopen-cli');
  assert.equal(pkg.bin.hcopen, 'bin/hcopen.js');
  assert.equal(pkg.publishConfig.access, 'public');
  assert.deepEqual(pkg.files, ['bin', 'src', 'data', 'assets', 'README.md']);
  assert.equal(pkg.engines.node, '>=18');
  assert.match(pkg.repository.url, /github\.com[:/]+huaweicloud-mate\/hcopen-cli\.git/);
});
