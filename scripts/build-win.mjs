import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);

const CLEAN_ENV = {
  ...process.env,
  CSC_IDENTITY_AUTO_DISCOVERY: 'false',
  WIN_CSC_LINK: '',
  CSC_LINK: '',
};

function run(cmd, extraEnv = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...CLEAN_ENV, ...extraEnv },
  });
}

function cleanPreviousRelease() {
  const unpacked = path.resolve('release', 'win-unpacked');
  if (fs.existsSync(unpacked)) {
    try {
      fs.rmSync(unpacked, { recursive: true, force: true });
    } catch (err) {
      throw new Error(
        `Cannot clean ${unpacked} — close any running FormMet.exe window first and try again. (${err instanceof Error ? err.message : String(err)})`
      );
    }
  }
}

async function findNsisBinary() {
  try {
    execSync('which makensis', { stdio: 'ignore' });
    return { bin: 'makensis', env: {} };
  } catch {
    const cacheBase = path.join(os.homedir(), '.cache', 'electron-builder');
    if (fs.existsSync(cacheBase)) {
      for (const entry of fs.readdirSync(cacheBase)) {
        if (!entry.startsWith('nsis-')) continue;
        const outer = path.join(cacheBase, entry);
        if (!fs.statSync(outer).isDirectory()) continue;
        for (const sub of fs.readdirSync(outer)) {
          const nsisDir = path.join(outer, sub);
          const candidate = path.join(
            nsisDir,
            process.platform === 'darwin' ? 'mac' : 'linux',
            'makensis'
          );
          if (fs.existsSync(candidate)) {
            return { bin: candidate, env: { NSISDIR: nsisDir } };
          }
        }
      }
    }
    const { getMakeNsisPath } = require('app-builder-lib/out/toolsets/windows.js');
    const resolved = await getMakeNsisPath('0.0.0');
    const nsisDir = path.dirname(path.dirname(resolved.path));
    return { bin: resolved.path, env: { NSISDIR: nsisDir } };
  }
}

function ensureElectronEntryConfig() {
  const mainEntry = 'electron/main.cjs';
  const mainAbs = path.resolve(mainEntry);
  if (!fs.existsSync(mainAbs)) {
    throw new Error(
      `Missing Electron entry file "${mainEntry}". Re-extract the full FormMet Windows Project Kit (.zip) into a clean folder and re-run.`
    );
  }

  const pkgPath = path.resolve('package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  if (pkg.main !== mainEntry) {
    console.log(
      `[*] Updating package.json "main" from ${JSON.stringify(pkg.main ?? null)} to "${mainEntry}"`
    );
    pkg.main = mainEntry;
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
  }

  const distIndex = path.resolve('dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error('Vite build did not produce dist/index.html.');
  }
}

cleanPreviousRelease();
run('node scripts/generate-icon.mjs');
run('npm run build');
ensureElectronEntryConfig();

const electronBuilderCli = path.resolve('node_modules', 'electron-builder', 'cli.js');
if (!fs.existsSync(electronBuilderCli)) {
  throw new Error(
    'electron-builder is not installed in node_modules. Run build-windows-installer.bat or: npm install --no-save electron electron-builder'
  );
}

if (process.platform === 'win32') {
  run(`node "${electronBuilderCli}" --win --config electron-builder.yml`);
} else {
  run(`node "${electronBuilderCli}" --win dir --config electron-builder.yml`);
  const nsis = await findNsisBinary();
  run(`"${nsis.bin}" scripts/installer.nsi`, nsis.env);
  run(`"${nsis.bin}" scripts/portable.nsi`, nsis.env);
}

console.log('\nWindows build complete! Artifacts in release/:');
if (fs.existsSync(path.resolve('release'))) {
  for (const file of fs.readdirSync(path.resolve('release'))) {
    if (file.endsWith('.exe')) {
      const sizeMB = (fs.statSync(path.resolve('release', file)).size / (1024 * 1024)).toFixed(1);
      console.log(`  - release/${file} (${sizeMB} MB)`);
    }
  }
}
