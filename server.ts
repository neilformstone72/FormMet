import express from 'express';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import zlib from 'node:zlib';

const require = createRequire(import.meta.url);

interface ArtifactMeta {
  label: string;
  description: string;
}

const ALLOWED_WINDOWS_ARTIFACTS: Record<string, ArtifactMeta> = {
  'FormMet-Portable-1.3.0-x64.exe': {
    label: 'Standalone Portable (.exe)',
    description: 'Single-file offline Windows executable — no installation needed',
  },
  'FormMet-Setup-1.3.0-x64.exe': {
    label: 'Windows Setup Installer (.exe)',
    description: 'Guided setup wizard with Desktop & Start Menu shortcuts',
  },
};

const RELEASE_DIR = path.resolve(process.cwd(), 'release');
const MIN_VALID_ARTIFACT_BYTES = 50 * 1024 * 1024;
const MAX_CHUNK_BYTES = 16 * 1024 * 1024;

interface BuildState {
  status: 'idle' | 'building' | 'error';
  step: string;
  error: string | null;
}

const buildState: BuildState = {
  status: 'idle',
  step: '',
  error: null,
};

function runAsync(cmd: string, args: string[], extraEnv: Record<string, string> = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: process.cwd(),
      env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false', ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let errTail = '';
    child.stdout?.on('data', () => {});
    child.stderr?.on('data', (chunk: Buffer) => {
      errTail = (errTail + chunk.toString('utf8')).slice(-800);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(errTail.trim() || `${cmd} exited with code ${code}`));
    });
  });
}

async function ensurePortableExeBuilt(): Promise<void> {
  if (buildState.status === 'building') return;
  buildState.status = 'building';
  buildState.error = null;

  try {
    const portableFilename = 'FormMet-Portable-1.3.0-x64.exe';
    const portablePath = path.join(RELEASE_DIR, portableFilename);
    if (fs.existsSync(portablePath) && fs.statSync(portablePath).size >= MIN_VALID_ARTIFACT_BYTES) {
      buildState.status = 'idle';
      buildState.step = '';
      return;
    }

    buildState.status = 'error';
    buildState.step = '';
    buildState.error =
      'To build the offline Windows .exe installer, download the Windows Project Kit (.zip) below and run build-windows-installer.bat on your PC.';
  } catch (err) {
    buildState.status = 'error';
    buildState.step = '';
    buildState.error = err instanceof Error ? err.message : 'Windows build requires Windows Project Kit';
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const ZIP_EXCLUDE_DIRS = new Set(['node_modules', 'release', 'dist', 'build', '.git', '.aistudio']);
const ZIP_EXCLUDE_FILES = new Set(['.DS_Store', 'package-lock.json', 'bun.lock', '.env']);

function collectProjectFiles(dir: string, relBase = ''): Array<{ relPath: string; fullPath: string }> {
  const out: Array<{ relPath: string; fullPath: string }> = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ZIP_EXCLUDE_FILES.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (ZIP_EXCLUDE_DIRS.has(entry.name)) continue;
      out.push(...collectProjectFiles(fullPath, relPath));
    } else if (entry.isFile()) {
      out.push({ relPath, fullPath });
    }
  }
  return out;
}

const ZIP_STORE_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.zip',
  '.woff2',
]);

function createProjectZipBuffer(): Buffer {
  const files = collectProjectFiles(process.cwd());
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    let raw = fs.readFileSync(file.fullPath);
    if (file.relPath.endsWith('.bat')) {
      const normalized = raw.toString('utf8').replace(/\r?\n/g, '\r\n');
      raw = Buffer.from(normalized, 'utf8');
    }
    const ext = path.extname(file.relPath).toLowerCase();
    const shouldStore = ZIP_STORE_EXTENSIONS.has(ext);
    const payload = shouldStore ? raw : zlib.deflateRawSync(raw, { level: 6 });
    const compressionMethod = shouldStore ? 0 : 8;
    const nameBuf = Buffer.from(`FormMet/${file.relPath}`, 'utf8');
    const crc = crc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(compressionMethod, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(compressionMethod, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localChunks.push(localHeader, nameBuf, payload);
    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDir, eocd]);
}

interface CachedProjectZip {
  id: string;
  buffer: Buffer;
  createdAt: number;
}

const PROJECT_ZIP_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedProjectZip: CachedProjectZip | null = null;
let cachedProjectZipTimer: NodeJS.Timeout | null = null;

function prepareCachedProjectZip(): CachedProjectZip {
  const buffer = createProjectZipBuffer();
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  cachedProjectZip = { id, buffer, createdAt: Date.now() };
  if (cachedProjectZipTimer) {
    clearTimeout(cachedProjectZipTimer);
  }
  cachedProjectZipTimer = setTimeout(() => {
    cachedProjectZip = null;
    cachedProjectZipTimer = null;
  }, PROJECT_ZIP_CACHE_TTL_MS);
  cachedProjectZipTimer.unref?.();
  return cachedProjectZip;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/windows-builds', (_req, res) => {
    const portableFilename = 'FormMet-Portable-1.3.0-x64.exe';
    const portablePath = path.join(RELEASE_DIR, portableFilename);
    let portableSize: number | null = null;
    try {
      const stat = fs.statSync(portablePath);
      if (stat.isFile() && stat.size >= MIN_VALID_ARTIFACT_BYTES) {
        portableSize = stat.size;
      }
    } catch {
      portableSize = null;
    }

    const artifacts = [
      {
        filename: portableFilename,
        label: ALLOWED_WINDOWS_ARTIFACTS[portableFilename].label,
        description: ALLOWED_WINDOWS_ARTIFACTS[portableFilename].description,
        sizeBytes: portableSize,
        ready: portableSize !== null,
      },
    ];

    const setupFilename = 'FormMet-Setup-1.3.0-x64.exe';
    try {
      const setupStat = fs.statSync(path.join(RELEASE_DIR, setupFilename));
      if (setupStat.isFile() && setupStat.size >= MIN_VALID_ARTIFACT_BYTES) {
        artifacts.push({
          filename: setupFilename,
          label: ALLOWED_WINDOWS_ARTIFACTS[setupFilename].label,
          description: ALLOWED_WINDOWS_ARTIFACTS[setupFilename].description,
          sizeBytes: setupStat.size,
          ready: true,
        });
      }
    } catch {
      // Optional setup exe only shown when present
    }

    res.json({ artifacts, buildState });
  });

  app.post('/api/windows-builds/build', (_req, res) => {
    if (buildState.status !== 'building') {
      void ensurePortableExeBuilt();
    }
    res.json({ buildState });
  });

  app.get('/api/download-project-zip', (req, res) => {
    try {
      const prepareParam = req.query.prepare;
      if (prepareParam === '1' || prepareParam === 'true') {
        const prepared = prepareCachedProjectZip();
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          zipId: prepared.id,
          sizeBytes: prepared.buffer.length,
          filename: 'FormMet-Windows-Project.zip',
        });
        return;
      }

      const offsetParam = req.query.offset;
      const lengthParam = req.query.length;
      if (offsetParam !== undefined && lengthParam !== undefined) {
        const requestedZipId = typeof req.query.zipId === 'string' ? req.query.zipId : '';
        if (!cachedProjectZip || (requestedZipId && cachedProjectZip.id !== requestedZipId)) {
          res.status(409).json({ error: 'Project ZIP session expired — please retry download' });
          return;
        }
        const totalSize = cachedProjectZip.buffer.length;
        const offset = Number(offsetParam);
        const length = Number(lengthParam);
        if (
          !Number.isInteger(offset) ||
          !Number.isInteger(length) ||
          offset < 0 ||
          offset >= totalSize ||
          length <= 0 ||
          length > MAX_CHUNK_BYTES
        ) {
          res.status(400).json({ error: 'Invalid chunk range' });
          return;
        }
        const endExclusive = Math.min(offset + length, totalSize);
        const slice = cachedProjectZip.buffer.subarray(offset, endExclusive);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Length', String(slice.length));
        res.setHeader('X-Total-Size', String(totalSize));
        res.setHeader('Cache-Control', 'no-store');
        res.send(slice);
        return;
      }

      const zipBuf = createProjectZipBuffer();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="FormMet-Windows-Project.zip"');
      res.setHeader('Content-Length', String(zipBuf.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuf);
    } catch (err) {
      console.error('Failed to create project zip:', err);
      res.status(500).json({ error: 'Failed to create project zip' });
    }
  });

  app.get('/api/download-windows/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_WINDOWS_ARTIFACTS, filename)) {
      res.status(404).json({ error: 'Artifact not found' });
      return;
    }

    const filePath = path.join(RELEASE_DIR, filename);
    let stat: fs.Stats;
    try {
      stat = fs.statSync(filePath);
      if (!stat.isFile() || stat.size < MIN_VALID_ARTIFACT_BYTES) {
        res.status(404).json({ error: 'Artifact not ready' });
        return;
      }
    } catch {
      res.status(404).json({ error: 'Artifact not built yet' });
      return;
    }

    const offsetParam = req.query.offset;
    const lengthParam = req.query.length;

    if (offsetParam !== undefined && lengthParam !== undefined) {
      const offset = Number(offsetParam);
      const length = Number(lengthParam);
      if (
        !Number.isInteger(offset) ||
        !Number.isInteger(length) ||
        offset < 0 ||
        offset >= stat.size ||
        length <= 0 ||
        length > MAX_CHUNK_BYTES
      ) {
        res.status(400).json({ error: 'Invalid chunk range' });
        return;
      }

      const end = Math.min(offset + length - 1, stat.size - 1);
      const chunkBytes = end - offset + 1;

      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', String(chunkBytes));
      res.setHeader('X-Total-Size', String(stat.size));
      res.setHeader('Cache-Control', 'no-store');

      const stream = fs.createReadStream(filePath, { start: offset, end });
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to read installer chunk' });
        } else {
          res.destroy();
        }
      });
      stream.pipe(res);
      return;
    }

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('Cache-Control', 'no-store');

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to read installer file' });
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');

  // Self-healing JS recovery module returned when an already-open stale browser tab or cached SW
  // requests a hashed /assets/*.js chunk from an older build. Clears stale SW/caches and reloads once cleanly.
  const STALE_CHUNK_RECOVERY_JS = `
if (typeof window !== 'undefined') {
  try {
    const key = 'formmet.chunk_reload_at';
    const now = Date.now();
    const prev = Number(window.sessionStorage.getItem(key) || '0');
    if (!Number.isFinite(prev) || now - prev > 15000) {
      window.sessionStorage.setItem(key, String(now));
      const cleanCaches = 'caches' in window
        ? window.caches.keys().then((ks) => Promise.all(ks.map((k) => window.caches.delete(k)))).catch(() => {})
        : Promise.resolve();
      const cleanSw = 'serviceWorker' in navigator
        ? navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))).catch(() => {})
        : Promise.resolve();
      Promise.all([cleanCaches, cleanSw]).finally(() => window.location.reload());
      await new Promise(() => {});
    }
  } catch {
    window.location.reload();
    await new Promise(() => {});
  }
}
throw new Error('Failed to fetch dynamically imported module: stale asset chunk after update');
`.trim();

  const handleMissingAsset = (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    if (/\.(?:m?js)$/i.test(req.path)) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.status(200).send(STALE_CHUNK_RECOVERY_JS);
      return;
    }
    res.status(404).type('text/plain').send('Asset not found');
  };

  if (process.env.NODE_ENV === 'production' && fs.existsSync(distIndex)) {
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
        fallthrough: true,
      })
    );
    // Recover stale hashed JS chunks cleanly; never fall back to index.html for missing assets
    app.use('/assets', handleMissingAsset);
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(distIndex);
    });
  } else {
    // In dev mode, serve a self-unregistering sw.js that purges all stale Workbox caches
    // and navigates any stale controlled tabs cleanly onto the live dev server
    app.get('/sw.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.send(
        `self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',(e)=>{e.waitUntil((async()=>{try{const ks=await caches.keys();await Promise.all(ks.map((k)=>caches.delete(k)));}catch{}try{await self.clients.claim();}catch{}let cs=[];try{cs=await self.clients.matchAll({type:'window'});}catch{}try{await self.registration.unregister();}catch{}for(const c of cs){try{await c.navigate(c.url);}catch{}}})());});`
      );
    });
    // Recover any stale production hashed /assets/*.js requests from an old cached tab cleanly
    app.use('/assets', (req, res, next) => {
      const publicAsset = path.join(process.cwd(), 'public', 'assets', req.path);
      if (fs.existsSync(publicAsset)) {
        next();
        return;
      }
      handleMissingAsset(req, res);
    });

    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(hmrDisabled ? { hmr: false } : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`FormMet server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
