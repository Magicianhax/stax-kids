import { createServer } from 'node:http'

import { handle } from './app.js'

const port = Number(process.env.PORT ?? 8787)

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }).end()
    return
  }
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const response = await handle(
    new Request(`http://localhost:${port}${req.url}`, {
      method: req.method,
      headers: { 'content-type': req.headers['content-type'] ?? 'application/json' },
      body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
    }),
  )
  // Lets the browser preview of the app call this local server.
  res.writeHead(response.status, {
    ...Object.fromEntries(response.headers),
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
  })
  res.end(await response.text())
}).listen(port, () => console.log(`Stax Kids server on http://localhost:${port}`))
