// This function is serialized into the client. It never receives conversation text.
export function draw(expected,stats){
  const key='codex-local-meter-v2'
  const old=document.getElementById(key)
  const threads=[...new Set([...document.querySelectorAll('[data-response-update-thread]')]
    .filter(el=>el.getClientRects().length)
    .map(el=>el.dataset.responseUpdateThread).filter(id=>/^[a-f0-9-]{36}$/i.test(id)))]
  const id=(threads.length===1?threads[0]:null)??location.href.match(/\/(?:local|c|threads)\/([0-9a-f-]{36})(?=[/?#]|$)/i)?.[1]
  if(old&&old.dataset.thread!==id)old.remove()
  if(!id||id!==expected)return id
  const visible=el=>el.getBoundingClientRect().width>150
  const footer=[...document.querySelectorAll('[data-pip-obstacle="thread-footer"],.thread-composer-column > div')].find(visible)
  const body=[...document.querySelectorAll('[data-composer-body]')].filter(visible).at(-1)
  const host=footer||body?.parentElement
  if(!host)return id
  const s=stats||{}
  const fmt=n=>n==null?'—':n>=1000?(n/1000).toFixed(1)+'k':String(n)
  const percent=s.limit?(100*s.context/s.limit).toFixed(1):null
  const speed=s.ms>0?(s.out*1000/s.ms).toFixed(1):'—'
  const cache=s.input&&s.cache!=null?Math.round(100*s.cache/s.input)+'%':'—'
  const bar=old?.isConnected?old:document.createElement('div')
  bar.id=key
  bar.dataset.thread=id
  if(bar.parentElement!==host)host.prepend(bar)
  const token=JSON.stringify(s)
  if(bar.dataset.value===token)return id
  bar.dataset.value=token
  bar.style.cssText='display:flex;flex:none;align-items:center;justify-content:center;gap:10px;width:100%;min-width:0;height:23px;grid-column:1/-1;white-space:nowrap;overflow:hidden;font:500 11px/1.2 -apple-system,system-ui;font-variant-numeric:tabular-nums;pointer-events:auto;user-select:none'
  bar.replaceChildren()
  function part(label,color,secondary=false){
    const el=document.createElement('span')
    el.textContent=label
    el.style.cssText='flex:none;opacity:.79'
    if(color)el.style.cssText+=';color:'+color+';opacity:1'
    if(secondary)el.dataset.secondary='1'
    bar.append(el)
    return el
  }
  part((s.running?'● ':'')+'≈ '+speed+' TPS','light-dark(#087665,#65d6be)')
  part('上下文 '+fmt(s.context)+' / '+fmt(s.limit))
  const track=part('')
  track.style.cssText='flex:none;width:46px;height:4px;border-radius:4px;background:color-mix(in srgb,currentColor 13%,transparent);overflow:hidden'
  const fill=document.createElement('div')
  fill.style.cssText='height:100%;width:'+Math.min(100,Number(percent)||0)+'%;background:'+(percent>=90?'#e06550':percent>=75?'#d99b32':'#29ad96')
  track.append(fill)
  part(percent?percent+'%':'—')
  part('↑ '+fmt(s.input),null,true)
  part('↓ '+fmt(s.out),null,true)
  part('缓存 '+cache,null,true)
  part(s.ms?(s.ms/1000).toFixed(1)+'s':'—',null,true)
  bar.title=[
    '平均 TPS = 本轮输出（含推理）÷ 耗时，含工具等待。按用量事件更新。',
    '最近请求上下文 = 输入 + 输出，估计剩余 '+(s.limit?Math.max(0,s.limit-s.context).toLocaleString():'—')+' tokens',
    '↑ 最近请求输入   ↓ 本轮累计输出   缓存 = 最近请求缓存输入占比',
    !stats?'尚未找到当前对话的本地用量日志':''
  ].join('\n').trim()
  if(!bar._resize){
    bar._resize=new ResizeObserver(()=>{
      for(const el of bar.querySelectorAll('[data-secondary]'))el.hidden=bar.clientWidth<500
      bar.style.gap=bar.clientWidth<340?'4px':'10px'
    })
    bar._resize.observe(bar)
  }
  return id
}
