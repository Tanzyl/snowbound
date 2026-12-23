import fs from 'node:fs'
import {build} from 'esbuild'
const app=(await build({entryPoints:['app.js'],bundle:true,minify:true,write:false})).outputFiles[0].text
const fonts={}
for(const [path,font,style] of [['story','cormorant-garamond','500-normal'],['italic','cormorant-garamond','500-italic'],['sans','dm-sans','400-normal']])fonts['/'+path+'.woff2']=fs.readFileSync('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+style+'.woff2','base64')
if(process.argv.includes("--vercel")){
  fs.mkdirSync("public",{recursive:true})
  fs.copyFileSync("index.html","public/index.html")
  fs.writeFileSync("public/app.js",app)
  for(const [path,data] of Object.entries(fonts)) fs.writeFileSync("public"+path,Buffer.from(data,"base64"))
}else
await build({entryPoints:['worker/index.js'],bundle:true,platform:'browser',format:'esm',outfile:'dist/server/index.js',define:{HTML:JSON.stringify(fs.readFileSync('index.html','utf8')),JS:JSON.stringify(app),FONTS:JSON.stringify(fonts)}})
