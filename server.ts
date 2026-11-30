import express from 'express';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import zlib from 'node:zlib';
import { createServer as createViteServer } from 'vite';

const require = createRequire(import.meta.url);

interface ArtifactMeta {
  label: string;
  description: string;
}

const ALLOWED_WINDOWS_ARTIFACTS: Record<string, ArtifactMeta> = {
  'FormMet-Portable-1.0.0-x64.exe': {
    label: 'Standalone Portable (.exe)',
    description: 'Single-file offline Windows executable — no installation needed',
  },
  'FormMet-Setup-1.0.0-x64.exe': {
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
    buildState.step = 'Generating app icons…';
    await runAsync(process.execPath, ['scripts/generate-icon.mjs']);

    if (!fs.existsSync(path.resolve('dist', 'index.html'))) {
      buildState.step = 'Compiling web application bundle…';
      await runAsync('npx', ['vite', 'build']);
    }

    const unpackedExe = path.join(RELEASE_DIR, 'win-unpacked', 'FormMet.exe');
    let hasUnpacked = false;
    try {
      hasUnpacked = fs.statSync(unpackedExe).size > 50 * 1024 * 1024;
    } catch {
      hasUnpacked = false;
    }

    if (!hasUnpacked) {
      buildState.step = 'Packaging Windows x64 Electron runtime…';
      await runAsync('npx', ['electron-builder', '--win', 'dir', '--config', 'electron-builder.yml']);
    }

    buildState.step = 'Preparing Windows packager (NSIS)…';
    const { getMakeNsisPath } = require('app-builder-lib/out/toolsets/windows.js') as {
      getMakeNsisPath: (ver: string) => Promise<{ path: string }>;
    };
    const resolved = await getMakeNsisPath('0.0.0');
    const nsisDir = path.dirname(path.dirname(resolved.path));

    buildState.step = 'Compiling standalone FormMet-Portable-1.0.0-x64.exe…';
    await runAsync(resolved.path, ['scripts/portable.nsi'], { NSISDIR: nsisDir });

    buildState.status = 'idle';
    buildState.step = '';
  } catch (err) {
    buildState.status = 'error';
    buildState.step = '';
    buildState.error = err instanceof Error ? err.message : 'Windows build failed';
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

const ZIP_EXCLUDE_DIRS = new Set(['node_modules', 'release', 'dist', 'build', '.git']);

function collectProjectFiles(dir: string, relBase = ''): Array<{ relPath: string; fullPath: string }> {
  const out: Array<{ relPath: string; fullPath: string }> = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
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

function createProjectZipBuffer(): Buffer {
  const files = collectProjectFiles(process.cwd());
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const raw = fs.readFileSync(file.fullPath);
    const compressed = zlib.deflateRawSync(raw, { level: 6 });
    const nameBuf = Buffer.from(`FormMet/${file.relPath}`, 'utf8');
    const crc = crc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localChunks.push(localHeader, nameBuf, compressed);
    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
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

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/windows-builds', (_req, res) => {
    const portableFilename = 'FormMet-Portable-1.0.0-x64.exe';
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

    const setupFilename = 'FormMet-Setup-1.0.0-x64.exe';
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

  app.get('/api/download-project-zip', (_req, res) => {
    try {
      const zipBuf = createProjectZipBuffer();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="FormMet-Windows-Project.zip"');
      res.setHeader('Content-Length', String(zipBuf.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuf);
    } catch {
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`FormMet server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
