import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
copyFileSync('index.html','dist/index.html')

// One-time rename for the original ten sample runs only.
if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_ID === 'prj_vr3gf8FneSSeFwAN0pL4uSVfMzzd') {
  const { neon } = await import('@neondatabase/serverless')
  const ids = [
    "f6b9f1f9-151c-5565-87c1-26dfc2dcf7f3",
    "c3248514-cc6b-5657-a7a3-a7f96fe3c523",
    "f7a2d1a5-20a5-5580-8636-d24df70937a0",
    "54b7e961-cc3c-50f7-8b9f-d02bd425cf30",
    "84607ab7-7171-516d-a4a7-dbd06993db9f",
    "3610aa25-268f-5aea-8e4e-2b31889f9e4c",
    "7fa6155b-af9b-5d50-884b-fdea8d6d2936",
    "2942e179-6b1d-5807-9bdc-388ab84dbc97",
    "3a819229-a2b6-54e2-a4c5-19b221917414",
    "7af222e7-a22f-517e-96d8-8383b9cadd5e"
]
  try {
    const sql = neon(process.env.DATABASE_URL)
    await sql`UPDATE christmas_arcade_runs SET nickname = left(nickname,-7)
      WHERE attempt_id = ANY(${ids}::uuid[]) AND right(nickname,7) = ' (Test)'`
  } catch {
    throw new Error('Sample run rename failed')
  }
}
