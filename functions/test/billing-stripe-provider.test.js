"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createStripeProvider, STRIPE_API_VERSION, SANDBOX_ACCOUNT } = require("../lib/billing/stripe-provider");
const {schoolInvoiceFixture}=require('./school-invoice-fixture.cjs');
function fixture(account = "acct_1UYUaw1l0zkqOtXr") {
  const calls = [];
  class SDK {
    constructor(secret, options) { calls.push({ op: "init", secret, options }); }
    accounts = { retrieve: async () => { calls.push({ op: "account" }); return { id: account }; } };
    customers = { create: async (data, options) => { calls.push({ op: "customer", data, options }); return { id: "cus_test", livemode: false }; } };
    checkout = { sessions: { create: async (data, options) => { calls.push({ op: "checkout", data, options }); return { id: "cs_test", livemode: false, url: "https://checkout.stripe.com/c/pay/cs_test" }; } } };
    prices = { retrieve: async () => ({ id: "price_month", livemode: false, active: true, currency: "eur", unit_amount: 1500, tax_behavior: "inclusive", recurring: { interval: "month", interval_count: 1 } }) };
    invoices = { retrieve: async () => ({ id: "in_test", livemode: false }) };
  }
  return { calls, provider: createStripeProvider({ apiKey: "sk_test_fixture", Stripe: SDK }), SDK };
}
test("pins the reviewed API and configures a private bounded SDK instance", () => {
  const { calls } = fixture();
  assert.equal(STRIPE_API_VERSION, "2026-10-28.endive");
  assert.equal(SANDBOX_ACCOUNT, "acct_1UYUaw1l0zkqOtXr");
  assert.deepEqual(calls[0].options, { apiVersion: STRIPE_API_VERSION, maxNetworkRetries: 2, timeout: 20000 });
  for (const apiKey of ["sk_live_secret", "rk_live_secret", "", null]) assert.throws(() => createStripeProvider({ apiKey }));
});
test('recipient updates verify the existing sandbox buyer and use a stable immutable order profile',async()=>{
 const{SDK,calls}=fixture();let buyer='buyer',mode=false;
 class ProfileSDK extends SDK{customers={retrieve:async id=>({id,livemode:mode,metadata:{gc_buyer_key:buyer}}),update:async(id,data,options)=>{calls.push({op:'update',id,data,options});return{id,livemode:false};}};}
 const provider=createStripeProvider({apiKey:'sk_test_fixture',Stripe:ProfileSDK}),input={customerId:'cus_test',buyerKey:'buyer',orderId:'order',version:2,profile:{recipientName:'Beispielschule',email:'rechnung@example.invalid',address:{line1:'Testweg 1',line2:'',postalCode:'80331',city:'München',country:'DE'}}};
 await provider.updateCustomerProfile(input);await provider.updateCustomerProfile(input);const changes=calls.filter(c=>c.op==='update');assert.equal(changes[0].options.idempotencyKey,changes[1].options.idempotencyKey);assert.deepEqual(changes[0].data.preferred_locales,['de']);assert.equal(changes[0].data.address.postal_code,'80331');assert.equal(changes[0].data.name,'Beispielschule');buyer='foreign';await assert.rejects(provider.updateCustomerProfile(input));buyer='buyer';mode=true;await assert.rejects(provider.updateCustomerProfile(input));assert.equal(calls.filter(c=>c.op==='update').length,2);
});
test('the configured German inclusive tax rate is verified before checkout and preserves gross prices',async()=>{
 const{SDK,calls}=fixture();let inclusive=true;
 class TaxSDK extends SDK{taxRates={retrieve:async id=>({id,livemode:false,active:true,inclusive,percentage:19,country:'DE',tax_type:'vat'})};}
 const provider=createStripeProvider({apiKey:'sk_test_fixture',Stripe:TaxSDK}),input={orderId:'order_tax',customerId:'cus_test',priceId:'price_month',unitAmount:1500,interval:'month',taxRateId:'txr_DE19',returnUrl:'https://gradecrew-staging-2026.web.app/'};
 await provider.createCheckout(input);const checkout=calls.find(c=>c.op==='checkout');assert.equal(checkout.data.locale,"de");assert.deepEqual(checkout.data.subscription_data.default_tax_rates,['txr_DE19']);assert.deepEqual(checkout.data.line_items,[{price:'price_month',quantity:1}]);inclusive=false;await assert.rejects(provider.createCheckout({...input,orderId:'other'}));assert.equal(calls.filter(c=>c.op==='checkout').length,1);
});
test('a configured school invoice recovers its own existing draft before attempting another create',async()=>{
 const{SDK,calls}=fixture();let lineAdded=false,finalized=false;
 const profile={recipientName:'Beispielschule',email:'rechnung@example.invalid',address:{line1:'Testweg 1',line2:'',postalCode:'80331',city:'München',country:'DE'}},input={orderId:'school_recovery',customerId:'cus_test',buyerKey:'buyer',priceId:'price_school',unitAmount:5000,quantity:1,startsAtMs:1795000000000,endsAtMs:1826536000000,createdAtMs:1795000000000,taxRateId:'txr_DE19',billingProfile:{version:1,profile}};
 const value=()=>schoolInvoiceFixture(input,{id:'in_recovered',status:finalized?'open':'draft',empty:!lineAdded});
 class RecoverySDK extends SDK{
  prices={retrieve:async()=>({id:'price_school',active:true,livemode:false,currency:'eur',unit_amount:5000,tax_behavior:'inclusive',recurring:null})};
  taxRates={retrieve:async id=>({id,livemode:false,active:true,inclusive:true,percentage:19,country:'DE',tax_type:'vat'})};
  customers={retrieve:async()=>({id:'cus_test',livemode:false,metadata:{gc_buyer_key:'buyer'},name:profile.recipientName,email:profile.email,tax_exempt:'none',address:{...profile.address,postal_code:profile.address.postalCode}})};
  invoices={list:async()=>({has_more:false,data:[value()]}),retrieve:async()=>value(),create:async()=>{calls.push({op:'unexpected-create'});throw Error('must not create');},finalizeInvoice:async()=>{finalized=true;return value();}};
  invoiceItems={create:async data=>{lineAdded=true;calls.push({op:'line',data});return{id:'ii_test',livemode:false};}};
 }
 const provider=createStripeProvider({apiKey:'sk_test_fixture',Stripe:RecoverySDK}),bound=[];
 const result=await provider.createSchoolInvoice({...input,onDraft:async id=>bound.push(id)});
 assert.equal(result.id,'in_recovered');assert.deepEqual(bound,['in_recovered']);assert.equal(calls.some(c=>c.op==='unexpected-create'),false);assert.equal(calls.find(c=>c.op==='line').data.invoice,'in_recovered');
});
test('recovered invoices reject extra draft lines before finalizing and reject a foreign finalized price',async()=>{
 const input={orderId:'existing_order',invoiceId:'in_existing',customerId:'cus_test',priceId:'price_school',unitAmount:5000,quantity:1,startsAtMs:1795000000000,endsAtMs:1826536000000};
 for(const mode of ['extra-draft','wrong-finalized']){const{SDK}=fixture();let finalized=0,lineWrites=0;class PoisonSDK extends SDK{
  prices={retrieve:async()=>({id:'price_school',active:true,livemode:false,currency:'eur',unit_amount:5000,tax_behavior:'inclusive',recurring:null})};
  invoices={retrieve:async()=>{const value=schoolInvoiceFixture(input,{id:'in_existing',status:mode==='extra-draft'?'draft':'open'});if(mode==='extra-draft')value.lines.data.push({...value.lines.data[0]});else value.lines.data[0].pricing.price_details.price='price_foreign';return value;},finalizeInvoice:async()=>{finalized++;return schoolInvoiceFixture(input,{id:'in_existing'});}};
  invoiceItems={create:async()=>{lineWrites++;return{id:'ii_extra',livemode:false};}};
 }const provider=createStripeProvider({apiKey:'sk_test_fixture',Stripe:PoisonSDK});await assert.rejects(provider.createSchoolInvoice(input));assert.equal(finalized,0);assert.equal(lineWrites,0);}
});
test("refuses provider writes when the existing key belongs to a different sandbox", async () => {
  const { provider, calls } = fixture("acct_foreign");
  await assert.rejects(provider.createCustomer({ orderId: "order_test", personId: "teacher" }));
  assert.equal(calls.some(c => c.op === "customer"), false);
});
test("repeated customer requests use a stable idempotency key and opaque metadata", async () => {
  const { provider, calls } = fixture();
  await provider.createCustomer({ buyerKey: "personal_teacher", orderId: "order_test" });
  await provider.createCustomer({ buyerKey: "personal_teacher", orderId: "order_second" });
  const customers = calls.filter(c => c.op === "customer");
  assert.equal(customers[0].options.idempotencyKey, customers[1].options.idempotencyKey);
  assert.deepEqual(customers[0].data, customers[1].data);
  assert.equal(customers[0].data.email, undefined);
});
test("a personal sandbox customer is attached to the verified ready test clock before Checkout", async () => {
  const { SDK, calls } = fixture(); let mode = "ready";
  class ClockSDK extends SDK { testHelpers = { testClocks: { retrieve: async id => ({ id, livemode: false, status: mode }) } }; }
  const provider = createStripeProvider({ apiKey: "sk_test_fixture", Stripe: ClockSDK });
  await provider.createCustomer({ buyerKey: "personal_teacher", testClockId: "clock_test" });
  assert.equal(calls.find(c => c.op === "customer").data.test_clock, "clock_test");
  mode = "advancing"; await assert.rejects(provider.createCustomer({ buyerKey: "other_teacher", testClockId: "clock_test" }));
  assert.equal(calls.filter(c => c.op === "customer").length, 1);
});
test("Checkout uses the bound customer, a verified price and server order metadata without a second trial", async () => {
  const { provider, calls } = fixture();
  const input = { orderId: "order_test", customerId: "cus_test", priceId: "price_month", unitAmount: 1500, interval: "month", returnUrl: "https://gradecrew-staging-2026--billing-product-abc.web.app/" };
  await provider.createCheckout(input);
  const data = calls.find(c => c.op === "checkout").data;
  assert.equal(data.mode, "subscription"); assert.equal(data.customer, "cus_test");
  assert.equal(data.success_url, "https://gradecrew-staging-2026--billing-product-abc.web.app/workspace.html?billing=return");
  assert.equal(data.cancel_url, "https://gradecrew-staging-2026--billing-product-abc.web.app/workspace.html?billing=cancel");
  assert.deepEqual(data.line_items, [{ price: "price_month", quantity: 1 }]);
  assert.deepEqual(data.subscription_data.metadata, { gc_order_id: "order_test" });
  assert.equal(data.subscription_data.trial_period_days, undefined);
  assert.equal(data.payment_method_types, undefined); assert.equal(data.allow_promotion_codes, undefined);
  assert.equal(data.automatic_tax.enabled, false);
  await assert.rejects(provider.createCheckout({ ...input, unitAmount: 1 }));
  await assert.rejects(provider.createCheckout({ ...input, returnUrl: "https://evil.example/" }));
  assert.equal(calls.filter(c => c.op === "checkout").length, 1);
});
test("Stripe errors cannot expose secret values or raw provider messages", async () => {
  const { SDK } = fixture();
  class Broken extends SDK { accounts = { retrieve: async () => { throw new Error("sk_test_private raw billing details"); } }; }
  const provider = createStripeProvider({ apiKey: "rk_test_fixture", Stripe: Broken });
  await assert.rejects(provider.createCustomer({ buyerKey: "personal_teacher" }), error => error.message === "Zahlungsanbieter vorübergehend nicht verfügbar.");
});
test("school invoice creation isolates its line items, supports EU bank transfer and sends no email", async () => {
  const { SDK, calls } = fixture(); let lineAdded=false, finalized=false;
  class SchoolSDK extends SDK {
    prices = { retrieve: async () => ({ id: "price_school", active: true, livemode: false, currency: "eur", unit_amount: 5000, tax_behavior: "inclusive", recurring: null }) };
    invoices = {
      create: async (data, options) => { calls.push({ op: "invoice", data, options }); return { id: "in_school", livemode: false }; },
      retrieve: async()=>schoolInvoiceFixture(input,{status:finalized?"open":"draft",empty:!lineAdded}),
      finalizeInvoice: async (id, data, options) => { calls.push({ op: "finalize", id, data, options }); finalized=true;return schoolInvoiceFixture(input); }
    };
    invoiceItems = { create: async (data, options) => { lineAdded=true;calls.push({ op: "line", data, options }); return { id: "ii_test", livemode: false }; } };
  }
  const provider = createStripeProvider({ apiKey: "sk_test_fixture", Stripe: SchoolSDK });
  const input = { orderId: "school_order", customerId: "cus_school", priceId: "price_school", unitAmount: 5000, quantity: 2, startsAtMs: 1795000000000, endsAtMs: 1826536000000 };
  await provider.createSchoolInvoice(input);
  await provider.createSchoolInvoice(input);
  const created = calls.filter(c => c.op === "invoice");
  assert.deepEqual(created[0], created[1]);
  assert.equal(created[0].data.collection_method, "send_invoice");
  assert.equal(created[0].data.auto_advance, false);
  assert.equal(created[0].data.pending_invoice_items_behavior, "exclude");
  assert.deepEqual(created[0].data.payment_settings.payment_method_types, ["customer_balance"]);
  assert.deepEqual(created[0].data.payment_settings.payment_method_options.customer_balance, { funding_type: "bank_transfer", bank_transfer: { type: "eu_bank_transfer", eu_bank_transfer: { country: "DE" } } });
  assert.equal(calls.find(c => c.op === "line").data.invoice, "in_school");
  assert.equal(calls.find(c => c.op === "line").data.quantity, 2);
  assert.equal(calls.find(c => c.op === "finalize").data.auto_advance, false);
});
test("portal return address is constrained to the GradeCrew test preview", async () => {
  const { SDK } = fixture();
  let active = true;
  class PortalSDK extends SDK { billingPortal = { configurations: { retrieve: async id => ({ id, active, livemode: false, features: { invoice_history: { enabled: true }, subscription_cancel: { enabled: true, mode: "at_period_end" }, subscription_update: { enabled: false } } }) }, sessions: { create: async data => ({ url: "https://billing.stripe.com/test", ...data }) } }; }
  const provider = createStripeProvider({ apiKey: "sk_test_fixture", Stripe: PortalSDK });
  const input = { customerId: "cus_test", configurationId: "bpc_test", returnUrl: "https://gradecrew-staging-2026--billing-product-test.web.app/" };
  await assert.rejects(provider.createPortal({ ...input, returnUrl: "https://gradecrew.de" }));
  const session = await provider.createPortal(input);
  assert.match(session.url, /billing.stripe/); assert.equal(session.configuration, "bpc_test");
  assert.equal(session.return_url, "https://gradecrew-staging-2026--billing-product-test.web.app/workspace.html?account=invoices");
  active = false; await assert.rejects(provider.createPortal(input));
  await assert.rejects(provider.createPortal({ ...input, configurationId: undefined }));
});
test("the real pinned SDK transport canonicalizes exact invoice decimals before domain validation", async () => {
  const ActualStripe = require("stripe");
  const expected = { kind: "school", orderId: "school_order", customerId: "cus_school", priceId: "price_school", unitAmount: 5000, quantity: 1, startsAtMs: 1795000000000, endsAtMs: 1826536000000 };
  let quantity = "1";
  const wire = () => ({ id: "in_school", object: "invoice", livemode: false, customer: "cus_school", currency: "eur", total: 5000, amount_due: 5000, amount_paid: 5000, amount_remaining: 0, status: "paid", metadata: { gc_order_id: "school_order" }, parent: null,
    lines: { object: "list", has_more: false, data: [{ object: "line_item", invoice: "in_school", currency: "eur", livemode: false, quantity: 1, quantity_decimal: quantity, period: { start: 1795000000, end: 1826536000 }, pricing: { type: "price_details", price_details: { price: "price_school" } }, parent: { type: "invoice_item_details", invoice_item_details: { proration: false } } }] } });
  class TransportSDK extends ActualStripe {
    constructor(key, options) { super(key, { ...options, httpClient: ActualStripe.createFetchHttpClient(async url => new globalThis.Response(JSON.stringify(String(url).endsWith("/account") ? { id: SANDBOX_ACCOUNT } : wire()), { status: 200, headers: { "content-type": "application/json" } })) }); }
  }
  const provider = createStripeProvider({ apiKey: "sk_test_fixture", Stripe: TransportSDK });
  const { normalizeInvoice } = require("../lib/billing/domain/stripe-contracts");
  for (const exact of ["1", "1.00"]) {
    quantity = exact; const result = await provider.retrieveInvoice("in_school");
    assert.equal(typeof result.lines.data[0].quantity_decimal, "string");
    assert.equal(normalizeInvoice(result, expected).paid, true);
  }
  quantity = "1.00000000000000001";
  assert.throws(() => normalizeInvoice(wire(), expected));
  assert.throws(() => normalizeInvoice({ ...wire(), lines: { ...wire().lines, data: [{ ...wire().lines.data[0], quantity_decimal: "1.00000000000000001" }] } }, expected));
  const precise = await provider.retrieveInvoice("in_school");
  assert.equal(precise.lines.data[0].quantity_decimal, "1.00000000000000001");
  assert.throws(() => normalizeInvoice(precise, expected));
});

test("Checkout binds one authorized discount and the fixed reservation expiry without enabling arbitrary codes", async () => {
  const { provider, calls } = fixture();
  const input = { orderId: "order_offer", customerId: "cus_test", priceId: "price_month", unitAmount: 1500, interval: "month", returnUrl: "https://gradecrew-staging-2026--billing-product-abc.web.app/", checkoutExpiresAtMs: Date.now() + 35 * 60000 };
  await provider.createCheckout({ ...input, promotionCodeId: "promo_bound" });
  const data = calls.find(c => c.op === "checkout").data;
  assert.deepEqual(data.discounts, [{ promotion_code: "promo_bound" }]);
  assert.equal(data.expires_at, Math.floor(input.checkoutExpiresAtMs / 1000));
  assert.equal(data.allow_promotion_codes, undefined);
  await assert.rejects(provider.createCheckout({ ...input, couponId: "coupon_one", promotionCodeId: "promo_bound" }));
  // A lost-response retry can have less than Stripe's initial 30 minutes left.
  await provider.createCheckout({ ...input, checkoutExpiresAtMs: Date.now() + 60000 });
  await assert.rejects(provider.createCheckout({ ...input, checkoutExpiresAtMs: Date.now() - 1 }));
  await assert.rejects(provider.createCheckout({ ...input, checkoutExpiresAtMs: Date.now() + 25 * 3600000 }));
});
