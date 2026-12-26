"use strict";
const { createHash } = require("node:crypto");
const { URL } = require("node:url");
const { createStripeOffersProvider } = require("./stripe-offers-provider");
const { isBillingStageAddress } = require("./stage-origins");
const { cleanBillingProfile } = require("./domain/billing-profile");
const {normalizeInvoice,validateSchoolInvoiceDraft,verifyBillingRecipient}=require('./domain/stripe-contracts');
const STRIPE_API_VERSION = "2026-10-28.endive";
const SANDBOX_ACCOUNT = "acct_1UYUaw1l0zkqOtXr";
const INTEGRATION_IDENTIFIER = "gradecrew_billing_pilot_vnqmkzpt";

function id(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new TypeError("Ungültige Zahlungskennung.");
  return value;
}
const idem = (...parts) => "gc_" + createHash("sha256").update(JSON.stringify(parts)).digest("hex");
function returnAddress(value, privateTunnel) {
  let url;
  try { url = new URL(value); } catch { throw new TypeError("Ungültige Rücksprungadresse."); }
  if (!isBillingStageAddress(value)) throw new TypeError("Ungültige Rücksprungadresse.");
  if (privateTunnel === true) return new URL("http://127.0.0.1:18552/workspace.html");
  url.pathname = "/workspace.html"; url.search = ""; url.hash = "";
  return url;
}
function createStripeProvider({ apiKey, privateTunnel = false, Stripe = require("stripe") } = {}) {
  if (typeof apiKey !== "string" || !/^(sk|rk)_test_[A-Za-z0-9]+$/.test(apiKey)) throw new TypeError("Stripe-Testschlüssel erforderlich.");
  const client = new Stripe(apiKey, { apiVersion: STRIPE_API_VERSION, maxNetworkRetries: 2, timeout: 20000 });
  async function guarded(work) {
    try {
      const account = await client.accounts.retrieve();
      if (account.id !== SANDBOX_ACCOUNT) throw new Error("Account mismatch");
      return await work();
    } catch { throw new Error("Zahlungsanbieter vorübergehend nicht verfügbar."); }
  }
  function testObject(value, expectedId) {
    if (value?.livemode !== false || (expectedId && value.id !== expectedId)) throw new TypeError("Ungültiges Stripe-Testobjekt.");
    return value;
  }
  async function checkPrice({ priceId, unitAmount, interval, quantity = 1 }) {
    id(priceId);
    if (!Number.isSafeInteger(unitAmount) || unitAmount <= 0 || !Number.isSafeInteger(quantity) || quantity <= 0 || !["month", "year", null].includes(interval)) throw new TypeError("Ungültiger Tarif.");
    const price = testObject(await client.prices.retrieve(priceId), priceId);
    if (!price.active || price.currency !== "eur" || price.unit_amount !== unitAmount || price.tax_behavior !== "inclusive" ||
      (interval === null ? price.recurring != null : price.recurring?.interval !== interval || price.recurring?.interval_count !== 1)) throw new TypeError("Ungültiger Tarif.");
    return price;
  }
  async function createCustomer({ buyerKey, testClockId = null }) {
    id(buyerKey);
    if (testClockId !== null && (typeof testClockId !== "string" || !/^clock_[A-Za-z0-9]+$/.test(testClockId))) throw new TypeError("Ungültige Testuhr.");
    return guarded(async () => {
      if (testClockId) {
        const clock = testObject(await client.testHelpers.testClocks.retrieve(testClockId), testClockId);
        if (clock.status !== "ready") throw new TypeError("Testuhr noch nicht bereit.");
      }
      return testObject(await client.customers.create({ metadata: { gc_buyer_key: buyerKey }, ...(testClockId ? { test_clock: testClockId } : {}) }, { idempotencyKey: idem("customer", buyerKey) }));
    });
  }
  async function updateCustomerProfile({customerId,buyerKey,orderId,version,profile}){
    id(customerId);id(buyerKey);id(orderId);if(!Number.isSafeInteger(version)||version<1)throw new TypeError("Ungültige Rechnungsprofilversion.");
    const clean=cleanBillingProfile(profile);
    return guarded(async()=>{
      const customer=testObject(await client.customers.retrieve(customerId),customerId);
      if(customer.deleted||customer.metadata?.gc_buyer_key!==buyerKey)throw new TypeError("Fremder Rechnungsempfänger.");
      return testObject(await client.customers.update(customerId,{name:clean.recipientName,email:clean.email,preferred_locales:["de"],tax_exempt:"none",address:{line1:clean.address.line1,line2:clean.address.line2,postal_code:clean.address.postalCode,city:clean.address.city,country:"DE"}},
        {idempotencyKey:idem("customer-profile",orderId,version,clean)}),customerId);
    });
  }
  async function checkedTaxRates(input){
    if(input.taxRateId==null)return{};id(input.taxRateId);
    if(!/^txr_[A-Za-z0-9]+$/.test(input.taxRateId))throw new TypeError("Ungültige Steuerrate.");
    const rate=testObject(await client.taxRates.retrieve(input.taxRateId),input.taxRateId);
    if(rate.active!==true||rate.inclusive!==true||rate.percentage!==19||rate.country!=="DE"||rate.tax_type!=="vat")throw new TypeError("Deutsche inklusive Teststeuerrate erforderlich.");
    return{default_tax_rates:[input.taxRateId]};
  }
  function discounts(input) {
    if (input.couponId != null && input.promotionCodeId != null) throw new TypeError("Rabatte können nicht kombiniert werden.");
    if (input.couponId != null) return { discounts: [{ coupon: id(input.couponId) }] };
    if (input.promotionCodeId != null) return { discounts: [{ promotion_code: id(input.promotionCodeId) }] };
    return {};
  }
  async function createCheckout(input) {
    const { orderId, customerId, priceId } = input;
    id(orderId); id(customerId);
    const discount = discounts(input);
    const expiry = input.checkoutExpiresAtMs;
    if (expiry != null && (!Number.isSafeInteger(expiry) || expiry <= Date.now() || expiry > Date.now() + 24 * 3600000)) throw new TypeError("Ungültige Checkoutfrist.");
    const success = returnAddress(input.returnUrl, privateTunnel); success.searchParams.set("billing", "return");
    const cancel = returnAddress(input.returnUrl, privateTunnel); cancel.searchParams.set("billing", "cancel");
    return guarded(async () => {
      await checkPrice(input);
      const taxes=await checkedTaxRates(input);
      return testObject(await client.checkout.sessions.create({ mode: "subscription", locale: "de", customer: customerId,
        client_reference_id: orderId, metadata: { gc_order_id: orderId }, subscription_data: { metadata: { gc_order_id: orderId }, ...taxes },
        line_items: [{ price: priceId, quantity: 1 }], automatic_tax: { enabled: false },
        ...discount, ...(expiry == null ? {} : { expires_at: Math.floor(expiry / 1000) }),
        integration_identifier: INTEGRATION_IDENTIFIER, success_url: success.href, cancel_url: cancel.href
      }, { idempotencyKey: idem("checkout", orderId) }));
    });
  }
  const retrieveInvoice = invoiceId => { id(invoiceId); return guarded(async () => {
    const invoice = testObject(await client.invoices.retrieve(invoiceId, { expand: ["discounts.source.coupon", "discounts.promotion_code"] }), invoiceId);
    // Stripe23 materializes decimal-string fields as exact Decimal objects.
    // Keep that SDK type inside this adapter; no Number coercion or rounding.
    if (!invoice.lines?.data) return invoice;
    return { ...invoice, lines: { ...invoice.lines, data: invoice.lines.data.map(line => ({ ...line,
      quantity_decimal: line.quantity_decimal == null ? null : canonicalQuantity(line.quantity_decimal)
    })) } };
  }); };
  function canonicalQuantity(value) {
    if (typeof value === "string") return Stripe.Decimal.from(value).toString();
    if (typeof value !== "object" || Object.getPrototypeOf(value) !== Object.getPrototypeOf(Stripe.Decimal.from("0"))) throw new TypeError("Ungültige Rechnungsmenge.");
    return Stripe.Decimal.from(value.toString()).toString();
  }
  const retrieveSubscription = subscriptionId => { id(subscriptionId); return guarded(async () => testObject(await client.subscriptions.retrieve(subscriptionId), subscriptionId)); };
  const retrieveCheckout = checkoutId => { id(checkoutId); return guarded(async () => testObject(await client.checkout.sessions.retrieve(checkoutId), checkoutId)); };
  async function findCheckoutForOrder({ orderId, customerId, createdAtMs }) {
    id(orderId); id(customerId);
    if (!Number.isSafeInteger(createdAtMs) || createdAtMs <= 0) throw new TypeError("Ungültiger Bestellzeitpunkt.");
    return guarded(async () => {
      const matches = []; let startingAfter;
      for (let page = 0; page < 10; page++) {
        const result = await client.checkout.sessions.list({ customer: customerId, created: { gte: Math.floor(createdAtMs / 1000) - 1 }, limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) });
        for (const value of result.data) if (value.metadata?.gc_order_id === orderId || value.client_reference_id === orderId) {
          const session = testObject(value);
          if (session.metadata?.gc_order_id !== orderId || session.client_reference_id !== orderId || session.customer !== customerId || session.mode !== "subscription") throw new TypeError("Widersprüchlicher Checkout.");
          matches.push(session);
        }
        if (!result.has_more) { if (matches.length > 1) throw new TypeError("Mehrere Checkouts."); return matches[0] || null; }
        startingAfter = result.data.at(-1)?.id; if (!startingAfter) throw new TypeError("Unvollständige Checkoutliste.");
      }
      throw new TypeError("Checkoutabgleich noch unvollständig.");
    });
  }
  async function createPortal({ customerId, returnUrl, configurationId }) {
    id(customerId); id(configurationId); const address = returnAddress(returnUrl, privateTunnel);
    address.searchParams.set("account", "invoices");
    if (!/^bpc_[A-Za-z0-9]+$/.test(configurationId)) throw new TypeError("Portal-Konfiguration fehlt.");
    return guarded(async () => {
      const config = testObject(await client.billingPortal.configurations.retrieve(configurationId), configurationId);
      if (!config.active || !config.features?.invoice_history?.enabled || !config.features?.subscription_cancel?.enabled || config.features.subscription_cancel.mode !== "at_period_end" || config.features.subscription_update?.enabled !== false) throw new TypeError("Unstimmige Portal-Konfiguration.");
      return client.billingPortal.sessions.create({ customer: customerId, configuration: configurationId, locale: "de", return_url: address.href });
    });
  }
  async function createSchoolInvoice(input) {
    id(input.orderId); id(input.customerId);
    const discount = discounts(input);
    if (!Number.isSafeInteger(input.startsAtMs) || !Number.isSafeInteger(input.endsAtMs) || input.startsAtMs < 0 || input.startsAtMs >= input.endsAtMs) throw new TypeError("Ungültiger Rechnungszeitraum.");
    return guarded(async () => {
      await checkPrice({ ...input, interval: null });
      const taxes=await checkedTaxRates(input);
      let existing=null;
      function ownInvoice(value){const invoice=testObject(value);if(invoice.customer!==input.customerId||invoice.metadata?.gc_order_id!==input.orderId)throw new TypeError("Fremder Rechnungsentwurf.");if(input.taxRateId&&(invoice.default_tax_rates?.length!==1||invoice.default_tax_rates[0]?.id!==input.taxRateId))throw new TypeError("Steuerbindung des Entwurfs widersprüchlich.");return invoice;}
      if(input.invoiceId){id(input.invoiceId);existing=ownInvoice(await client.invoices.retrieve(input.invoiceId));}
      else if(input.billingProfile){
        if(!Number.isSafeInteger(input.createdAtMs)||input.createdAtMs<0)throw new TypeError("Bestellzeitpunkt fehlt.");
        let startingAfter,complete=false;const matches=[];
        for(let page=0;page<10;page++){
          const listed=await client.invoices.list({customer:input.customerId,created:{gte:Math.floor(input.createdAtMs/1000)-1},limit:100,...(startingAfter?{starting_after:startingAfter}:{})});
          for(const invoice of listed.data)if(invoice.metadata?.gc_order_id===input.orderId)matches.push(ownInvoice(invoice));
          if(!listed.has_more){complete=true;break;}startingAfter=listed.data.at(-1)?.id;if(!startingAfter)throw new TypeError("Rechnungsabgleich unvollständig.");
        }
        if(!complete||matches.length>1)throw new TypeError("Rechnungsabgleich nicht eindeutig.");existing=matches[0]||null;
      }
      const expected={...input,kind:'school'};
      if(existing){existing=ownInvoice(await retrieveInvoice(existing.id));if(existing.status!=='draft'){normalizeInvoice(existing,expected);return existing;}validateSchoolInvoiceDraft(existing,expected);}
      // Never rotate an idempotency key after an uncertain/cached error. A
      // matching draft is reused; an unresolved provider error stays reviewable.
      const invoice = existing || testObject(await client.invoices.create({ customer: input.customerId, collection_method: "send_invoice", days_until_due: 14,
        auto_advance: false, pending_invoice_items_behavior: "exclude", ...discount, ...taxes, automatic_tax: { enabled: false }, metadata: { gc_order_id: input.orderId },
        // Required by Stripe's bank-transfer invoice API; Checkout continues
        // to use dynamic payment methods. Finalizing does not send an email.
        payment_settings: { payment_method_types: ["customer_balance"], payment_method_options: { customer_balance: {
          funding_type: "bank_transfer", bank_transfer: { type: "eu_bank_transfer", eu_bank_transfer: { country: "DE" } }
        } } }
      }, { idempotencyKey: idem("school-invoice", input.orderId) }));
      if (input.onDraft) await input.onDraft(invoice.id);
      let actual=ownInvoice(await retrieveInvoice(invoice.id));
      if(actual.status!=='draft'){normalizeInvoice(actual,expected);return actual;}
      const draft=validateSchoolInvoiceDraft(actual,expected);
      if(draft.empty)testObject(await client.invoiceItems.create({ customer: input.customerId, invoice: invoice.id, pricing: { price: input.priceId }, quantity: input.quantity,
        period: { start: Math.floor(input.startsAtMs / 1000), end: Math.floor(input.endsAtMs / 1000) }
      }, { idempotencyKey: idem("school-line", input.orderId) }));
      actual=ownInvoice(await retrieveInvoice(invoice.id));if(validateSchoolInvoiceDraft(actual,expected).empty)throw new TypeError('Rechnungsposition fehlt.');
      if(input.billingProfile){const customer=testObject(await client.customers.retrieve(input.customerId),input.customerId);if(customer.deleted||customer.metadata?.gc_buyer_key!==input.buyerKey||input.taxRateId&&customer.tax_exempt!=='none')throw new TypeError('Empfängerbindung vor Finalisierung widersprüchlich.');verifyBillingRecipient(customer,input.billingProfile);}
      testObject(await client.invoices.finalizeInvoice(invoice.id, { auto_advance: false }, { idempotencyKey: idem("school-finalize", input.orderId) }),invoice.id);
      const finalized=ownInvoice(await retrieveInvoice(invoice.id));normalizeInvoice(finalized,expected);return finalized;
    });
  }
  return { createCustomer, updateCustomerProfile, createCheckout, retrieveInvoice, retrieveSubscription, retrieveCheckout, findCheckoutForOrder, createPortal, createSchoolInvoice,
    ...createStripeOffersProvider({ client, guarded, testObject, id, idem }) };
}

module.exports = { createStripeProvider, STRIPE_API_VERSION, SANDBOX_ACCOUNT };
