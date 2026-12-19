import {setTimeout as sleep} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {usage} from './usage.mjs'
import {draw} from './bar.mjs'
const pid=Number(process.argv[2])
if(!Number.isSafeInteger(pid)||pid<=1)throw Error('Missing application PID')
const portFile=homedir()+'/Library/Application Support/Codex/DevToolsActivePort'
const pages=new Set()
function connect(page){
  const socket=new WebSocket(page.webSocketDebuggerUrl)
  pages.add(page.id)
  let id,seq=0,timer
  function update(){
    if(socket.readyState!==1)return
    let data
    try{if(id)data=usage(id)}catch{}
    const expression='location.protocol==="app:" && location.hostname==="-" ? ('+draw.toString()+')('+JSON.stringify(id)+','+JSON.stringify(data)+') : null'
    socket.send(JSON.stringify({id:++seq,method:'Runtime.evaluate',params:{expression,returnByValue:true}}))
    timer=setTimeout(()=>socket.close(),5000)
  }
  socket.onopen=update
  socket.onerror=()=>socket.close()
  socket.onclose=()=>{clearTimeout(timer);pages.delete(page.id)}
  socket.onmessage=e=>{
    const msg=JSON.parse(e.data)
    if(msg.id!==seq)return
    clearTimeout(timer)
    const next=msg.result?.result?.value
    const change=next!==id
    id=next
    timer=setTimeout(update,change?20:500)
  }
}
for(;;){
  try{process.kill(pid,0)}catch{process.exit(0)}
  try{
    const [port,path]=readFileSync(portFile,'utf8').trim().split('\n')
    if(!/^\d+$/.test(port)||!path.startsWith('/devtools/browser/'))throw Error()
    const addr='127.0.0.1:'+port
    const get=async route=>(await fetch('http://'+addr+'/json/'+route,{redirect:'error',signal:AbortSignal.timeout(1500)})).json()
    if((await get('version')).webSocketDebuggerUrl!=='ws://'+addr+path)throw Error()
    for(const page of await get('list')){
      if(page.type==='page'&&page.url.startsWith('app://-/')&&!pages.has(page.id)&&
        page.webSocketDebuggerUrl==='ws://'+addr+'/devtools/page/'+page.id)connect(page)
    }
  }catch{}
  await sleep(2000)
}
