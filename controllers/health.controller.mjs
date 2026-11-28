// GET /api/health — 서버가 떠 있는지만 확인 (로그인·DB 조회 없음)
export function health(req, res) {
  res.json({ ok: true, uptime: Math.round(process.uptime()) });
}
