"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeInvoice, mergePaidPeriods } = require("../lib/billing/domain/stripe-contracts");
const expected = { kind: "personal", customerId: "cus_test", priceId: "price_month", subscriptionId: "sub_test", orderId: "order_test", unitAmount: 1500, quantity: 1 };
function invoice() {
  return { id: "in_test", object: "invoice", livemode: false, customer: "cus_test", currency: "eur", status: "paid", total: 1500, amount_due: 1500, amount_paid: 1500, amount_remaining: 0,
    parent: { type: "subscription_details", subscription_details: { subscription: "sub_test", metadata: { gc_order_id: "order_test" } } },
    lines: { has_more: false, data: [{ id: "il_test", object: "line_item", livemode: false, invoice: "in_test", currency: "eur", quantity: 1, quantity_decimal: "1", pricing: { type: "price_details", price_details: { price: "price_month" } },
      parent: { type: "subscription_item_details", subscription_item_details: { subscription: "sub_test", proration: false } }, period: { start: 1795000000, end: 1797592000 } }] } };
}
test('configured inclusive VAT is recorded from the authoritative invoice and inconsistent or missing tax fails closed',()=>{
 const value=invoice(),tax={amount:239,tax_behavior:'inclusive',type:'tax_rate_details',tax_rate_details:{tax_rate:'txr_DE19'},taxability_reason:'standard_rated'};Object.assign(value,{total_excluding_tax:1261,total_taxes:[tax]});
 const result=normalizeInvoice(value,{...expected,taxRateId:'txr_DE19'});assert.equal(result.netMinor,1261);assert.equal(result.taxMinor,239);assert.deepEqual(result.taxRateIds,['txr_DE19']);
 for(const change of [{total_excluding_tax:1500},{total_taxes:[]},{total_taxes:[{...tax,tax_behavior:'exclusive'}]},{total_taxes:[{...tax,tax_rate_details:{tax_rate:'txr_foreign'}}]}])assert.throws(()=>normalizeInvoice({...value,...change},{...expected,taxRateId:'txr_DE19'}));
 assert.throws(()=>normalizeInvoice(invoice(),{...expected,taxRateId:'txr_DE19'}));
});
test('invoice issue and payment timestamps are recorded only when the provider actually supplies them',()=>{
 const value=invoice();value.status_transitions={finalized_at:1795000000,paid_at:null};let result=normalizeInvoice(value,expected);assert.equal(result.issuedAtMs,1795000000000);assert.equal(result.paidAtMs,undefined);value.status_transitions.paid_at=1795000100;result=normalizeInvoice(value,expected);assert.equal(result.paidAtMs,1795000100000);
});
test('a finalized invoice must match the immutable recipient snapshot before its link can be returned',()=>{
 const value=invoice(),profile={recipientName:'Beispielschule',email:'rechnung@example.invalid',address:{line1:'Testweg 1',line2:'',postalCode:'80331',city:'München',country:'DE'}};
 Object.assign(value,{customer_name:profile.recipientName,customer_email:profile.email,customer_address:{line1:'Testweg 1',line2:null,postal_code:'80331',city:'München',country:'DE'}});const bound={...expected,billingProfile:{version:1,profile}};assert.equal(normalizeInvoice(value,bound).paid,true);
 for(const change of [{customer_name:'Foreign'},{customer_email:'foreign@example.invalid'},{customer_address:{...value.customer_address,city:'Berlin'}}])assert.throws(()=>normalizeInvoice({...value,...change},bound));
});
test('inclusive VAT accepts legitimate zero-cent rounding but zero invoices never accept a foreign tax rate',()=>{
 function discounted(total){const value=invoice(),start=value.lines.data[0].period.start*1000,amountOffMinor=1500-total,offer={id:'fixed_small',couponId:'coupon_fixed',discountType:'fixed',amountOffMinor,fixedBasis:'invoice',duration:'once',durationMonths:null,applicationStartMs:start};Object.assign(value,{total,amount_due:total,amount_paid:total,total_excluding_tax:total,total_taxes:[{amount:0,tax_behavior:'inclusive',type:'tax_rate_details',tax_rate_details:{tax_rate:'txr_DE19'}}]});value.discounts=[{id:'di_fixed',object:'discount',start:start/1000,end:null,source:{type:'coupon',coupon:{id:'coupon_fixed',object:'coupon',livemode:false,percent_off:null,amount_off:amountOffMinor,currency:'eur',duration:'once',metadata:{gc_offer_id:offer.id,gc_quantity:'1'}}}}];value.total_discount_amounts=[{amount:amountOffMinor,discount:'di_fixed'}];return{value,order:{...expected,offer,taxRateId:'txr_DE19'}};}
 for(const total of [1,2,3]){const{value,order}=discounted(total);assert.equal(normalizeInvoice(value,order).taxMinor,0);}
 const{value,order}=discounted(0);value.total_taxes=[];assert.equal(normalizeInvoice(value,order).paid,true);value.total_taxes=[{amount:0,tax_behavior:'inclusive',type:'tax_rate_details',tax_rate_details:{tax_rate:'txr_foreign'}}];assert.throws(()=>normalizeInvoice(value,order));
});
test("a bound paid subscription invoice returns a half-open service period in milliseconds", () => {
  const result = normalizeInvoice(invoice(), expected);
  assert.deepEqual(result, { invoiceId: "in_test", customerId: "cus_test", subscriptionId: "sub_test", orderId: "order_test", currency: "eur", total: 1500, paidAmount: 1500, remaining: 0, status: "paid", paid: true, period: { startsAtMs: 1795000000000, endsAtMs: 1797592000000 } });
});
for (const [name, change] of Object.entries({
  "live invoice": i => { i.livemode = true; },
  "foreign buyer": i => { i.customer = "cus_foreign"; },
  "foreign price": i => { i.lines.data[0].pricing.price_details.price = "price_foreign"; },
  "foreign subscription": i => { i.lines.data[0].parent.subscription_item_details.subscription = "sub_foreign"; },
  "foreign order": i => { i.parent.subscription_details.metadata.gc_order_id = "other"; },
  "different currency": i => { i.currency = "usd"; },
  "changed gross price": i => { i.total = 1499; },
  "fractional seats": i => { i.lines.data[0].quantity_decimal = "1.5"; },
  "proration": i => { i.lines.data[0].parent.subscription_item_details.proration = true; },
  "truncated lines": i => { i.lines.has_more = true; },
  "extra line": i => { i.lines.data.push(JSON.parse(JSON.stringify(i.lines.data[0]))); },
  "empty period": i => { i.lines.data[0].period.end = i.lines.data[0].period.start; },
  "invalid amount": i => { i.amount_remaining = -1; },
  "contradictory paid status": i => { i.amount_paid = 0; i.amount_remaining = 1500; },
  "line from another invoice": i => { i.lines.data[0].invoice = "in_other"; }
})) test("rejects " + name, () => { const value = invoice(); change(value); assert.throws(() => normalizeInvoice(value, expected)); });
test("credits or manual off-Stripe settlement do not count as the pilot's full payment", () => {
  for (const amount of [0, 1000]) { const value = invoice(); Object.assign(value, { amount_due: amount, amount_paid: amount }); assert.throws(() => normalizeInvoice(value, expected)); }
  const manual = invoice(); manual.amount_paid_off_stripe = 1500; assert.throws(() => normalizeInvoice(manual, expected));
});
test("school bank transfers of 10 and 20 euros do not pay a 50 euro invoice", () => {
  const value = invoice();
  Object.assign(value, { parent: null, metadata: { gc_order_id: "order_school" }, total: 5000, amount_due: 5000, status: "open" });
  value.lines.data[0].parent = { type: "invoice_item_details", invoice_item_details: { proration: false } };
  value.lines.data[0].pricing.price_details.price = "price_school";
  const school = { kind: "school", customerId: "cus_test", priceId: "price_school", orderId: "order_school", unitAmount: 5000, quantity: 1, startsAtMs: 1795000000000, endsAtMs: 1797592000000 };
  for (const [amount, remaining, status, paid] of [[1000, 4000, "open", false], [3000, 2000, "open", false], [5000, 0, "paid", true], [5000, 0, "open", false]]) {
    Object.assign(value, { amount_paid: amount, amount_remaining: remaining, status });
    const result = normalizeInvoice(value, school);
    assert.equal(result.paid, paid); assert.equal(result.remaining, remaining); assert.equal(result.period, null);
  }
  value.lines.data[0].period.end++;
  assert.throws(() => normalizeInvoice(value, school), "a paid school invoice must cover the agreed annual period");
});
test("paid intervals merge overlaps, adjacent renewals and duplicates without bridging unpaid gaps", () => {
  const periods = [{ startsAtMs: 30, endsAtMs: 40 }, { startsAtMs: 0, endsAtMs: 10 }, { startsAtMs: 10, endsAtMs: 20 }, { startsAtMs: 5, endsAtMs: 12 }, { startsAtMs: 30, endsAtMs: 40 }];
  const saved = JSON.parse(JSON.stringify(periods));
  assert.deepEqual(mergePaidPeriods(periods), [{ startsAtMs: 0, endsAtMs: 20 }, { startsAtMs: 30, endsAtMs: 40 }]);
  assert.deepEqual(periods, saved);
  for (const p of [[{ startsAtMs: 3, endsAtMs: 3 }], [{ startsAtMs: -1, endsAtMs: 2 }], [{ startsAtMs: 2, endsAtMs: null }]]) assert.throws(() => mergePaidPeriods(p));
});
test('discounted and zero-euro invoices require an exact authorized coupon contract',()=>{
 for(const percentOff of [20,100]){
  const value=invoice(),start=value.lines.data[0].period.start*1000;
  const offer={id:'offer_authorized',couponId:'coupon_authorized',discountType:'percent',percentOff,fixedBasis:'invoice',duration:'once',durationMonths:null,applicationStartMs:start};
  const amount=Math.round(1500*percentOff/100);Object.assign(value,{total:1500-amount,amount_due:1500-amount,amount_paid:1500-amount});
  value.discounts=[{id:'di_authorized',object:'discount',start:start/1000,end:null,source:{type:'coupon',coupon:{id:'coupon_authorized',object:'coupon',livemode:false,percent_off:percentOff,amount_off:null,duration:'once',metadata:{gc_offer_id:offer.id,gc_quantity:'1'}}}}];
  value.total_discount_amounts=[{amount,discount:'di_authorized'}];
  const result=normalizeInvoice(value,{...expected,offer});assert.equal(result.paid,true);assert.equal(result.total,1500-amount);
  assert.throws(()=>normalizeInvoice(value,expected));
 }
});
