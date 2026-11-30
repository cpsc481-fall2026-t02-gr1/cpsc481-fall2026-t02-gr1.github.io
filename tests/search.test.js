// Run with: node tests/search.test.js
var assert = require('assert');
var D = require('../data/items.js');
var S = require('../js/search.js');

function ids(q) {
  return S.search(q, D.ITEMS).map(function (i) { return i.id; });
}

// finds things
assert.ok(ids('pizza').indexOf('pizza-box') >= 0, 'pizza -> pizza box');
assert.strictEqual(ids('pop can')[0], 'pop-can', 'exact start ranks first');
assert.ok(ids('ZIPLOC').indexOf('food-soiled-bag') >= 0, 'nickname + upper case');
assert.ok(ids('  coffee   cup ').indexOf('cup') >= 0, 'extra spaces');
assert.ok(ids('plastic bag').indexOf('food-soiled-bag') >= 0, 'every word has to match, any order');

// nothing found (these two are the demo "no result" searches)
assert.strictEqual(ids('bike tube').length, 0, 'bike tube has no answer');
assert.strictEqual(ids('car parts').length, 0, 'car parts has no answer');
assert.strictEqual(ids('').length, 0, 'empty query');
assert.strictEqual(ids('   ').length, 0, 'blank query');

// did you mean
assert.strictEqual(S.suggest('cardbord', D.ITEMS), 'cardboard');
assert.strictEqual(S.suggest('pizzza box', D.ITEMS), 'pizza box');
assert.strictEqual(S.suggest('batery', D.ITEMS), 'battery', 'battery beats bakery');
assert.strictEqual(S.suggest('pizaz', D.ITEMS), 'pizza', 'swapped letters');
assert.strictEqual(S.suggest('pizza', D.ITEMS), null, 'correct words get no suggestion');
assert.strictEqual(S.suggest('piz', D.ITEMS), null, 'part of a word (still typing) gets no suggestion');
assert.strictEqual(S.suggest('bike tube', D.ITEMS), null, 'no suggestion that leads nowhere');
assert.strictEqual(S.suggest('car parts', D.ITEMS), null);
assert.strictEqual(S.suggest('', D.ITEMS), null);

// items added after the heuristic evaluation (answers checked on calgary.ca)
['plastic bottle', 'water bottle', 'pop bottle', 'light bulb', 'cat litter', 'yard waste', 'leaves'].forEach(function (q) {
  assert.ok(ids(q).length > 0, q + ' must find an item');
});
assert.strictEqual(ids('plastic bottle')[0], 'plastic-bottle');
assert.strictEqual(ids('light bulb')[0], 'light-bulb');

// bin words open the bin page
assert.strictEqual(S.binFor('Recycling'), 'blue');
assert.strictEqual(S.binFor(' garbage '), 'black');
assert.strictEqual(S.binFor('compost'), 'green');
assert.strictEqual(S.binFor('blue bin'), 'blue');
assert.strictEqual(S.binFor('pizza'), null);
assert.strictEqual(S.binFor(''), null);

// two words, nothing for both together: results for each word
var each = S.searchEach('plastic spoon', D.ITEMS);
assert.deepStrictEqual(each.words, ['plastic'], 'only the word that finds something is listed');
assert.ok(each.results.length > 0, 'results for "plastic"');
assert.strictEqual(S.searchEach('plastic', D.ITEMS).results.length, 0, 'one word: no fallback');
assert.strictEqual(S.searchEach('bike tube', D.ITEMS).results.length, 0, 'no word known: still no result');

// helpers
assert.strictEqual(S.normalize('  Café -  Cup! '), 'cafe cup');
assert.strictEqual(S.distance('kitten', 'sitting'), 3);

console.log('search.test.js: all passed');
