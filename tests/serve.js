const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const port = 4173;
const indexPath = join(__dirname, '..', 'index.html');

createServer(async (request, response) => {
  if (request.url !== '/' && request.url !== '/index.html') {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  try {
    const html = await readFile(indexPath);
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(html);
  } catch (error) {
    console.error('Failed to serve index.html:', error);
    response.writeHead(500);
    response.end('Unable to serve application');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving application at http://127.0.0.1:${port}`);
});
