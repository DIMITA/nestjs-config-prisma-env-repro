require('reflect-metadata');

const stamp = (label) =>
  console.log(`[${label}] process.env.LOG_LEVEL = ${JSON.stringify(process.env.LOG_LEVEL)}`);

async function main() {
  stamp('start'); // before anything is required

  const usePrisma = process.env.REPRO_PRISMA === '1';
  const loggerConfig = require(
    usePrisma ? './logger.config.prisma.js' : './logger.config.noprisma.js',
  );

  stamp('after-config-require'); // did importing @prisma/client already populate process.env?

  const { NestFactory } = require('@nestjs/core');
  const { Module } = require('@nestjs/common');
  const { ConfigModule } = require('@nestjs/config');

  class AppModule {}
  Module({
    imports: [
      ConfigModule.forRoot({
        cache: true,
        expandVariables: true,
        envFilePath: ['.env.local', '.env'], // .env.local should win
        load: [loggerConfig],
      }),
    ],
  })(AppModule);

  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  stamp('after-nest-init');

  const resolved = app.get(loggerConfig.KEY);
  console.log(`[RESOLVED] loggerConfig.level = ${JSON.stringify(resolved.level)}`);
  await app.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
