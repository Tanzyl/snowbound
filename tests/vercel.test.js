import test from 'node:test'
import assert from 'node:assert/strict'
import {makeHandler} from '../vercel-handler.js'
import create from '../api/create.js'
import globe from '../api/[id].js'
import remove from '../api/[id]/[item].js'
import {BlobNotFoundError,BlobPreconditionFailedError} from '@vercel/blob'

function setup(){
 const db=new Map()
 const handler=makeHandler({
  async head(path){
   const obj=db.get(path)
   if(!obj)throw new BlobNotFoundError()
   return {etag:obj.etag}
  },
  async get(path,opts){
   assert.equal(opts.access,'private')
   assert.equal(opts.useCache,false)
   const obj=db.get(path)
   // Reproduce the production symptom: the download ETag may differ
   // from the storage API ETag used to enforce conditional writes.
   return obj && {stream:new Response(obj.body).body,blob:{etag:'download-'+obj.etag}}
  },
  async put(path,body,opts){
   assert.equal(opts.access,'private')
   if(db.has(path) && (opts.allowOverwrite===false || db.get(path).etag!==opts.ifMatch))
    throw new BlobPreconditionFailedError()
   db.set(path,{body,etag:crypto.randomUUID()})
   return {pathname:path}
  }
 })
 const call=async(path,body,key='',method=body?'POST':'GET')=>{
  const res=await handler.fetch(new Request('https://example.org/api/'+path,{
   method,headers:{'x-key':key},body:body?JSON.stringify(body):undefined
  }))
  return {status:res.status,...await res.json()}
 }
 return {db,call}
}
const item={type:'fox',color:'#cc1122',message:'Secret',photo:'data:image/jpeg;base64,/9j/AAAA'}

test('new globes, concurrent writes, lock, removal and capacity',async t=>{
 for(const handler of [create,globe,remove])assert.equal(typeof handler.fetch,'function')
 const {call}=setup()
 t.mock.method(Date,'now',()=>Date.UTC(2026,11,24))
 const {id,key}=await call('create',{name:'Test',theme:'Midnight blue'})
 assert.ok(key)
 const results=await Promise.all([call(id,item),call(id,item)])
 assert.deepEqual(results.map(r=>r.status),[200,200])
 const locked=await call(id,null,key)
 assert.equal(locked.items.length,2)
 assert.deepEqual(Object.keys(locked.items[0]).sort(),['color','id','type'])
 t.mock.method(Date,'now',()=>Date.UTC(2026,11,25))
 assert.equal((await call(id)).items[0].message,undefined)
 const opened=await call(id,null,key)
 assert.equal(opened.items[0].photo,item.photo)
 assert.equal(opened.items[0].message,item.message)
 const path=id+'/'+opened.items[0].id
 assert.equal((await call(path,null,'','DELETE')).status,403)
 assert.equal((await call(path,null,key,'DELETE')).status,200)
 assert.equal((await call(id)).items.length,1)
 for(let i=0;i<17;i++)assert.equal((await call(id,item)).status,200)
 assert.equal((await call(id,item)).status,409)
})

test('existing globe with old ETag migrates on contribution, keeps owner and all original memories',async t=>{
 const {db,call}=setup()
 const id=crypto.randomUUID(), key=crypto.randomUUID()
 const path='globes/'+id+'.json',newPath='globes-v2/'+id+'.json'
 const slots={}
 for(let i=0;i<3;i++){
  const customMetadata={id:crypto.randomUUID(),type:'fox',color:'#cc1122'}
  slots['slots/'+id+'/'+i]={customMetadata,uploaded:i,data:{...customMetadata,message:'old '+i,from:'Friend',photo:item.photo}}
 }
 const legacy={info:{key,name:'Existing',theme:'Northern lights'},slots}
 const body=JSON.stringify(legacy)
 db.set(path,{body,etag:'legacy-storage-etag'})
 t.mock.method(Date,'now',()=>Date.UTC(2026,11,24))
 assert.equal((await call(id)).items.length,3)
 assert.equal(db.has(newPath),false)
 const results=await Promise.all([call(id,item),call(id,{...item,message:'second new'})])
 assert.deepEqual(results.map(r=>r.status),[200,200])
 assert.equal(db.get(path).body,body)
 assert.equal((await call(id)).items.length,5)
 const locked=await call(id,null,key)
 assert.equal(locked.owner,true)
 assert.ok(locked.items.every(i=>!('message' in i)))
 t.mock.method(Date,'now',()=>Date.UTC(2026,11,25))
 const opened=await call(id,null,key)
 assert.equal(opened.items.length,5)
 for(let i=0;i<3;i++)assert.deepEqual(opened.items[i],Object.values(slots)[i].data)
 assert.equal((await call(id)).items[0].message,undefined)
 assert.equal((await call(id+'/'+opened.items[0].id,null,key,'DELETE')).status,200)
 assert.equal((await call(id)).items.length,4)
})
