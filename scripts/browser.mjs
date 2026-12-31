import {chromium,webkit} from 'playwright'
import {existsSync} from 'node:fs'

// Browser selection is shared by release tests, graphics probes and capture.
// Explicit executables take precedence over the machine's usual browser.
export async function launchBrowser(apple=false){
  if(apple){
    const engine=process.env.WEBKIT_DRIVER?(await import(process.env.WEBKIT_DRIVER)).webkit:webkit
    return engine.launch({executablePath:process.env.WEBKIT_PATH})
  }
  const binary=process.env.CHROMIUM_PATH
  const chrome=existsSync('/Applications/Google Chrome.app')&&process.env.PLAYWRIGHT_CHROMIUM!=='1'
  const options=binary?{executablePath:binary}:chrome?{channel:'chrome'}:{}
  return chromium.launch({...options,args:['--enable-unsafe-swiftshader']})
}
