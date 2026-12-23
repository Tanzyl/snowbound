import {get, head, put, BlobNotFoundError, BlobPreconditionFailedError} from '@vercel/blob'
import {api} from './api.js'

const options = {access:'private', addRandomSuffix:false, contentType:'application/json',cacheControlMaxAge:60}
const readOptions = {access:'private',useCache:false,headers:{'accept-encoding':'identity'}}
const conflict = () => new BlobPreconditionFailedError()

export function makeHandler(storage = {get, head, put}) {
  async function metadata(path) {
    try { return await storage.head(path) }
    catch(error) { if(error instanceof BlobNotFoundError) return null; throw error }
  }

  return {
    async fetch(request) {
      for(let attempt=0; attempt<5; attempt++){
        let retry=false, path, version, globe
        const bucket = {
          async get(key) {
            if(key.startsWith('globes/')){
              // The legacy snapshot stays intact. The first mutation claims
              // a new snapshot atomically, preserving all IDs and owner keys.
              path = 'globes-v2/' + key.slice('globes/'.length) + '.json'
              const before = await metadata(path)
              if(before){
                const result = await storage.get(path,readOptions)
                if(!result || !before.etag) throw conflict()
                globe=await new Response(result.stream).json()
                const after=await metadata(path)
                if(!after || before.etag!==after.etag) throw conflict()
                // Use the storage API's canonical ETag, not the download
                // response's potentially transformed HTTP ETag.
                version=after.etag
              }else{
                const legacy=await storage.get(key+'.json',readOptions)
                if(!legacy) return null
                globe=await new Response(legacy.stream).json()
              }
              return {json:async()=>globe.info}
            }
            const slot=globe.slots[key]
            return slot && {etag:slot.customMetadata.id,json:async()=>slot.data}
          },
          async list(){
            return {objects:Object.entries(globe.slots).map(([key,s])=>({
              key,uploaded:s.uploaded,etag:s.customMetadata.id,customMetadata:s.customMetadata
            }))}
          },
          async put(key,body,meta){
            if(key.startsWith('globes/')){
              return storage.put('globes-v2/'+key.slice('globes/'.length)+'.json',
                JSON.stringify({info:JSON.parse(body),slots:{}}),{...options,allowOverwrite:false})
            }
            const id=globe.slots[key]?.customMetadata.id
            if(meta.onlyIf.etagMatches!==id) return null
            if(meta.customMetadata.empty) delete globe.slots[key]
            else globe.slots[key]={customMetadata:meta.customMetadata,uploaded:Date.now(),data:JSON.parse(body)}
            if(version) return storage.put(path,JSON.stringify(globe),{...options,allowOverwrite:true,ifMatch:version})
            // A concurrent migration can only create this path once.
            // Re-read the winning snapshot and replay the mutation.
            try {
              return await storage.put(path,JSON.stringify(globe),{...options,allowOverwrite:false})
            } catch(error) {
              if(error instanceof BlobPreconditionFailedError ||
                 (/already exists|overwrite/i.test(error.message||'') && await metadata(path))) throw conflict()
              throw error
            }
          }
        }
        const response=await api(attempt===4?request:request.clone(),{BUCKET:bucket},error=>{
          retry=error instanceof BlobPreconditionFailedError
          return Response.json({error:retry
            ? 'The globe is busy saving memories. Please try again in a moment.'
            : 'Memory storage is unavailable. Check the private Vercel Blob connection.'},
            {status:retry?409:503,headers:{'Cache-Control':'private, no-store'}})
        })
        if(!retry || attempt===4) return response
        await new Promise(resolve=>setTimeout(resolve,100*2**attempt+Math.random()*50))
      }
    }
  }
}
export default makeHandler()
