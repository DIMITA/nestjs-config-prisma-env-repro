const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

process.chdir(__dirname);
const prismaMajor = parseInt(require('@prisma/client/package.json').version.split('.')[0], 10);

const parseVal = (s) => (s.trim() === 'undefined' ? undefined : JSON.parse(s.trim()));

function runCase({ prisma, local }) {
  if (local) fs.copyFileSync('.env.local.template', '.env.local');
  else fs.rmSync('.env.local', { force: true });
  try {
    const out = execFileSync('node', ['main.js'], {
      env: { ...process.env, REPRO_PRISMA: prisma ? '1' : '0' },
      encoding: 'utf8',
    });
    return {
      resolved: parseVal(out.match(/\[RESOLVED\] loggerConfig\.level = (.+)/)[1]),
      afterRequire: parseVal(out.match(/\[after-config-require\] process\.env\.LOG_LEVEL = (.+)/)[1]),
    };
  } finally {
    fs.rmSync('.env.local', { force: true });
  }
}

test(`A: no import, .env only -> warn`, () => {
  assert.equal(runCase({ prisma: false, local: false }).resolved, 'warn');
});

test(`B: no import, .env.local present -> debug (baseline, both versions)`, () => {
  assert.equal(runCase({ prisma: false, local: true }).resolved, 'debug');
});

test(`C: import, .env only -> warn`, () => {
  assert.equal(runCase({ prisma: true, local: false }).resolved, 'warn');
});

test(`D: import + .env.local (the whole point) [Prisma major ${prismaMajor}]`, () => {
  const d = runCase({ prisma: true, local: true });
  if (prismaMajor <= 6) {
    assert.equal(d.afterRequire, 'warn', 'Prisma <=6 should load .env at import time');
    assert.equal(d.resolved, 'warn', 'BUG: .env wins over .env.local on Prisma <=6');
  } else {
    assert.equal(d.afterRequire, undefined, 'Prisma 7 should NOT load .env at import');
    assert.equal(d.resolved, 'debug', 'FIXED: .env.local wins on Prisma 7');
  }
});
