import {
  buildInventory,
  getInventoryStats,
  normalizeClientSnapshot,
} from '../../core/domain.js';

const mockClientSnapshots = [
  normalizeClientSnapshot({
    clientId: 'codex-desktop',
    clientName: 'Codex Desktop',
    sourcePath: '~/.config/codex/config.json',
    config: {
      mcpServers: {
        filesystem: {
          command: 'npx',
          args: ['-y', '@modelcontextprotocol/server-filesystem', '~/projects'],
        },
        github: {
          command: 'npx',
          args: ['-y', '@modelcontextprotocol/server-github'],
          env: { GITHUB_TOKEN: '${GITHUB_TOKEN}' },
        },
      },
    },
  }),
  normalizeClientSnapshot({
    clientId: 'claude-code-cli',
    clientName: 'Claude Code CLI',
    sourcePath: '~/.config/claude/config.json',
    config: {
      mcpServers: {
        github: {
          command: 'node',
          args: ['servers/github.js'],
          env: { GITHUB_TOKEN: '${GITHUB_TOKEN}' },
        },
      },
    },
  }),
];

export function getAppMarkup() {
  const inventory = buildInventory(mockClientSnapshots);
  const stats = getInventoryStats(inventory);

  return `
    <div class="shell">
      <aside class="nav">
        <div class="brand">MCP Desktop Manager</div>
        <button class="nav-item active">Dashboard</button>
        <button class="nav-item">Servers</button>
        <button class="nav-item">Clients</button>
        <button class="nav-item">Logs</button>
        <button class="nav-item">Repair</button>
      </aside>
      <main class="content">
        <section class="status-bar">
          <div><strong>${stats.servers}</strong><span>servers</span></div>
          <div><strong>${stats.configured}</strong><span>configured</span></div>
          <div><strong>${stats.conflicts}</strong><span>conflicts</span></div>
          <div><strong>${stats.clients}</strong><span>clients</span></div>
        </section>
        <section class="grid">
          <section class="panel">
            <div class="panel-head">Inventory</div>
            <table class="table">
              <thead><tr><th>Name</th><th>Status</th><th>Clients</th><th>Transport</th><th>Command</th></tr></thead>
              <tbody>
                ${inventory.map((server) => `
                  <tr>
                    <td>${server.id}</td>
                    <td><span class="pill ${server.status}">${server.status}</span></td>
                    <td>${server.clients.map((client) => client.name).join(', ')}</td>
                    <td>${server.transport}</td>
                    <td>${server.command ?? server.url ?? '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </section>
          <section class="panel">
            <div class="panel-head">Live Logs</div>
            <pre class="logs">[filesystem] initialize ok
[github] spawn npx ENOENT
[github] retry paused</pre>
          </section>
        </section>
        <section class="panel repair">
          <div class="panel-head">Repair</div>
            <div class="repair-row">
            <div>
              <strong>Configuration conflict</strong>
              <p>github is configured differently across Codex Desktop and Claude Code CLI.</p>
            </div>
            <button class="primary">Review variants</button>
          </div>
        </section>
      </main>
    </div>
  `;
}

export function renderApp(root) {
  root.innerHTML = getAppMarkup();
}
