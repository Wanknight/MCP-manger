import path from 'node:path';

export function getSupportedClients() {
  return [
    {
      id: 'codex-desktop',
      name: 'Codex Desktop',
    },
    {
      id: 'claude-code-cli',
      name: 'Claude Code CLI',
    },
  ];
}

export function detectClientFromPath(filePath) {
  const normalized = filePath.replaceAll('\\', '/').toLowerCase();

  if (normalized.includes('/claude/')) {
    return 'claude-code-cli';
  }

  if (normalized.includes('/codex/')) {
    return 'codex-desktop';
  }

  return null;
}

export function resolveClientConfigPath(clientId, homeDir) {
  if (clientId === 'claude-code-cli') {
    return path.join(homeDir, '.config', 'claude', 'config.json');
  }

  if (clientId === 'codex-desktop') {
    return path.join(homeDir, '.config', 'codex', 'config.json');
  }

  return null;
}

export function normalizeClientConfig(clientId, config, sourcePath) {
  return {
    clientId,
    sourcePath,
    mcpServers: Object.entries(config?.mcpServers ?? {}).map(([id, server]) => ({
      id,
      transport: server.url ? 'http' : 'stdio',
      command: server.command ?? null,
      args: Array.isArray(server.args) ? [...server.args] : [],
      env: { ...(server.env ?? {}) },
      workingDirectory: server.cwd ?? null,
      url: server.url ?? null,
    })),
  };
}
