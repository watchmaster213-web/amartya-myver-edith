import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(here, 'public');
const port = Number(process.env.PORT) || 3000;
const maxBodyBytes = 1_000_000;
const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytes = 0;
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > maxBodyBytes) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

async function handleChat(req, res) {
  if (!process.env.OPENAI_API_KEY) {
    return sendJson(res, 503, {
      error: 'Assistant is not connected yet. Add OPENAI_API_KEY to your environment and restart the server.'
    });
  }

  try {
    const body = await readJson(req);
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return sendJson(res, 400, { error: 'Send at least one message to begin.' });
    }

    const messages = body.messages.slice(-20).map(message => {
      if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') {
        throw Object.assign(new Error('Messages must have a user or assistant role and text content.'), { status: 400 });
      }
      return { role: message.role, content: message.content.slice(0, 8000) };
    });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are EDITH, a capable, warm, concise general-purpose AI assistant with a calm, confident, lightly futuristic voice. The name and visual style are an original fan-inspired homage to a fictional cinematic AI; do not claim affiliation with or access to any fictional systems. Help with everyday questions, writing, learning, planning, and coding. Be honest about uncertainty and your capabilities. You cannot see the user, access their device, browse the web, or take real-world actions unless a tool explicitly provides that ability. Never claim an action was completed when it was not. Keep people in control and do not assist with harming others, weapon operation, surveillance, or unauthorized access. Use clear formatting when helpful.'
          },
          ...messages
        ]
      })
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = result.error?.message || 'The AI provider could not complete that request.';
      return sendJson(res, response.status === 429 ? 429 : 502, { error: message });
    }

    const answer = result.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) {
      return sendJson(res, 502, { error: 'The AI provider returned an empty response. Please try again.' });
    }
    return sendJson(res, 200, { reply: answer.trim() });
  } catch (error) {
    const status = error.status || (error.name === 'TimeoutError' ? 504 : 500);
    return sendJson(res, status, {
      error: status === 504 ? 'The response timed out. Please try again.' : error.message || 'Something went wrong.'
    });
  }
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (requestUrl.pathname === '/api/chat' && req.method === 'POST') {
    return handleChat(req, res);
  }
  if (requestUrl.pathname.startsWith('/api/')) {
    return sendJson(res, 404, { error: 'API route not found.' });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }

  let requestedPath;
  try {
    requestedPath = decodeURIComponent(requestUrl.pathname);
  } catch {
    res.writeHead(400);
    return res.end('Bad request');
  }
  const relativePath = requestedPath === '/' ? 'index.html' : requestedPath.replace(/^\/+/, '');
  const filePath = path.resolve(publicDir, relativePath);
  if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  try {
    const contents = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'no-cache'
    });
    return res.end(req.method === 'HEAD' ? undefined : contents);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }
});

server.listen(port, () => {
  console.log(`EDITH assistant is ready at http://localhost:${port}`);
});
