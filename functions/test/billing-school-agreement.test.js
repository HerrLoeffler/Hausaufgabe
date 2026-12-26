'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createOfferOperations}=require('../lib/billing/offers');
test('late prior-year payment events cannot replace the newer agreed school discount',async()=>{
 const records=new Map([['billingV2Schools/school',{id:'school',discountAgreement:{id:'agreement_new',sourceOrderId:'new_order',offer:{percentOff:30},applicationStartMs:200,endsAtMs:null}}],['billingV2Orders/new_order',{id:'new_order',kind:'school',schoolId:'school',startsAtMs:200}]]);
 const tx={get:async p=>globalThis.structuredClone(records.get(p)||null),patch:(p,v)=>records.set(p,{...records.get(p),...v})},fail=(code,message)=>{throw Object.assign(Error(message),{code});},offers=createOfferOperations({fail,key:(...v)=>v.join('_'),identifier:v=>v});
 const old={id:'old_order',kind:'school',schoolId:'school',periodId:'p1',startsAtMs:100,offerAgreementStartMs:100,offer:{id:'offer_old',discountType:'percent',percentOff:10,duration:'forever'}};
 const settle=await offers.prepareSettlement(tx,old,true);settle();assert.equal(records.get('billingV2Schools/school').discountAgreement.sourceOrderId,'new_order');
 const newer={...old,id:'third_order',periodId:'p3',startsAtMs:300,offerAgreementStartMs:300,offer:{...old.offer,percentOff:40}};(await offers.prepareSettlement(tx,newer,true))();assert.equal(records.get('billingV2Schools/school').discountAgreement.sourceOrderId,'third_order');
 (await offers.prepareSettlement(tx,old,true))();assert.equal(records.get('billingV2Schools/school').discountAgreement.sourceOrderId,'third_order');
});
