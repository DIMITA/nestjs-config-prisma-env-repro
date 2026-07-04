#!/usr/bin/env bash
# Each case runs in a FRESH node process — process.env pollution is per-process.
set -e
cd "$(dirname "$0")"
echo "Prisma $(node -e "console.log(require('@prisma/client/package.json').version)")  |  @nestjs/config $(node -e "console.log(require('@nestjs/config/package.json').version)")"
echo ".env -> LOG_LEVEL=warn   .env.local -> LOG_LEVEL=debug   (expected: debug whenever .env.local exists)"
echo

run_case () {
  if [ "$3" = "yes" ]; then cp .env.local.template .env.local; else rm -f .env.local; fi
  echo "== CASE $1 | @prisma/client import: $([ "$2" = "1" ] && echo YES || echo no) | .env.local: $3 =="
  REPRO_PRISMA="$2" node main.js
  echo
}
run_case A 0 no
run_case B 0 yes
run_case C 1 no
run_case D 1 yes
rm -f .env.local
