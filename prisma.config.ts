import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// prisma.config.ts 가 있으면 Prisma CLI가 .env 를 자동으로 읽지 않으므로 직접 읽습니다.
// (Vercel 빌드처럼 .env 없이 환경 변수만 있는 곳에서는 건너뜀)
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts', // npx prisma db seed (npm run reset) 가 실행하는 명령
  },
});
