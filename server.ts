import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const port = Number(process.env.PORT) || 3000;
const nodeEnv = process.env.NODE_ENV || 'development';

function getSupabasePublicConfig() {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const anonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  return {
    configured: Boolean(url && anonKey),
    url,
    anonKey,
  };
}

async function checkSupabaseConnection() {
  const cfg = getSupabasePublicConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      connected: false,
      state: 'unconfigured',
      dbName: 'Supabase PostgreSQL',
      message: 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured yet.',
    };
  }

  try {
    const res = await fetch(`${cfg.url.replace(/\/$/, '')}/rest/v1/books?select=id&limit=1`, {
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
      },
    });

    if (res.ok) {
      return {
        configured: true,
        connected: true,
        state: 'connected',
        dbName: 'Supabase PostgreSQL',
        message: 'Connected to Supabase PostgreSQL.',
      };
    }

    const body = await res.text();
    const needsSchema =
      res.status === 404 ||
      body.includes('42P01') ||
      body.toLowerCase().includes('relation') ||
      body.toLowerCase().includes('schema cache');
    const needsGrants =
      body.includes('42501') ||
      body.toLowerCase().includes('permission denied');

    return {
      configured: true,
      connected: false,
      state: needsSchema ? 'schema_missing' : needsGrants ? 'permission_denied' : 'error',
      dbName: 'Supabase PostgreSQL',
      message: needsSchema
        ? 'Supabase is reachable, but database tables have not been created yet. Run supabase/schema.sql in the Supabase SQL Editor.'
        : needsGrants
          ? 'Supabase tables exist, but role grants (anon/authenticated) are missing. Run the GRANT statements at the bottom of supabase/schema.sql in the SQL Editor.'
          : `Supabase returned HTTP ${res.status}. Verify your project URL, anon key, and schema.`,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      state: 'error',
      dbName: 'Supabase PostgreSQL',
      message: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Truthful Supabase health & public client configuration endpoint (only exposes public anon key)
  app.get('/api/health', async (_req: Request, res: Response) => {
    const database = await checkSupabaseConnection();
    const cfg = getSupabasePublicConfig();
    res.json({
      ok: true,
      service: 'BookBridge API',
      database,
      supabase: cfg.configured ? { url: cfg.url, anonKey: cfg.anonKey } : null,
    });
  });

  app.all('/api/{*splat}', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[BookBridge] Server listening on http://0.0.0.0:${port} (${nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('[BookBridge] Fatal startup error:', err);
  process.exit(1);
});
