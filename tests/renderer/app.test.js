import test from 'node:test';
import assert from 'node:assert/strict';

import { getAppMarkup } from '../../src/renderer/ui/app.js';

test('renderApp paints the main dashboard and repair view', () => {
  const markup = getAppMarkup();

  assert.match(markup, /MCP Desktop Manager/);
  assert.match(markup, /Inventory/);
  assert.match(markup, /Live Logs/);
  assert.match(markup, /Repair/);
});
