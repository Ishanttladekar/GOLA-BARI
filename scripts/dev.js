import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function startProcess(label, cwd, command, args) {
  const proc = spawn(command, args, {
    cwd,
    shell: true,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  const prefix = `[${label}] `;
  proc.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.length > 0) process.stdout.write(`${prefix}${line}\n`);
    }
  });
  proc.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.length > 0) process.stderr.write(`${prefix}${line}\n`);
    }
  });

  proc.on('exit', (code) => {
    console.log(`${prefix}exited with code ${code ?? 0}`);
  });

  return proc;
}

const serverProc = startProcess('SERVER', path.join(rootDir, 'server'), 'npm', ['run', 'dev']);
const clientProc = startProcess('CLIENT', path.join(rootDir, 'client'), 'npm', ['run', 'dev']);

function shutdown() {
  for (const proc of [serverProc, clientProc]) {
    if (!proc.killed) {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(proc.pid), '/f', '/t']);
      } else {
        proc.kill('SIGTERM');
      }
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
