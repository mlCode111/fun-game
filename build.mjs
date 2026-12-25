import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const url = process.env.SUPABASE_URL
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ||
    !/^sb_publishable_[\w-]+$/.test(publishableKey)) {
  throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY before deployment')
}
const html = readFileSync('index.html','utf8')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',html.replace("{url:'', publishableKey:''}",JSON.stringify({url,publishableKey})))
