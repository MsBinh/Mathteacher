const test = require('node:test');
const assert = require('node:assert/strict');
const { shared, destination } = require('./route.js');
test('default opens the single school LMS', () => assert.equal(destination(''), shared));
test('valid invite is preserved without unrelated parameters', () => assert.equal(destination('?join=abC123&other=secret'), shared+'?join=ABC123'));
test('invalid invite does not redirect', () => assert.equal(destination('?join=bad'), null));
test('legacy and hub integration remain available', () => {
  assert.equal(destination('?legacy=1'), 'lms-legacy.html');
  assert.equal(destination('?from=ntb-hub&x=1'), 'lms-legacy.html?from=ntb-hub&x=1');
});
test('gateway can be viewed without redirect', () => assert.equal(destination('?stay=1'), null));
test('external redirect cannot be injected', () => assert.equal(destination('?next=https://evil.example'), shared));
