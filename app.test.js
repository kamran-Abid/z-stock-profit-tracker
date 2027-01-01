import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync, rmSync, readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {initial,calculate} from './src/model.js'

const trade={...initial,name:'Test',quantity:'200000',buy:'4.30',exit:'4.60'}
test('Pages serves current assets from the project subdirectory', async()=>{
  const html=readFileSync('index.html','utf8')
  const base=new URL('https://example.org/z-stock-profit-tracker/')
  const urls=Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>new URL(m[1],base))
  assert.ok(urls.some(url=>url.href.startsWith('data:image/svg+xml')))
  const {outputFiles}=await build({
    entryPoints:['src/main.jsx'],bundle:true,minify:true,outdir:'.',write:false,
    loader:{'.woff2':'dataurl'},define:{STATIC_SITE:'true'}
  })
  for(const file of outputFiles){
    const name=file.path.split(/[\\/]/).pop()
    assert.ok(urls.some(url=>url.href===base.href+name))
    const actual=readFileSync(file.path,'utf8').replaceAll('\r\n','\n')
    assert.ok(actual===file.text, 'Run npm run build:pages to update '+name)
  }
})
test('original commission and tax calculation',()=>{
  const result=calculate(trade)
  assert.equal(result.actualBuy,199000)
  assert.equal(result.profit.toFixed(2),(200000/4.3*4.6*.995*.94393708-200000).toFixed(2))
  assert.equal(calculate({...trade,tax:'100'}),undefined)
})
const change={...trade,target:'increase',exit:'-10',quantity:'10',basis:'shares',buy:'100'}
test('linked inputs and losses',()=>{
  const result=calculate(change)
  assert.equal(result.amount,1000)
  assert.equal(result.sell,90)
  assert.ok(result.profit<0)
})
test('SQLite saves both input modes across restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'z-stock-test-'))
  const port=String(20000+process.pid%20000)
  const url='http://127.0.0.1:'+port+'/api/calculations'
  async function run(check){
    const child=spawn(process.execPath,['--experimental-sqlite','server.js'],{
      env:{...process.env,PORT:port,STOCK_DATA_DIR:dir},windowsHide:true
    })
    const exited=once(child,'exit')
    try{
      await Promise.race([once(child.stdout,'data'),exited.then(()=>{throw Error('Server stopped')})])
      await check()
    } finally {
      child.kill()
      await exited
    }
  }
  try{
    await run(async()=>{
      for(const inputs of [initial,trade,change]){
        const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(inputs)})
        assert.equal(response.status,inputs===initial?400:201)
        await response.json()
      }
    })
    await run(async()=>{
      const saved=await (await fetch(url)).json()
      assert.deepEqual(saved.map(row=>row.inputs),[change,trade])
      const [keep,edit]=saved
      const request=(method,row,inputs)=>fetch(url+'/'+row.id,{
        method,headers:{'Content-Type':'application/json','If-Match':row.saved},body:JSON.stringify(inputs)
      })
      const updated={...trade,exit:'5.20'}
      assert.equal((await request('PUT',edit,initial)).status,400)
      const response=await request('PUT',edit,updated)
      assert.equal(response.status,200)
      const revised=await response.json()
      assert.equal(revised.id,edit.id)
      assert.deepEqual(revised.inputs,updated)
      assert.equal((await request('DELETE',edit)).status,412)
      assert.equal((await request('PUT',edit,trade)).status,412)
      assert.deepEqual(await (await fetch(url)).json(),[revised,keep])
      assert.equal((await request('DELETE',keep)).status,200)
    })
    await run(async()=>{
      const saved=await (await fetch(url)).json()
      assert.deepEqual(saved.map(row=>row.inputs),[{...trade,exit:'5.20'}])
    })
  } finally {rmSync(dir,{recursive:true,force:true})}
})
