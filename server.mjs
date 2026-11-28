// 로컬 실행 진입점 (npm run dev / npm start). Express 앱 구성은 app.mjs, Vercel 배포 진입점은 api/index.mjs
import { createApp } from './app.mjs';

// 기본 http://127.0.0.1:4317 — requests.http 의 @baseUrl 과 같은 주소
const port = Number(process.env.PORT) || 4317;
const host = process.env.HOST || '127.0.0.1';

createApp().listen(port, host, err => {
  if (err) {
    console.error(err.code === 'EADDRINUSE' ? `포트 ${port}가 이미 사용 중입니다. 실행 중인 PICK Studio를 종료하거나 PORT를 바꾸세요.` : err.message);
    process.exit(1);
  }
  console.log(`PICK Studio: http://${host}:${port}`);
});
