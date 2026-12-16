import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../js/ui/router.js';

const P = ['home', 'games', 'play/:id', 'admin/:page', 'result'];
test('parses param route', () => assert.deepEqual(parseRoute('#play/A', P), { pattern: 'play/:id', params: { id: 'A' }, query: {} }));
test('query string', () => assert.deepEqual(parseRoute('#games?group=speed', P), { pattern: 'games', params: {}, query: { group: 'speed' } }));
test('unknown → home', () => assert.equal(parseRoute('#nope/x', P).pattern, 'home'));
test('empty → home', () => assert.equal(parseRoute('', P).pattern, 'home'));
test('decodes params', () => assert.equal(parseRoute('#play/group-quiz', P).params.id, 'group-quiz'));
