import test from 'node:test';import assert from 'node:assert/strict';
import {reviewTask,reviewTypes} from './wilma-task-contract.mjs';
const fixtures=[
 ['single',{options:[{text:'A',correct:true},{text:'B',correct:false}]},'0','1',''],
 ['dropdown',{options:[{text:'A',correct:true},{text:'B',correct:false}]},0,1,''],
 ['multi',{options:[{text:'A',correct:true},{text:'B',correct:true},{text:'C',correct:false}]},['0','1'],['2'],[]],
 ['truefalse',{correctBoolean:false},false,true,''],
 ['number',{numericAnswer:0,tolerance:0},'0','1',''],
 ['text',{acceptedAnswers:['richtig']},'richtig','andere Aussage',''],
 ['gapfill',{},['A','B'],['X','Y'],['','']],
 ['matching',{pairs:[{left:'L1',right:'R1'},{left:'L2',right:'R2'}]},{0:'0',1:'1'},{0:'1',1:'0'},{}],
 ['ordering',{items:['A','B'],acceptedOrders:[]},[0,1],[1,0],[]],
 ['grouping',{groups:[{name:'G1',items:['A']},{name:'G2',items:['B']}]},{g0_i0:'0',g1_i0:'1'},{g0_i0:'1',g1_i0:'0'},{}],
 ['markwords',{passage:'Der Hund rennt.',targetWords:['Hund']},['1'],['0'],[]]
];
for(const[type,spec,good,bad,empty]of fixtures){const q={id:'q',type,text:type==='gapfill'?'[A] [B]':'Fiktive Aufgabe',points:2,...spec};
 test(type+': valid, different, empty and missing stay distinct',()=>{const a=reviewTask(q,good),b=reviewTask(q,bad),e=reviewTask(q,empty),m=reviewTask(q,undefined);assert.equal(a.state,'ready');assert.equal(b.state,'ready');assert.equal(e.state,'ready');assert.equal(m.state,'missing');assert.equal(m.proposal.points,null);if(!['text','gapfill'].includes(type)){assert.equal(a.proposal?.points,2);assert.equal(b.proposal?.points,0);}assert.equal(e.proposal?.points,0);});
}
test('all normal formats covered once',()=>assert.deepEqual(new Set(reviewTypes.filter(t=>!['visual','diagram','recipe','rhythm','pitch'].includes(t))),new Set(fixtures.map(x=>x[0]))));
test('matching zero is real index; empty never means first option',()=>{const q={type:'matching',points:2,text:'x',pairs:[{left:'A',right:'X'},{left:'B',right:'Y'}]};assert.deepEqual(reviewTask(q,['','']).answer,{0:'',1:''});assert.equal(reviewTask(q,{0:'',1:''}).proposal.points,0);assert.equal(reviewTask(q,{0:0,1:''}).proposal.points,1);assert.equal(reviewTask(q,{opaque:'unknown'}).state,'invalid');assert.equal(reviewTask(q,{0:'99'}).state,'invalid');assert.equal(reviewTask({...q,pairs:[]},{}).state,'context_missing');});
test('color words keep original word/color mapping and partial score',()=>{const q={type:'markwords',text:'Farbe',points:2,passage:'Der Hund rennt.',markGroups:[{name:'Nomen',color:'blue',words:['Hund']},{name:'Verb',color:'green',words:['rennt']}]};assert.equal(reviewTask(q,{1:'blue',2:'green'}).proposal.points,2);assert.equal(reviewTask(q,{1:'blue'}).proposal.points,1);assert.equal(reviewTask(q,{1:'purple'}).state,'invalid');});
test('partial mappings, numeric decimal comma/tolerance, repeated original items',()=>{assert.equal(reviewTask({type:'number',text:'x',points:2,numericAnswer:1.5,tolerance:.1},'1,5').proposal.points,2);const q={type:'ordering',text:'x',points:2,items:['A','A','B','C']};assert.equal(reviewTask(q,[0,1,3,2]).proposal.points,1);assert.equal(reviewTask(q,[0,0,2,3]).state,'invalid');assert.equal(reviewTask({...q,manualReview:true},[0,1,2,3]).proposal,null);});
test('free text is teacher-required including exact reference and empty',()=>{for(const a of ['richtig','anders',''])assert.equal(reviewTask({type:'text',text:'x',points:2,acceptedAnswers:['richtig']},a).teacherReviewRequired,true);});
