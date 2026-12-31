import {BufferAttribute} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Keep each primitive's own vertex indices. Expanding every triangle before
// batching repeats normals and texture coordinates up to six times on curved
// surfaces. Never weld coincident vertices across UV seams or sharp edges.
export function mergeParts(parts) {
  if(parts.length===1)return parts[0]
  if(parts.some(g=>g.index)){
    for(const g of parts){
      if(g.index)continue
      const size=g.attributes.position.count
      const indices=size>=65535?new Uint32Array(size):new Uint16Array(size)
      for(let i=0;i<size;i++)indices[i]=i
      g.setIndex(new BufferAttribute(indices,1))
    }
  }
  return mergeGeometries(parts,false)
}
