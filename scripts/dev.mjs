import { createServer } from 'node:http'
import { bundle } from './build.mjs'

const port = Number(process.env.PORT || 4317)
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost/')
  if (!['/', '/index.html'].includes(pathname)) {
    res.writeHead(404).end()
    return
  }
  try {
    const page = await bundle(true)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(page)
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(error.message)
  }
})
server.listen(port, '127.0.0.1', () => console.log('CrateBid  •  http://127.0.0.1:' + port))
