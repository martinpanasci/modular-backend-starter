import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';

const resolve = createRequire(import.meta.url).resolve;
function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
    .split('\0')
    .filter(Boolean);
}

function changedFiles() {
  if (!existsSync('.git')) return ['.'];
  const files = new Set([
    ...git('diff', '--name-only', '-z'),
    ...git('diff', '--cached', '--name-only', '-z'),
    ...git('ls-files', '--others', '--exclude-standard', '-z'),
  ]);
  return [...files].filter((file) => existsSync(file)).map((file) => './' + file);
}

function run(bin, args) {
  console.log(bin);
  execFileSync(
    process.execPath,
    [
      join(dirname(resolve(bin.split('/')[0] + '/package.json')), ...bin.split('/').slice(1)),
      ...args,
    ],
    { stdio: 'inherit' },
  );
}

const files = changedFiles();
for (let i = 0; i < files.length; i += 50) {
  const batch = files.slice(i, i + 50);
  const code = batch.filter((file) => file === '.' || /\.[cm]?[jt]sx?$/.test(file));
  if (code.length) run('eslint/bin/eslint.js', ['--no-warn-ignored', ...code]);
  run('prettier/bin/prettier.cjs', ['--check', '--ignore-unknown', ...batch]);
}
run('typescript/bin/tsc', ['--noEmit']);
