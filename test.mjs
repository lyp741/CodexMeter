import assert from 'node:assert/strict'
import {update,usage} from './usage.mjs'
import {draw} from './bar.mjs'
const s={}
function event(type,sec,p={}){
  update(s,{type:'event_msg',timestamp:new Date(sec*1000).toISOString(),payload:{type,...p}})
}
event('task_started',0)
const info={model_context_window:10000,last_token_usage:{input_tokens:2000,output_tokens:100,cached_input_tokens:1000},total_token_usage:{output_tokens:100}}
event('token_count',2,{info})
event('token_count',3,{info})
assert.equal(s.out,100)
event('task_complete',4,{duration_ms:4000})
assert.equal(s.context,2100)
assert.equal(s.out*1000/s.ms,25)
const host={prepend(el){this.bar=el;el.parentElement=this;el.isConnected=true},getBoundingClientRect:()=>({width:660})}
globalThis.ResizeObserver=class{observe(){}}
globalThis.document={
  getElementById:()=>host.bar,
  querySelectorAll:sel=>sel.includes('thread-footer')?[host]:[],
  createElement:()=>({dataset:{},style:{},children:[],remove(){delete host.bar;this.isConnected=false},replaceChildren(){this.children=[]},append(el){this.children.push(el)}})
}
const id=process.env.CODEX_THREAD_ID||'11111111-1111-1111-1111-111111111111'
globalThis.location={href:'app://-/local/'+id}
assert.equal(draw(),id)
draw(id,s)
const display=()=>host.bar.children.map(e=>e.textContent).join(' ')
assert.match(display(),/25.0 TPS.*21.0%.*缓存 50%/)
if(process.env.CODEX_THREAD_ID){
  draw(id,usage(id))
  console.log(display())
}
location.href='app://-/index.html#/local/00000000-0000-0000-0000-000000000000'
assert.notEqual(draw(id,s),id)
assert.equal(host.bar,undefined)
console.log('OK')
location.href='app://-/index.html'
document.querySelectorAll=sel=>sel.includes('thread-footer')?[host]:sel.includes('response-update-thread')?[{getClientRects:()=>[{}],dataset:{responseUpdateThread:id}}]:[]
assert.equal(draw(),id)
draw(id,s)
assert.match(display(),/25.0 TPS/)
