import {api} from '../api.js'
export default {async fetch(req,env){
 const p=new URL(req.url).pathname
 if(p.startsWith('/api/'))return api(req,env)
 if(FONTS[p])return new Response(Uint8Array.from(atob(FONTS[p]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'font/woff2'}})
 return new Response(p==='/app.js'?JS:HTML,{headers:{'Content-Type':p==='/app.js'?'text/javascript':'text/html; charset=utf-8','Referrer-Policy':'no-referrer'}})
}}
