# nest-config env-order repro

Reproduces the `@nestjs/config` "`.env` wins over `.env.local`" report
([nestjs/config issue](https://github.com/nestjs/config)): a `registerAs()`
config file that imports something from `@prisma/client` sees the wrong value,
because **Prisma 6.x loads `.env` at import time** and neither dotenv nor
`@nestjs/config` override an already-set `process.env` key.

## Run

```bash
npm install        # runs `prisma generate` via postinstall
npm run matrix
```

Each case runs in a fresh `node` process (env pollution is per-process).

## Result matrix

`.env` sets `LOG_LEVEL=warn`, `.env.local` sets `LOG_LEVEL=debug`.
Expected: `debug` whenever `.env.local` exists.

| # | `@prisma/client` import | env files | Prisma 6.5.0 | Prisma 7.8.0 |
|---|---|---|---|---|
| A | no  | `.env` only          | `warn`  | `warn`  |
| B | no  | `.env` + `.env.local` | `debug` | `debug` |
| C | yes | `.env` only          | `warn`  | `warn`  |
| D | yes | `.env` + `.env.local` | **`warn`** ❌ | **`debug`** ✅ |

The only difference between B (correct) and D (bug) is the Prisma import.

## Why

`main.js` logs `process.env.LOG_LEVEL` at each step. On 6.x, right after
`require()`-ing the config file — **before `ConfigModule` even runs** —
`LOG_LEVEL` is already `"warn"`. A bare `require('@prisma/client')` (just to
read the `AmLogLevel` enum, no `new PrismaClient()`) loads `.env`.

## Testing against Prisma 7 (the fix)

Column 4 of the matrix comes from these exact steps on Prisma 7.8.0:

```bash
npm i @prisma/client@7 prisma@7
# Prisma 7 removed `url` from the datasource block — delete the
# `url = env("DATABASE_URL")` line in prisma/schema.prisma, or
# `prisma generate` fails with P1012.
npx prisma generate
npm run matrix
```

On Prisma 7 the import no longer loads `.env` (`[after-config-require]` stays
`undefined` even with the import), so case D returns `debug`. Upgrade fixes it.

## Self-check

```bash
npm test
```

`test.js` asserts all four cases. It is **version-aware**: on Prisma ≤6 it
asserts the bug (case D → `warn`), on Prisma 7 it asserts the fix (case D →
`debug`). So `npm test` stays green as a correct characterization on either
version — and turns red if the behavior ever diverges from what this repro claims.
