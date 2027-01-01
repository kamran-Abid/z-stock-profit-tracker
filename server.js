import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { calculate } from './src/model.js'

const folder = process.env.STOCK_DATA_DIR || join(process.env.LOCALAPPDATA || homedir(), 'ZStockProfit')
mkdirSync(folder, {recursive: true})
const db = new DatabaseSync(join(folder, 'calculations.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS calculations (id INTEGER PRIMARY KEY, saved TEXT NOT NULL, inputs TEXT NOT NULL)')
const port = Number(process.env.PORT || 4173)
const host = '127.0.0.1:' + port
const types = {html:'text/html', js:'text/javascript', css:'text/css', woff2:'font/woff2'}

createServer(async (req, res) => {
  function json(status, data) {
    res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  try {
    if (![host, 'localhost:' + port].includes(req.headers.host)) return json(403, 'Invalid host')
    const route = /^\/api\/calculations(?:\/([1-9]\d*))?$/.exec(req.url)
    if (route) {
      const key = route[1]
      if (!key && req.method === 'GET') {
        return json(200, db.prepare('SELECT * FROM calculations ORDER BY saved DESC, id DESC').all().map(row => ({...row, inputs: JSON.parse(row.inputs)})))
      }
      if (key ? !['PUT','DELETE'].includes(req.method) : req.method !== 'POST') return json(405, 'Unsupported method')
      if (req.headers['content-type'] !== 'application/json' ||
          (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) return json(403, 'Invalid request')
      const version = req.headers['if-match']
      if (key && !version) return json(428, 'Missing version')
      if (req.method === 'DELETE') {
        const result = db.prepare('DELETE FROM calculations WHERE id = ? AND saved = ?').run(key, version)
        return result.changes ? json(200, {deleted:true}) : json(412, 'Entry changed')
      }
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 4096) return json(413, 'Too large')
      }
      const inputs = JSON.parse(body)
      if (!calculate(inputs)) return json(400, 'Invalid calculation')
      const saved = new Date().toISOString()
      if (key) {
        const result = db.prepare('UPDATE calculations SET saved = ?, inputs = ? WHERE id = ? AND saved = ?')
          .run(saved, JSON.stringify(inputs), key, version)
        return result.changes ? json(200, {id:Number(key), saved, inputs}) : json(412, 'Entry changed')
      }
      const {lastInsertRowid: id} = db.prepare('INSERT INTO calculations (saved, inputs) VALUES (?, ?)').run(saved, JSON.stringify(inputs))
      return json(201, {id, saved, inputs})
    }
    if (req.method !== 'GET' || !/^\/(main\.(js|css)|[\w-]+\.woff2)?$/.test(req.url)) return json(404, 'Missing')
    const path = req.url === '/' ? 'index.html' : 'dist' + req.url
    const content = readFileSync(new URL(path, import.meta.url))
    res.writeHead(200, {'Content-Type': types[path.split('.').pop()], 'Cache-Control':'no-cache'})
    res.end(content)
  } catch (error) {
    console.error(error.message)
    json(error instanceof SyntaxError ? 400 : 500, 'Request failed')
  }
}).listen(port, '127.0.0.1', () => console.log('Z Stock Profit running at http://' + host))
