// Starts the backend (node server.js) and the frontend (npm run dev) together.
// Usage: node start.js   (stop both with Ctrl+C)
const { spawn, execSync } = require('child_process');
const path = require('path');

const services = [
  { name: 'backend', cwd: 'application/backend', cmd: 'node server.js' },
  { name: 'frontend', cwd: 'application/frontend', cmd: 'npm run dev' },
];

const children = [];
let shuttingDown = false;

// Prefixes every output line with the service name so the two logs stay readable.
function pipeWithPrefix(stream, out, name) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();
    for (const line of lines) out.write(`[${name}] ${line}\n`);
  });
  stream.on('end', () => {
    if (buffer) out.write(`[${name}] ${buffer}\n`);
  });
}

// With shell: true the child is a shell wrapping the real process, so on
// Windows the whole process tree has to be killed rather than just the shell.
function kill(child) {
  if (child.exitCode !== null || child.killed) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // Process already gone.
  }
}

function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  children.forEach(kill);
  process.exit(code);
}

for (const { name, cwd, cmd } of services) {
  const child = spawn(cmd, {
    cwd: path.join(__dirname, cwd),
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  pipeWithPrefix(child.stdout, process.stdout, name);
  pipeWithPrefix(child.stderr, process.stderr, name);
  child.on('exit', (code) => {
    if (shuttingDown) return;
    console.error(`[${name}] exited with code ${code}; stopping the other service.`);
    shutdown(code || 1);
  });
  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
