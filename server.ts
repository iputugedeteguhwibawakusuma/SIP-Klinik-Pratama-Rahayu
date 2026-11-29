import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { syncConfiguredAdminFromEnv } from './server/auth.ts';
import { initSchema, seedMasterAndPatients } from './server/db.ts';
import { apiRouter } from './server/routes.ts';

dotenv.config({ path: ['.env.local', '.env'] });

initSchema();
seedMasterAndPatients();
syncConfiguredAdminFromEnv();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRouter);
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const bad = err instanceof SyntaxError;
  res.status(bad ? 400 : 500).json({ message: bad ? 'Format data tidak valid.' : 'Terjadi kesalahan pada server.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output tidak ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIP Klinik Pratama Rahayu berjalan di http://localhost:${PORT}`);
  });
}

startServer();
