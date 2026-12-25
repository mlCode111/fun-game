import { neon } from '@neondatabase/serverless'

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const bounded = (n,max) => Number.isInteger(n) && n>=0 && n<=max
let initialized = false

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  if (!['GET','POST'].includes(req.method)) {
    res.setHeader('Allow','GET, POST')
    return res.status(405).end()
  }
  const write = req.method==='POST'
  const {p_attempt_id:id,p_player_id:player,p_nickname:name,p_score:score,
    p_best_streak:streak,p_deer_caught:deer} = req.body || {}
  if (write && (!req.headers['content-type']?.startsWith('application/json') ||
    typeof id!=='string' || !uuid.test(id) || typeof player!=='string' || !uuid.test(player) ||
    typeof name!=='string' || !name.trim() || name.length>24 || /[\x00-\x1f]/.test(name) ||
    !bounded(score,10000) || !bounded(streak,1000) || !bounded(deer,10))) {
    return res.status(400).json({error:'Invalid score'})
  }
  try {
    const sql = neon(process.env.DATABASE_URL)
    if (!initialized) {
      await sql`CREATE TABLE IF NOT EXISTS christmas_arcade_runs (
        attempt_id uuid PRIMARY KEY, player_id uuid NOT NULL, nickname varchar(24) NOT NULL,
        score integer NOT NULL, best_streak integer NOT NULL, deer_caught integer NOT NULL,
        posted timestamptz NOT NULL DEFAULT now())`
      initialized=true
    }
    if (write) {
      await sql`INSERT INTO christmas_arcade_runs
        (attempt_id,player_id,nickname,score,best_streak,deer_caught)
        VALUES (${id},${player},${name.trim()},${score},${streak},${deer})
        ON CONFLICT (attempt_id) DO NOTHING`
      return res.json(true)
    }
    const rows=await sql`SELECT nickname,score,best_streak,deer_caught FROM (
      SELECT DISTINCT ON (name_key) * FROM (
        SELECT *, lower(btrim(regexp_replace(nickname,'[[:space:]]+',' ','g'))) AS name_key
        FROM christmas_arcade_runs
      ) named
      ORDER BY name_key,score DESC,posted,attempt_id
    ) r ORDER BY score DESC,posted,attempt_id LIMIT 100`
    return res.json(rows)
  } catch {
    return res.status(503).json({error:'Leaderboard unavailable'})
  }
}
