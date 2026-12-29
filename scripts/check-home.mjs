import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const load = name => readFile(new URL('../dist/' + name, import.meta.url), 'utf8');
const [html, app] = await Promise.all([load('index.html'), load('app.js')]);
const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
const targets = new Set(ids);
assert.equal(targets.size, ids.length, 'Duplicate id in home page');
for (const [,id] of html.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) {
  assert.ok(targets.has(id), 'Unknown SVG reference: ' + id);
}
for (const name of ['squad','operator','store','guide','mission','base','book']) {
  for (const suffix of ['','-night']) assert.ok(targets.has('i-' + name + suffix));
}

// Exercise the same camera used by the browser, including the two generated shortcuts.
const elements = Object.fromEntries(ids.map(id => ['#' + id, { style: {} }]));
const context = { $: selector => elements[selector], state: { todos: [] } };
function extract(start, end) {
  const offset = app.indexOf(start);
  const limit = app.indexOf(end, offset);
  assert.ok(offset >= 0 && limit > offset, 'Missing test section: ' + start);
  return app.slice(offset, limit);
}
const { project, planes, scheduledBackground, noteCount, renderTodos } = runInNewContext([
  extract('function project(el)', 'function resizeStage()'),
  extract('const planes=', ';') + ';',
  extract('function scheduledBackground(', 'function syncAutomaticTheme('),
  extract('function noteCount()', 'function persistNote('),
  extract('function renderTodos()', "$('#todo-form')"),
  '({project, planes, scheduledBackground, noteCount, renderTodos})'
].join('\n'), context);

const panels = Array.from(html.matchAll(/data-panel="([^"]+)" data-size="([^"]+)"/g), m => m.slice(1));
panels.push(...planes);
assert.equal(panels.length, 11);
for (const [panel,size] of panels) {
  const style = {};
  project({ dataset: {panel,size}, style });
  const matrix = style.transform.slice(9,-1).split(',').map(Number);
  const [width,height] = size.split(',').map(Number);
  for (const u of [0, width]) for (const v of [0, height]) {
    const k = 1 + matrix[3]*u;
    const x = (matrix[0]*u + matrix[12])/k;
    const y = (matrix[1]*u + matrix[5]*v + matrix[13])/k;
    assert.ok(k > 0 && x >= 0 && x < 2120 && y >= 0 && y < 1002, 'Outside stage: ' + panel);
  }
}
for (const hour of [0,5,6,12,17,18,23]) {
  assert.equal(scheduledBackground({getHours: () => hour}), hour >= 6 && hour < 18 ? 'day' : 'night');
}
elements['#note'].value = 'one\r\n   \n two\n';
noteCount();
assert.equal(elements['#note-lines'].textContent, '2');
context.esc = String;
context.state.todos = [{ done:true },{ done:false }];
renderTodos();
assert.equal(elements['#open-count'].textContent, '1');
console.log('PASS: SVG references, day/night glyphs, projected panels, clock boundaries and counters.');
