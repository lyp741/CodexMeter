import {DatabaseSync} from 'node:sqlite'
import {openSync,readSync,closeSync,statSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'

export function update(s,{timestamp,type,payload:p}){
  if(type!=='event_msg')return
  const time=Date.parse(timestamp)
  if(p.type==='task_started'){
    s.start=time
    s.out=0
    s.running=true
    s.ms=0
  }
  if(p.type==='token_count' && p.info?.last_token_usage){
    const u=p.info.last_token_usage
    s.input=u.input_tokens
    s.cache=u.cached_input_tokens
    s.context=u.total_tokens??u.input_tokens+u.output_tokens
    s.limit=p.info.model_context_window
    if(s.running){
      const total=p.info.total_token_usage?.output_tokens
      if(total==null || total!==s.previous)s.out+=u.output_tokens
      s.previous=total
      s.ms=time-s.start
    }
  }
  if((p.type==='task_complete'||p.type==='turn_aborted')&&s.running){
    s.ms=p.duration_ms??time-s.start
    s.running=false
  }
}

let db
const sessions=new Map()
export function usage(id){
  if(!/^[a-f0-9-]{36}$/i.test(id))return
  let s=sessions.get(id)
  if(!s){
    const root=join(homedir(),'.codex')
    db??=new DatabaseSync(join(root,'state_5.sqlite'),{readOnly:true})
    const path=db.prepare('SELECT rollout_path FROM threads WHERE id=?').get(id)?.rollout_path
    if(!path?.startsWith(join(root,'sessions')+'/'))return
    s={path,pos:0,data:{}}
    if(sessions.size>=12)sessions.delete(sessions.keys().next().value)
    sessions.set(id,s)
  }
  const size=statSync(s.path).size
  if(size<s.pos){s.pos=0;s.data={}}
  if(size>s.pos){
    const file=openSync(s.path,'r')
    try{
      const buf=Buffer.allocUnsafe(256*1024)
      let tail=Buffer.alloc(0)
      for(let pos=s.pos;pos<size;){
        const n=readSync(file,buf,0,Math.min(size-pos,buf.length),pos)
        if(!n)break
        pos+=n
        const block=Buffer.concat([tail,buf.subarray(0,n)])
        let start=0,end
        while((end=block.indexOf(10,start))>=0){
          const line=block.subarray(start,end)
          if(line.subarray(0,160).includes('"event_msg"')){
            try{update(s.data,JSON.parse(line))}catch{}
          }
          start=end+1
        }
        tail=block.subarray(start)
        s.pos=pos-tail.length
      }
    }finally{closeSync(file)}
  }
  return s.data
}
