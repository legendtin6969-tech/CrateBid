// Builds clean TapTap H5 mini-game static package in release/taptap-h5/
// and zips it to release/cratebid-taptap-h5.zip (relative ./assets/... paths, on-demand GLBs).
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdir,rm,readFile,writeFile,copyFile,readdir,stat} from 'node:fs/promises'
import {join,relative,resolve} from 'node:path'
import {ROLES} from '../src/game/roles.js'

const actors=['host',...Object.keys(ROLES)]
const actorFile=key=>(key==='trader'?'dealer':key)+'.glb'
const tagIdx=process.argv.indexOf('--tag')
const tag=tagIdx>=0&&process.argv[tagIdx+1]?process.argv[tagIdx+1].replace(/[^a-zA-Z0-9_-]/g,''):''
const suffix=tag?'-'+tag:''
const outDir=resolve(`release/taptap-h5${suffix}`)
const assetsDir=join(outDir,'assets')
const actorsDir=join(assetsDir,'actors')
const zipPath=resolve(`release/cratebid-taptap-h5${suffix}.zip`)

function sha256(buf){
  return createHash('sha256').update(buf).digest('hex')
}

async function listFiles(dir){
  const entries=await readdir(dir,{withFileTypes:true})
  const files=[]
  for(const e of entries){
    if(e.name==='.DS_Store')continue
    const full=join(dir,e.name)
    if(e.isDirectory())files.push(...await listFiles(full))
    else files.push(full)
  }
  return files.sort()
}

function assertCleanRelative(content,label){
  const stripped=content.replaceAll('http://www.w3.org/2000/svg','')
  const ext=stripped.match(/https?:\/\/[^\s"'`)<>]+/g)
  if(ext){
    // Allow Three.js MIT license / comment URLs only if purely inside comment blocks
    const nonComment=stripped
      .replace(/\/\*[\s\S]*?\*\//g,'')
      .replace(/<!--[\s\S]*?-->/g,'')
    const liveUrls=nonComment.match(/(?:src|href|url)\s*[=(]\s*['"]?https?:\/\/[^\s"'`)<>]+/gi)
    if(liveUrls)throw Error(`External asset URL found in ${label}: ${liveUrls.join(', ')}`)
  }
  const rootRel=stripped.match(/(?:src|href|fetch\(|url\()\s*[=(]\s*['"]\/assets\//gi)
  if(rootRel)throw Error(`Root-relative /assets/ path found in ${label}: ${rootRel.join(', ')}`)
}

// 1. Clean output directory & old zip
await rm(outDir,{recursive:true,force:true})
await rm(zipPath,{force:true})
await mkdir(assetsDir,{recursive:true})

// 2. Build JS & CSS bundles (no inline GLB/portraits)
const [template,license,jsRes,cssRes]=await Promise.all([
  readFile('src/shell.html','utf8'),
  readFile('node_modules/three/LICENSE','utf8'),
  build({
    entryPoints:['src/main.js'],bundle:true,minify:true,write:false,
    format:'iife',target:'es2020',charset:'utf8',legalComments:'inline',
    define:{__DEV__:'false',__PROCEDURAL_CAST__:'true'}
  }),
  build({
    entryPoints:['src/ui/theme.css'],bundle:true,minify:true,write:false,charset:'utf8'
  })
])

const jsText=jsRes.outputFiles[0].text
const cssText=':root{--portraits:none}\n'+cssRes.outputFiles[0].text
const htmlText=template
  .replace('<!--CAST-->','')
  .replace('<head>',()=>'<head>\n<!-- Three.js\n'+license+'\n-->')
  .replace('<style>/*STYLE*/</style>','<link rel="stylesheet" href="./assets/app.css">')
  .replace('<script>/*CODE*/</script>','<script defer src="./assets/app.js"></script>')

assertCleanRelative(htmlText,'index.html')
assertCleanRelative(cssText,'assets/app.css')
assertCleanRelative(jsText,'assets/app.js')

await writeFile(join(outDir,'index.html'),htmlText)
await writeFile(join(assetsDir,'app.js'),jsText)
await writeFile(join(assetsDir,'app.css'),cssText)
// Source-only release has no generated character assets.

// 4. Write MANIFEST.sha256.json
const allFiles=await listFiles(outDir)
const manifestFiles=[]
let totalBytes=0
for(const f of allFiles){
  const rel=relative(outDir,f).replaceAll('\\','/')
  const buf=await readFile(f)
  totalBytes+=buf.length
  manifestFiles.push({path:rel,bytes:buf.length,sha256:sha256(buf)})
}
const initialBytes=Buffer.byteLength(htmlText)+Buffer.byteLength(jsText)+Buffer.byteLength(cssText)
const manifest={
  package:`cratebid-taptap-h5${suffix}`,
  generatedAt:new Date().toISOString(),
  entry:'index.html',
  totalFiles:manifestFiles.length,
  totalBytes,
  initialShellBytes:initialBytes,
  files:manifestFiles
}
await writeFile(join(outDir,'MANIFEST.sha256.json'),JSON.stringify(manifest,null,2)+'\n')

// 5. Zip with root index.html (excluding .DS_Store)
execFileSync('zip',['-r','-q',zipPath,'.','-x','*.DS_Store'],{cwd:outDir,stdio:'inherit'})
const zipBuf=await readFile(zipPath)
const zipMB=zipBuf.length/(1024*1024)
if(zipMB>=20)throw Error(`Zip exceeds 20 MB TapTap H5 cap: ${zipMB.toFixed(2)} MB`)

console.log(`release/taptap-h5${suffix}/ built:`)
console.log(`  initial shell (html+js+css): ${(initialBytes/1024).toFixed(1)} KiB`)
console.log(`  total unpacked (${manifestFiles.length} files + manifest): ${(totalBytes/(1024*1024)).toFixed(2)} MiB`)
console.log(`  zip: release/cratebid-taptap-h5${suffix}.zip (${zipMB.toFixed(2)} MiB)`)
console.log(`  zip SHA-256: ${sha256(zipBuf)}`)
