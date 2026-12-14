'use strict';
function job(role='oskar'){
 return {project:'gradecrew-staging-2026',role,op:{oskar:'generateTen',remy:'draft',emmi:'revise'}[role],
    count:6,offset:0,recipe:false,goals:2,difficult:true,variant:false,hasMedia:false,whole:true,editable:4};
}
function source(role='oskar'){
 return {model:'old',temperature:0.2,metadata:{comment:'local'},max_output_tokens:3000,
 input:[{role:'system',content:'Fester Systemauftrag'},{role:'user',content:'Ein erfundener Auftrag.'}],
 text:{format:{type:'json_schema',name:{oskar:'gc_discover',emmi:'gradecrew_emmi_whole_test_v1',remy:'testify_test_v2'}[role],strict:true,
 schema:{type:'object',properties:{ideas:{type:'array',items:{type:'string'}}},additionalProperties:false,required:['ideas']}}}};
}
function answer(team=true,data={ideas:[]},model='gpt-6.3-astra'){
 const final={type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(data)}]};
 return {status:'completed',id:'resp_test',model,service_tier:'default',output_text:'interne Daten',
 usage:{input_tokens:300,output_tokens:300,total_tokens:600},
 output:team?[{type:'multi_agent_call',call_id:'1',action:'spawn_agent',agent:{agent_name:'/root'}},
 {type:'multi_agent_call_output',agent:{agent_name:'/root'},action:'spawn_agent',call_id:'1',output:[{type:'output_text',text:'{"task_name":"/root/fach"}'}]},
 {type:'message',role:'assistant',agent:{agent_name:'/root/fach'},phase:'final_answer',content:[{type:'output_text',text:'interne Prüfung'}]},
 {type:'message',agent:{agent_name:'/root'},phase:'commentary',content:[{type:'output_text',text:'interne Zusammenfassung'}]},
 {...final,agent:{agent_name:'/root'},phase:'final_answer'}]:[final]};
}
module.exports={job,source,answer};
