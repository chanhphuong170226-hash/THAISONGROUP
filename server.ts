import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'thai-son-store.json');
const MAX_KEY_LEN = 160;
const MAX_VAL_LEN = 5 * 1024 * 1024;
const MAX_LOG_ITEMS = 5000;
const VALID_KEY_RE = /^ts\.[a-zA-Z0-9._-]+$/;
const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

interface StoreFile {
  rev: number;
  updatedAt: number;
  data: Record<string, string>;
}

interface LogEntry {
  t: number;
  c: string;
  a: string;
}

function isValidKey(k: unknown): k is string {
  if (typeof k !== 'string' || k.length === 0 || k.length > MAX_KEY_LEN) return false;
  if (!VALID_KEY_RE.test(k)) return false;
  return !k.split('.').some((part) => FORBIDDEN_SEGMENTS.has(part));
}

function loadStore(): StoreFile {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreFile>;
      const cleanData: Record<string, string> = Object.create(null);
      if (parsed && typeof parsed.data === 'object' && parsed.data !== null) {
        for (const [k, v] of Object.entries(parsed.data)) {
          if (isValidKey(k) && typeof v === 'string' && v.length <= MAX_VAL_LEN) {
            cleanData[k] = v;
          }
        }
      }
      return {
        rev: typeof parsed.rev === 'number' && Number.isFinite(parsed.rev) ? parsed.rev : 0,
        updatedAt:
          typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
            ? parsed.updatedAt
            : Date.now(),
        data: cleanData,
      };
    }
  } catch (err) {
    console.error('[sync] Failed to read store, starting fresh:', err);
  }
  return { rev: 0, updatedAt: Date.now(), data: Object.create(null) };
}

let store: StoreFile = loadStore();
let writeChain: Promise<void> = Promise.resolve();

function persistStore(): Promise<void> {
  const snapshot = JSON.stringify(store);
  const task = writeChain
    .catch(() => {
      // Allow subsequent writes to proceed after an earlier failure
    })
    .then(() => {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, snapshot, 'utf8');
      fs.renameSync(tmpPath, STORE_PATH);
    });
  writeChain = task.catch((err) => {
    console.error('[sync] Failed to persist store:', err);
  });
  return task;
}

function appendLogEntries(entries: unknown[]): boolean {
  if (!Array.isArray(entries) || entries.length === 0) return false;
  let current: LogEntry[] = [];
  try {
    const raw = store.data['ts.log'];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) current = parsed as LogEntry[];
    }
  } catch {
    current = [];
  }
  const seen = new Set(current.map((e) => `${e.t}|${e.c}|${e.a}`));
  let changed = false;
  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<LogEntry>;
    const t = typeof rec.t === 'number' && Number.isFinite(rec.t) ? rec.t : Date.now();
    const c = typeof rec.c === 'string' ? rec.c.slice(0, 40) : '';
    const a = typeof rec.a === 'string' ? rec.a.slice(0, 100) : '';
    if (!c || !a) continue;
    const sig = `${t}|${c}|${a}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    current.push({ t, c, a });
    changed = true;
  }
  if (!changed) return false;
  current.sort((x, y) => x.t - y.t);
  store.data['ts.log'] = JSON.stringify(current.slice(-MAX_LOG_ITEMS));
  return true;
}

function noStore(res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/version', (_req: Request, res: Response) => {
    noStore(res);
    res.json({
      rev: store.rev,
      updatedAt: store.updatedAt,
      count: Object.keys(store.data).length,
    });
  });

  app.get('/api/state', (_req: Request, res: Response) => {
    noStore(res);
    res.json({
      rev: store.rev,
      updatedAt: store.updatedAt,
      data: store.data,
    });
  });

  app.post('/api/sync', async (req: Request, res: Response) => {
    noStore(res);
    const body = (req.body ?? {}) as {
      set?: Record<string, unknown>;
      del?: unknown[];
      appendLogs?: unknown[];
      seedOnly?: boolean;
    };

    // Guard for first-time local->server migration: never overwrite existing server data
    if (body.seedOnly && store.rev > 0) {
      res.json({ ok: true, skipped: true, rev: store.rev, updatedAt: store.updatedAt });
      return;
    }

    let changed = false;

    if (body.set && typeof body.set === 'object' && !Array.isArray(body.set)) {
      for (const [k, v] of Object.entries(body.set)) {
        if (!isValidKey(k) || k === 'ts.log') continue;
        if (typeof v !== 'string' || v.length > MAX_VAL_LEN) continue;
        if (store.data[k] !== v) {
          store.data[k] = v;
          changed = true;
        }
      }
    }

    if (Array.isArray(body.del)) {
      for (const k of body.del) {
        if (!isValidKey(k)) continue;
        if (Object.prototype.hasOwnProperty.call(store.data, k)) {
          delete store.data[k];
          changed = true;
        }
      }
    }

    if (Array.isArray(body.appendLogs) && body.appendLogs.length > 0) {
      if (appendLogEntries(body.appendLogs)) {
        changed = true;
      }
    } else if (body.set && typeof body.set['ts.log'] === 'string' && !store.data['ts.log']) {
      // Allow initial seed of ts.log when server log is empty
      try {
        const parsed = JSON.parse(body.set['ts.log']);
        if (Array.isArray(parsed) && appendLogEntries(parsed)) {
          changed = true;
        }
      } catch {
        // Ignore malformed log payload
      }
    }

    if (changed) {
      const prevRev = store.rev;
      const prevUpdatedAt = store.updatedAt;
      store.rev += 1;
      store.updatedAt = Date.now();
      try {
        await persistStore();
      } catch (err) {
        store.rev = prevRev;
        store.updatedAt = prevUpdatedAt;
        console.error('[sync] Disk write failed:', err);
        res.status(500).json({ ok: false, error: 'Không ghi được dữ liệu trên máy chủ.' });
        return;
      }
    }

    res.json({
      ok: true,
      rev: store.rev,
      updatedAt: store.updatedAt,
      changed,
    });
  });

  app.get('/api/backup/export', (_req: Request, res: Response) => {
    noStore(res);
    const filename = `ThaiSon_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(
      JSON.stringify({
        app: 'thai-son-bp2027',
        exportedAt: new Date().toISOString(),
        rev: store.rev,
        data: store.data,
      })
    );
  });

  app.post('/api/backup/restore', async (req: Request, res: Response) => {
    noStore(res);
    const body = (req.body ?? {}) as { data?: unknown };
    if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
      res.status(400).json({ ok: false, error: 'File sao lưu không hợp lệ.' });
      return;
    }
    const next: Record<string, string> = Object.create(null);
    let count = 0;
    for (const [k, v] of Object.entries(body.data as Record<string, unknown>)) {
      if (isValidKey(k) && typeof v === 'string' && v.length <= MAX_VAL_LEN) {
        next[k] = v;
        count += 1;
      }
    }
    if (count === 0) {
      res.status(400).json({ ok: false, error: 'Không tìm thấy dữ liệu Thái Sơn trong file.' });
      return;
    }
    store.data = next;
    store.rev += 1;
    store.updatedAt = Date.now();
    await persistStore();
    res.json({ ok: true, rev: store.rev, count });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Thái Sơn server listening on http://localhost:${PORT} (rev=${store.rev})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
