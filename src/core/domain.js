export function normalizeClientSnapshot(input) {
  const servers = Object.entries(input.config?.mcpServers ?? {}).map(([id, server]) => ({
    id,
    clientId: input.clientId,
    clientName: input.clientName,
    transport: server.url ? 'http' : 'stdio',
    command: server.command ?? null,
    args: Array.isArray(server.args) ? [...server.args] : [],
    env: { ...(server.env ?? {}) },
    workingDirectory: server.cwd ?? null,
    url: server.url ?? null,
  }));

  return {
    clientId: input.clientId,
    clientName: input.clientName,
    sourcePath: input.sourcePath,
    servers,
  };
}

export function createServerRecord(input) {
  return {
    id: input.id,
    clientId: input.clientId,
    clientName: input.clientName,
    transport: input.transport ?? 'stdio',
    command: input.command ?? null,
    args: Array.isArray(input.args) ? [...input.args] : [],
    env: { ...(input.env ?? {}) },
    workingDirectory: input.workingDirectory ?? null,
    url: input.url ?? null,
    sourcePath: input.sourcePath ?? null,
  };
}

export function createRuntimeState(input = {}) {
  return {
    state: input.state ?? 'unknown',
    pid: input.pid ?? null,
    uptimeMs: input.uptimeMs ?? null,
    restartCount: input.restartCount ?? 0,
    lastExitCode: input.lastExitCode ?? null,
    lastError: input.lastError ?? null,
    logLines: Array.isArray(input.logLines) ? [...input.logLines] : [],
    healthy: Boolean(input.healthy),
  };
}

export function createDiagnosis(input) {
  return {
    serverId: input.serverId,
    severity: input.severity,
    code: input.code,
    title: input.title,
    message: input.message,
    evidence: Array.isArray(input.evidence) ? [...input.evidence] : [],
    actions: Array.isArray(input.actions) ? [...input.actions] : [],
  };
}

function getServerConfigFingerprint(server) {
  return JSON.stringify({
    transport: server.transport ?? 'stdio',
    command: server.command ?? null,
    args: Array.isArray(server.args) ? server.args : [],
    env: server.env ?? {},
    workingDirectory: server.workingDirectory ?? null,
    url: server.url ?? null,
  });
}

export function buildInventory(clientSnapshots = []) {
  const byServerId = new Map();

  for (const snapshot of clientSnapshots) {
    for (const server of snapshot.servers ?? []) {
      const record = byServerId.get(server.id) ?? {
        id: server.id,
        transport: server.transport,
        command: server.command,
        args: Array.isArray(server.args) ? [...server.args] : [],
        env: { ...(server.env ?? {}) },
        workingDirectory: server.workingDirectory ?? null,
        url: server.url ?? null,
        clients: [],
        variants: [],
        status: 'configured',
      };

      const fingerprint = getServerConfigFingerprint(server);
      const existingVariant = record.variants.find((variant) => variant.fingerprint === fingerprint);

      if (existingVariant) {
        existingVariant.clientIds.push(snapshot.clientId);
      } else {
        record.variants.push({
          fingerprint,
          clientIds: [snapshot.clientId],
          transport: server.transport,
          command: server.command ?? null,
          args: Array.isArray(server.args) ? [...server.args] : [],
          env: { ...(server.env ?? {}) },
          workingDirectory: server.workingDirectory ?? null,
          url: server.url ?? null,
        });
      }

      record.clients.push({
        id: snapshot.clientId,
        name: snapshot.clientName,
        sourcePath: snapshot.sourcePath,
      });

      if (record.variants.length > 1) {
        record.status = 'conflict';
      }

      byServerId.set(server.id, record);
    }
  }

  return [...byServerId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function getInventoryStats(inventory = []) {
  const clientIds = new Set();

  for (const server of inventory) {
    for (const client of server.clients ?? []) {
      clientIds.add(client.id);
    }
  }

  return {
    servers: inventory.length,
    configured: inventory.filter((server) => server.status === 'configured').length,
    conflicts: inventory.filter((server) => server.status === 'conflict').length,
    clients: clientIds.size,
  };
}

export function createRepairAction(input) {
  return {
    id: input.id,
    kind: input.kind,
    label: input.label,
    description: input.description ?? '',
    requiresConfirmation: Boolean(input.requiresConfirmation),
  };
}

export function classifyServerIssue(input) {
  const message = input.runtime?.lastError?.message ?? '';
  const code = input.runtime?.lastError?.code ?? '';

  if (code === 'ENOENT' || /enoent/i.test(message)) {
    return createDiagnosis({
      serverId: input.serverId,
      severity: 'error',
      code: 'missing_binary',
      title: `Missing binary for ${input.serverId}`,
      message: 'The configured command could not be found on this machine.',
      evidence: [message || code].filter(Boolean),
      actions: [createRepairAction({
        id: 'install-runtime',
        kind: 'install_runtime',
        label: 'Install runtime',
        description: 'Install the missing command or package manager before retrying.',
        requiresConfirmation: false,
      })],
    });
  }

  return createDiagnosis({
    serverId: input.serverId,
    severity: 'info',
    code: 'unknown',
    title: `No issue detected for ${input.serverId}`,
    message: 'The server is not reporting a known failure mode.',
    evidence: [],
    actions: [],
  });
}
