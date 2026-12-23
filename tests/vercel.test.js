import test from 'node:test'
import assert from 'node:assert/strict'
import {makeHandler} from '../vercel-handler.js'
import create from '../api/create.js'
import globe from '../api/[id].js'
import remove from '../api/[id]/[item].js'
import {BlobPreconditionFailedError} from '@vercel/blob'

test('handlers, Christmas access, concurrent writes and removal', async t=>{
  for(const handler of [create,globe,remove]) assert.equal(typeof handler.fetch,'function')
  const db = new Map()
  const handler=makeHandler({
    async get(path,opts){
      assert.equal(opts.access,'private')
      assert.equal(opts.useCache,false)
      const obj=db.get(path)
      return obj && {stream:new Response(obj.body).body,blob:{etag:obj.etag}}
    },
    async put(path,body,opts){
      assert.equal(opts.access,'private')
      if(db.get(path)?.etag!==opts.ifMatch) throw new BlobPreconditionFailedError()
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
  t.mock.method(Date,'now',()=>Date.UTC(2026,11,24))
  const {id,key}=await call('create',{name:'Test',theme:'Midnight blue'})
  assert.ok(key)
  const item={type:'fox',color:'#cc1122',message:'Secret',photo:'data:image/jpeg;base64,/9j/AAAA'}
  const results=await Promise.all([call(id,item),call(id,item)])
  assert.deepEqual(results.map(r=>r.status).sort(),[200,200])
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
