import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE || process.env.RENDER ? '0.0.0.0' : '127.0.0.1';

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

// Health check endpoint used by Cloud Run and Render
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'club-world',
    timestamp: new Date().toISOString(),
  });
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      maxAge: '1h',
      index: false,
    }),
  );

  // SPA fallback for client routes
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.status(200).send('Club World server running. Run "npm run build" to compile frontend assets.');
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Club World listening on http://localhost:${PORT}`);
});
