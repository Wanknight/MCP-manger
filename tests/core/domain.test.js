import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildInventory,
  classifyServerIssue,
  getInventoryStats,
  normalizeClientSnapshot,
} from '../../src/core/domain.js';

test('normalizeClientSnapshot converts mcpServers into inventory records', () => {
  const snapshot = normalizeClientSnapshot({
    clientId: 'claude-code-cli',
    clientName: 'Claude Code CLI',
    sourcePath: '/Users/me/.config/claude/config.json',
    config: {
      mcpServers: {
        filesystem: {
          command: 'npx',
          args: ['-y', '@modelcontextprotocol/server-filesystem', '/Users/me/projects'],
          env: { NODE_ENV: 'test' },
        },
      },
    },
  });

  assert.equal(snapshot.clientId, 'claude-code-cli');
  assert.equal(snapshot.servers.length, 1);
  assert.equal(snapshot.servers[0].id, 'filesystem');
  assert.equal(snapshot.servers[0].clientId, 'claude-code-cli');
  assert.equal(snapshot.servers[0].transport, 'stdio');
  assert.equal(snapshot.servers[0].command, 'npx');
  assert.deepEqual(snapshot.servers[0].args, [
    '-y',
    '@modelcontextprotocol/server-filesystem',
    '/Users/me/projects',
  ]);
});

test('classifyServerIssue maps missing binaries to a repairable diagnosis', () => {
  const diagnosis = classifyServerIssue({
    serverId: 'filesystem',
    runtime: {
      state: 'stopped',
      lastError: {
        code: 'ENOENT',
        message: 'spawn npx ENOENT',
      },
    },
  });

  assert.equal(diagnosis.severity, 'error');
  assert.equal(diagnosis.code, 'missing_binary');
  assert.match(diagnosis.title, /missing/i);
  assert.ok(diagnosis.actions.some((action) => action.kind === 'install_runtime'));
});

test('buildInventory groups servers across clients and flags config conflicts', () => {
  const inventory = buildInventory([
    normalizeClientSnapshot({
      clientId: 'codex-desktop',
      clientName: 'Codex Desktop',
      sourcePath: '/Users/me/.config/codex/config.json',
      config: {
        mcpServers: {
          github: {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-github'],
          },
        },
      },
    }),
    normalizeClientSnapshot({
      clientId: 'claude-code-cli',
      clientName: 'Claude Code CLI',
      sourcePath: '/Users/me/.config/claude/config.json',
      config: {
        mcpServers: {
          github: {
            command: 'node',
            args: ['servers/github.js'],
          },
        },
      },
    }),
  ]);

  assert.equal(inventory.length, 1);
  assert.equal(inventory[0].id, 'github');
  assert.equal(inventory[0].status, 'conflict');
  assert.equal(inventory[0].clients.length, 2);
  assert.equal(inventory[0].variants.length, 2);
});

test('getInventoryStats counts unique clients and conflict state', () => {
  const inventory = buildInventory([
    normalizeClientSnapshot({
      clientId: 'codex-desktop',
      clientName: 'Codex Desktop',
      sourcePath: '/Users/me/.config/codex/config.json',
      config: {
        mcpServers: {
          filesystem: { command: 'npx', args: ['-y', 'server-filesystem'] },
        },
      },
    }),
    normalizeClientSnapshot({
      clientId: 'claude-code-cli',
      clientName: 'Claude Code CLI',
      sourcePath: '/Users/me/.config/claude/config.json',
      config: {
        mcpServers: {
          filesystem: { command: 'npx', args: ['-y', 'server-filesystem'] },
        },
      },
    }),
  ]);

  assert.deepEqual(getInventoryStats(inventory), {
    servers: 1,
    configured: 1,
    conflicts: 0,
    clients: 2,
  });
});
