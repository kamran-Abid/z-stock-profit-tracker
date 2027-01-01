import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createScenario, deleteScenario, getScenario, listScenarios, openDatabase, updateScenario } from './database.js';
import { validateScenario } from '../src/calculations.js';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
export const db = openDatabase();
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    await handleApi(request, response, url);
    return;
  }
  serveStatic(url.pathname, response);
});

async function handleApi(request, response, url) {
  try {
    if (url.pathname === '/api/scenarios' && request.method === 'GET') {
      return sendJson(response, 200, listScenarios(db));
    }
    if (url.pathname === '/api/scenarios' && request.method === 'POST') {
      const body = await readBody(request);
      const error = validateScenario(body);
      if (error) return sendJson(response, 400, { error });
      return sendJson(response, 201, createScenario(db, body.name, body.inputs));
    }
    const match = url.pathname.match(/^\/api\/scenarios\/(\d+)$/);
    if (match) {
      const id = Number(match[1]);
      if (request.method === 'GET') {
        const scenario = getScenario(db, id);
        return scenario ? sendJson(response, 200, scenario) : sendJson(response, 404, { error: 'Scenario not found.' });
      }
      if (request.method === 'PUT') {
        const body = await readBody(request);
        const error = validateScenario(body);
        if (error) return sendJson(response, 400, { error });
        const scenario = updateScenario(db, id, body.name, body.inputs);
        return scenario ? sendJson(response, 200, scenario) : sendJson(response, 404, { error: 'Scenario not found.' });
      }
      if (request.method === 'DELETE') {
        return deleteScenario(db, id) ? sendJson(response, 204) : sendJson(response, 404, { error: 'Scenario not found.' });
      }
    }
    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    const status = error.statusCode || 500;
    sendJson(response, status, { error: status === 500 ? 'Unexpected server error.' : error.message });
  }
}

function serveStatic(pathname, response) {
  const assetPath = pathname === '/' ? '/index.html' : pathname;
  const requested = resolve(join(root, 'dist', `.${assetPath}`));
  const dist = resolve(root, 'dist');
  if (!requested.startsWith(`${dist}/`) || !existsSync(requested)) {
    response.writeHead(404);
    response.end('Run npm run build to create the app.');
    return;
  }
  response.writeHead(200, { 'Content-Type': mimeTypes[extname(requested)] || 'application/octet-stream' });
  createReadStream(requested).pipe(response);
}

function readBody(request) {
  return new Promise((resolveBody, reject) => {
    let data = '';
    request.setEncoding('utf8');
    request.on('data', chunk => {
      data += chunk;
      if (data.length > 1_000_000) {
        const error = new Error('Request body is too large.');
        error.statusCode = 413;
        reject(error);
        request.destroy();
      }
    });
    request.on('end', () => {
      try {
        resolveBody(JSON.parse(data));
      } catch {
        const error = new Error('Request body must be valid JSON.');
        error.statusCode = 400;
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

function sendJson(response, status, body) {
  response.writeHead(status, body === undefined ? {} : { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}

const port = Number(process.env.PORT) || 3000;
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(port, '127.0.0.1', () => console.log(`Z Stock Profit Tracker running at http://localhost:${port}`));
}

export { server };
