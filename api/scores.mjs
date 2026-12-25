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
      const nick=name.trim().replace(/\s+/gu,' ')
      // Serialize claims for the same nickname. The second statement sees the
      // previous claimant's committed run under PostgreSQL READ COMMITTED.
      const [, [result]]=await sql.transaction([
        sql`SELECT pg_advisory_xact_lock(hashtext(lower(${nick})))`,
        sql`WITH owner AS (
          SELECT player_id FROM christmas_arcade_runs
          WHERE lower(btrim(regexp_replace(nickname,'[[:space:]]+',' ','g'))) = lower(${nick})
          ORDER BY score DESC,posted,attempt_id LIMIT 1
        ), accepted AS (
          INSERT INTO christmas_arcade_runs
            (attempt_id,player_id,nickname,score,best_streak,deer_caught)
          SELECT ${id}::uuid,${player}::uuid,${nick},${score}::int,${streak}::int,${deer}::int
          WHERE NOT EXISTS (SELECT FROM owner)
             OR (${req.body.confirmNickname===true}::boolean AND EXISTS (
               SELECT FROM owner WHERE player_id=${player}::uuid))
          ON CONFLICT (attempt_id) DO NOTHING RETURNING attempt_id
        )
        SELECT EXISTS (SELECT FROM accepted) OR EXISTS (
          SELECT FROM christmas_arcade_runs WHERE attempt_id=${id}::uuid
          AND player_id=${player}::uuid AND nickname=${nick}) AS saved,
          EXISTS (SELECT FROM owner WHERE player_id=${player}::uuid) AS returning_player`
      ])
      if (!result.saved) {
        const base=nick.slice(0,17).replace(/[\uD800-\uDBFF]$/,'').trimEnd()
        const [option]=await sql`WITH taken AS (
          SELECT lower(btrim(regexp_replace(nickname,'[[:space:]]+',' ','g'))) AS key
          FROM christmas_arcade_runs
        )
        SELECT ${base} || n AS suggestion FROM generate_series(2,10001) n
        WHERE NOT EXISTS (SELECT FROM taken WHERE key=lower(${base} || n))
        ORDER BY n LIMIT 1`
        return res.status(409).json({taken:true,own:result.returning_player,suggestion:option?.suggestion})
      }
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
