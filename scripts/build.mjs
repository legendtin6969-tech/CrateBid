import { build } from 'esbuild'
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { ROLES } from '../src/game/roles.js'

export const actors=['host', ...Object.keys(ROLES)]
export const actorFile=key=>(key==='trader'?'dealer':key)+'.glb'
export async function castMarkup(){
  const folder='assets/characters/rigged'
  const assets=(await readdir(folder)).filter(file=>file.endsWith('.glb')).sort()
  if(assets.join()!==actors.map(actorFile).sort().join())throw Error('Check the host and all buyer models')
  const cast=await Promise.all(actors.map(async key=>{
    const data=await readFile(folder+'/'+actorFile(key))
    const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
    if(data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(8)!==data.length||
      !json.nodes.some(n=>n.skin===0&&n.mesh===0)||!json.animations?.some(a=>a.name===(key==='host'?'Strike':'BidR'))||
      json.meshes[0].primitives[0].targets?.length!==5||!json.images[0]?.mimeType)throw Error('Invalid rigged asset '+key)
    return '<script type="application/octet-stream" data-actor="'+key+'">'+data.toString('base64')+'</script>'
  }))
  return cast.join('\n')
}

export async function bundle(dev = false) {
  const [template, license, js, css] = await Promise.all([
    readFile('src/shell.html', 'utf8'),
    readFile('node_modules/three/LICENSE', 'utf8'),
    build({
      entryPoints: ['src/main.js'], bundle: true, minify: !dev, write: false,
      format: 'iife', target: 'es2020', charset: 'utf8', legalComments: 'inline',
      define: { __DEV__: String(dev), __PROCEDURAL_CAST__: 'true' },
    }),
    build({ entryPoints: ['src/ui/theme.css'], bundle: true, minify: !dev, write: false, charset: 'utf8' }),
  ])
  const cast=''
  const strip=':root{--portraits:none}\n'
  return template.replace('<!--CAST-->',()=>cast).replace('<head>', () => '<head>\n<!-- Three.js\n' + license + '\n-->').replace('/*STYLE*/', () => strip+css.outputFiles[0].text)
    .replace('/*CODE*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const page = await bundle()
  await mkdir('dist', { recursive: true })
  await writeFile('dist/index.html', page)
  console.log('dist/index.html  •  ' + (Buffer.byteLength(page) / 1024).toFixed(0) + ' KiB  •  offline')
}
