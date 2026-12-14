'use strict';
const beta='responses_multi_agent=v1';
async function send(spec,client,signal){
  signal.throwIfAborted();
  const headers=spec.mode==='team'?{'OpenAI-Beta':beta}:{};
  // Plain JSON transport on the existing server SDK. No replay, no additional function outputs.
  return client.responses.create(spec.body,{headers,maxRetries:0,signal});
}
function decode(spec,result){
  const team=spec.mode==='team',items=result?.output;
  if(result?.status!=='completed'||result.model!==spec.body.model||!Array.isArray(items)||
    items.some(x=>!['message','reasoning','multi_agent_call','multi_agent_call_output','agent_message','compaction'].includes(x?.type)))throw Error('CREW_RESPONSE');
  if(!team&&items.some(x=>x.type.startsWith('multi_agent')||x.type==='agent_message'||x.agent?.agent_name))throw Error('CREW_MODE');
  const finals=items.filter(x=>x.type==='message'&&x.role==='assistant'&&
    (team?x.agent?.agent_name==='/root'&&x.phase==='final_answer':!x.phase||x.phase==='final_answer'));
  const bits=finals[0]?.content;
  if(finals.length!==1||!Array.isArray(bits)||bits.length!==1||bits[0]?.type!=='output_text'||
    typeof bits[0].text!=='string'||bits[0].text.length>200000)throw Error('CREW_FINAL');
  let data;
  try{data=JSON.parse(bits[0].text)}catch{throw Error('CREW_FORMAT')}
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('CREW_FORMAT');
  // Link the provider's spawn receipt to the exact child. Unrelated messages are not evidence.
  const calls=new Set(),created=new Set(),finished=new Set();
  for(const item of items){
    if(item.type==='message'&&item.role==='assistant'&&item.phase==='final_answer'&&created.has(item.agent?.agent_name)){
      finished.add(item.agent.agent_name);
    }
    if(item.agent?.agent_name!=='/root'||item.action!=='spawn_agent'||typeof item.call_id!=='string'||!item.call_id)continue;
    if(item.type==='multi_agent_call')calls.add(item.call_id);
    if(item.type!=='multi_agent_call_output'||!calls.has(item.call_id)||!Array.isArray(item.output))continue;
    for(const bit of item.output){
      if(bit?.type!=='output_text'||typeof bit.text!=='string')continue;
      try{
        const name=JSON.parse(bit.text)?.task_name;
        if(typeof name==='string'&&/^\/root\/[^/]+$/.test(name))created.add(name);
      }catch{ /* no verifiable attribution */ }
    }
  }
  return {data,spawns:calls.size,finished:finished.size,delegated:finished.size>0};
}
module.exports={send,decode,beta};
