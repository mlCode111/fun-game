import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
copyFileSync('index.html','dist/index.html')
copyFileSync('christmas-arcade.jpg','dist/christmas-arcade.jpg')
