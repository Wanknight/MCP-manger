import test from 'node:test';
import assert from 'node:assert/strict';

import { startAppServer } from '../../src/server/app-server.js';

test('startAppServer serves the GUI shell on localhost', async () => {
  const server = await startAppServer({ port: 0 });
  const { port } = server.address();

  try {
    const response = await fetch(`http://127.0.0.1:${port}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /MCP Desktop Manager/);
    assert.match(html, /src="\/src\/renderer\/main\.js"/);
  } finally {
    await server.close();
  }
});

test('startAppServer serves browser-native assets without CSS module imports', async () => {
  const server = await startAppServer({ port: 0 });
  const { port } = server.address();

  try {
    const htmlResponse = await fetch(`http://127.0.0.1:${port}/`);
    const html = await htmlResponse.text();
    const jsResponse = await fetch(`http://127.0.0.1:${port}/src/renderer/main.js`);
    const js = await jsResponse.text();

    assert.match(html, /href="\/src\/renderer\/ui\/styles\.css"/);
    assert.doesNotMatch(js, /import\s+['"].+\.css['"]/);
  } finally {
    await server.close();
  }
});
