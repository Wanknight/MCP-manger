import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

import {
  detectClientFromPath,
  getSupportedClients,
  normalizeClientConfig,
  resolveClientConfigPath,
} from '../../src/core/client-adapters.js';

test('getSupportedClients only exposes Codex Desktop and Claude Code CLI', () => {
  const clients = getSupportedClients();

  assert.deepEqual(
    clients.map((client) => client.id),
    ['codex-desktop', 'claude-code-cli'],
  );
});

test('resolveClientConfigPath maps each supported client to a local config file', () => {
  assert.equal(
    resolveClientConfigPath('claude-code-cli', '/Users/me'),
    path.join('/Users/me', '.config', 'claude', 'config.json'),
  );
  assert.equal(
    resolveClientConfigPath('codex-desktop', '/Users/me'),
    path.join('/Users/me', '.config', 'codex', 'config.json'),
  );
});

test('normalizeClientConfig converts raw mcpServers into a server list', () => {
  const normalized = normalizeClientConfig(
    'codex-desktop',
    {
      mcpServers: {
        docs: {
          command: 'node',
          args: ['server.js'],
          env: { MODE: 'local' },
        },
      },
    },
    '/Users/me/.config/codex/config.json',
  );

  assert.equal(normalized.clientId, 'codex-desktop');
  assert.equal(normalized.mcpServers[0].command, 'node');
  assert.deepEqual(normalized.mcpServers[0].args, ['server.js']);
});

test('detectClientFromPath guesses the client from its path', () => {
  assert.equal(detectClientFromPath('C:\\Users\\me\\.config\\claude\\config.json'), 'claude-code-cli');
  assert.equal(detectClientFromPath('C:\\Users\\me\\.config\\codex\\config.json'), 'codex-desktop');
});
