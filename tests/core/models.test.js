import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createDiagnosis,
  createRepairAction,
  createRuntimeState,
  createServerRecord,
} from '../../src/core/domain.js';

test('createServerRecord preserves stdio server details', () => {
  const server = createServerRecord({
    id: 'filesystem',
    clientId: 'codex-desktop',
    clientName: 'Codex Desktop',
    command: 'node',
    args: ['server.js'],
    env: { FOO: 'bar' },
    workingDirectory: '/tmp/app',
  });

  assert.equal(server.transport, 'stdio');
  assert.equal(server.command, 'node');
  assert.deepEqual(server.args, ['server.js']);
  assert.equal(server.workingDirectory, '/tmp/app');
});

test('createRuntimeState defaults to an unknown state with empty logs', () => {
  const state = createRuntimeState();

  assert.equal(state.state, 'unknown');
  assert.equal(state.restartCount, 0);
  assert.deepEqual(state.logLines, []);
  assert.equal(state.healthy, false);
});

test('createDiagnosis carries repair actions and evidence', () => {
  const diagnosis = createDiagnosis({
    serverId: 'filesystem',
    severity: 'warning',
    code: 'port_conflict',
    title: 'Port already in use',
    message: 'Another process is using the configured port.',
    evidence: ['Port 6274 is bound'],
    actions: [createRepairAction({
      id: 'change-port',
      kind: 'change_port',
      label: 'Change port',
      requiresConfirmation: true,
    })],
  });

  assert.equal(diagnosis.code, 'port_conflict');
  assert.equal(diagnosis.actions[0].kind, 'change_port');
  assert.equal(diagnosis.actions[0].requiresConfirmation, true);
  assert.deepEqual(diagnosis.evidence, ['Port 6274 is bound']);
});
