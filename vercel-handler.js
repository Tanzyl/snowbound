import {get, put, BlobPreconditionFailedError} from '@vercel/blob'
import {api} from './api.js'

// One private, versioned snapshot per globe. A request reads one consistent
// snapshot. Conditional writes prevent concurrent invites losing memories.
export function makeHandler(storage = {get, put}) {
  return {
    async fetch(request) {
      for (let attempt = 0; attempt < 5; attempt++) {
      let retry = false
      let path, version, globe
      const options = {access:'private', addRandomSuffix:false, contentType:'application/json'}
      const bucket = {
        async get(key) {
          if (key.startsWith('globes/')) {
            path = key + '.json'
            const result = await storage.get(path, {access:'private', useCache:false})
            if (!result) return null
            version = result.blob.etag
            if (!version) throw Error('Missing version')
            globe = await new Response(result.stream).json()
            return {json: async () => globe.info}
          }
          const slot = globe.slots[key]
          return slot && {etag:slot.customMetadata.id,json:async()=>slot.data}
        },
        async list() {
          return {objects:Object.entries(globe.slots).map(([key,s])=>({
            key, uploaded:s.uploaded, etag:s.customMetadata.id, customMetadata:s.customMetadata
          }))}
        },
        async put(key, body, meta) {
          if (key.startsWith('globes/')) {
            return storage.put(key+'.json', JSON.stringify({info:JSON.parse(body),slots:{}}),options)
          }
          const id = globe.slots[key]?.customMetadata.id
          if (meta.onlyIf.etagMatches !== id) return null
          if (meta.customMetadata.empty) delete globe.slots[key]
          else globe.slots[key] = {customMetadata:meta.customMetadata,uploaded:Date.now(),data:JSON.parse(body)}
          return storage.put(path, JSON.stringify(globe), {...options,allowOverwrite:true,ifMatch:version})
        }
      }
      const response = await api(attempt === 4 ? request : request.clone(), {BUCKET:bucket}, error => {
        const conflict = error instanceof BlobPreconditionFailedError
        retry = conflict
        return Response.json({error: conflict
          ? 'Someone just changed this globe. Please try again.'
          : 'Memory storage is unavailable. Check the private Vercel Blob connection.'},
          {status:conflict?409:503,headers:{'Cache-Control':'private, no-store'}})
      })
      if (!retry || attempt === 4) return response
      await new Promise(resolve => setTimeout(resolve, 100 * 2 ** attempt))
      }
    }
  }
}
export default makeHandler()
