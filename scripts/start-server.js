import { startAppServer } from '../src/server/app-server.js';

const port = Number.parseInt(process.env.PORT ?? '4173', 10);
const host = process.env.HOST ?? '127.0.0.1';
const server = await startAppServer({ port, host });
const address = server.address();

console.log(`MCP Desktop Manager is running at http://${host}:${address.port}`);
