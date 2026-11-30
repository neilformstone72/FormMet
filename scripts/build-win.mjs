import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);

function run(cmd, extraEnv = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false', ...extraEnv },
  });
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
          const candidate = path.join(nsisDir, process.platform === 'darwin' ? 'mac' : 'linux', 'makensis');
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

run('node scripts/generate-icon.mjs');
run('npx vite build');

if (process.platform === 'win32') {
  // Native Windows build produces win-unpacked, NSIS Setup EXE, and Portable EXE directly
  run('npx electron-builder --win --config electron-builder.yml');
} else {
  // Cross-compile on Linux/macOS using system or app-builder-lib makensis
  run('npx electron-builder --win dir --config electron-builder.yml');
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
