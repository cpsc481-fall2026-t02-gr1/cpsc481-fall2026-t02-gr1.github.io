// Run with: node tests/contrast.test.js
// Keeps the colours in css/style.css above the WCAG 2.1 AA minimums (4.5:1 for text, 3:1 for control states).
// Added after the peer evaluation of another group, where low-contrast grey text was a repeated finding.
var assert = require('assert');
var fs = require('fs');
var path = require('path');

var css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
var t = {};
css.replace(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g, function (m, name, hex) { t[name] = hex; });

function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(h) { return 0.2126 * lin(parseInt(h.slice(1, 3), 16)) + 0.7152 * lin(parseInt(h.slice(3, 5), 16)) + 0.0722 * lin(parseInt(h.slice(5, 7), 16)); }
function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function c(v) { return v.charAt(0) === '#' ? v : t[v]; }

var text = [
  ['gray', 'paper'], ['gray', 'soft'], ['gray', 'placeholder'], ['gray', 'blue-soft'], ['gray', 'green-soft'],
  ['gray', 'black-soft'], ['gray', 'warn-bg'], ['gray-2', 'soft'], ['gray-2', 'black-soft'],
  ['ink', 'paper'], ['ink', 'warn-bg'], ['ink', 'placeholder'], ['link-blue', 'paper'], ['link-blue', 'soft'],
  ['danger', 'paper'], ['paper', 'danger'], ['paper', 'blue'], ['paper', 'green'], ['paper', 'black-bin'],
  ['green-ink', 'green-soft'], ['#9cc3f5', 'ink'],
];
text.forEach(function (p) {
  assert.ok(t[p[0]] || p[0][0] === '#', 'missing token ' + p[0]);
  assert.ok(t[p[1]], 'missing token ' + p[1]);
  var r = ratio(c(p[0]), c(p[1]));
  assert.ok(r >= 4.5, p[0] + ' on ' + p[1] + ' is ' + r.toFixed(2) + ':1 (needs 4.5:1)');
});

// the off state of the auto-save switch must stand out from the white page
var sw = css.match(/\.switch-track\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/);
assert.ok(sw, 'switch track colour not found');
assert.ok(ratio(sw[1], t.paper) >= 3, 'switch off state is below 3:1');

console.log('contrast.test.js: all passed (' + text.length + ' text pairs + switch)');
