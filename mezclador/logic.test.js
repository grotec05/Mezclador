const assert = require('node:assert/strict');
const L = require('./logic.js');

assert.equal(L.pairKey('b', 'a'), 'a+b');
assert.equal(L.pairKey('a', 'b'), 'a+b');
assert.equal(L.pairKey('a', 'a'), 'a+a');

assert.equal(L.parsePct('15,03'), 15.03);
assert.equal(L.parsePct('0.43'), 0.43);
assert.equal(L.parsePct(' 12 '), 12);
assert.equal(L.parsePct(''), null);
assert.equal(L.parsePct('abc'), null);
assert.equal(L.parsePct('101'), null);
assert.equal(L.parsePct('-1'), null);

assert.equal(L.fmtPct(15.03), '15,03 %');
assert.equal(L.fmtPct(14.2), '14,2 %');

assert.equal(L.sumPct([{ t: 'x', p: 60 }, { t: 'y', p: 40 }]), 100);
assert.equal(L.sumPct([]), 0);

assert.deepEqual(L.upsertResult([{ t: 'x', p: 10 }], 'x', 20), [{ t: 'x', p: 20 }]);
assert.deepEqual(L.upsertResult([{ t: 'x', p: 10 }], 'y', 30), [{ t: 'y', p: 30 }, { t: 'x', p: 10 }]);

assert.deepEqual(
  L.stripTropa([
    { id: 'a+b', a: 'a', b: 'b', res: [] },
    { id: 'c+d', a: 'c', b: 'd', res: [{ t: 'a', p: 5 }, { t: 'e', p: 95 }] },
    { id: 'c+e', a: 'c', b: 'e', res: [{ t: 'f', p: 100 }] },
  ], 'a'),
  { del: ['a+b'], upd: [{ id: 'c+d', res: [{ t: 'e', p: 95 }] }] }
);

console.log('ok');
