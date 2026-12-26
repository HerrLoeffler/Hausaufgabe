"use strict";
const { discountForInvoice } = require("./offers");
const {cleanBillingProfile}=require('./billing-profile');

// Pure provider boundary: deliberately narrower than Stripe's general invoice
// model. Discounts require an explicit immutable order authorization; credits,
// prorations and changed prices cannot silently turn into an entitlement.
const safe = value => Number.isSafeInteger(value) && value >= 0;
const objectId = value => typeof value === "string" ? value : value?.id;
function requireValue(condition) { if (!condition) throw new TypeError("Unstimmige Stripe-Rechnung."); }
function verifyBillingRecipient(actual,snapshot){
  if(!snapshot)return;
  requireValue(Number.isSafeInteger(snapshot.version)&&snapshot.version>0);
  const expected=cleanBillingProfile(snapshot.profile),address=actual?.address;
  requireValue(actual?.name===expected.recipientName&&typeof actual.email==='string'&&actual.email.toLowerCase()===expected.email&&address);
  for(const[field,target]of [['line1','line1'],['line2','line2'],['postal_code','postalCode'],['city','city'],['country','country']])requireValue((address[field]??'')===expected.address[target]);
}
function validateSchoolInvoiceDraft(invoice,expected){
  const e=expected;
  requireValue(e?.kind==='school'&&invoice?.object==='invoice'&&invoice.livemode===false&&invoice.status==='draft'&&objectId(invoice.customer)===e.customerId&&invoice.currency==='eur'&&invoice.metadata?.gc_order_id===e.orderId&&!invoice.parent);
  requireValue(invoice.lines?.has_more===false&&Array.isArray(invoice.lines.data)&&invoice.lines.data.length<=1);
  if(!invoice.lines.data.length){requireValue(invoice.total===0);return{empty:true};}
  const line=invoice.lines.data[0];
  requireValue(line.object==='line_item'&&line.livemode===false&&objectId(line.invoice)===invoice.id&&line.currency==='eur'&&line.quantity===e.quantity&&(line.quantity_decimal==null||line.quantity_decimal===String(e.quantity)));
  requireValue(line.pricing?.type==='price_details'&&objectId(line.pricing.price_details?.price)===e.priceId&&line.parent?.type==='invoice_item_details'&&line.parent.invoice_item_details?.proration===false);
  requireValue(line.period?.start*1000===e.startsAtMs&&line.period?.end*1000===e.endsAtMs);
  requireValue(safe(invoice.total)&&invoice.total===discountForInvoice(e,invoice).totalMinor);return{empty:false};
}

function mergePaidPeriods(periods) {
  if (!Array.isArray(periods)) throw new TypeError("Paid periods required");
  const sorted = periods.map(p => {
    if (!safe(p?.startsAtMs) || !safe(p?.endsAtMs) || p.startsAtMs >= p.endsAtMs) throw new TypeError("Invalid paid period");
    return { startsAtMs: p.startsAtMs, endsAtMs: p.endsAtMs };
  }).sort((a, b) => a.startsAtMs - b.startsAtMs);
  const result = [];
  for (const p of sorted) {
    const previous = result[result.length - 1];
    if (previous && p.startsAtMs <= previous.endsAtMs) previous.endsAtMs = Math.max(previous.endsAtMs, p.endsAtMs);
    else result.push(p);
  }
  return result;
}

function normalizeInvoice(invoice, expected) {
  const e = expected;
  requireValue(e && ["personal", "school"].includes(e.kind) && typeof e.orderId === "string" && e.orderId.length > 0);
  requireValue(safe(e.unitAmount) && e.unitAmount > 0 && Number.isSafeInteger(e.quantity) && e.quantity > 0 && safe(e.unitAmount * e.quantity));
  requireValue(invoice?.object === "invoice" && /^in_[A-Za-z0-9]+$/.test(invoice.id) && invoice.livemode === false);
  requireValue(typeof e.customerId === "string" && objectId(invoice.customer) === e.customerId && invoice.currency === "eur");
  requireValue(safe(invoice.total));
  for (const name of ["amount_due", "amount_paid", "amount_remaining"]) requireValue(safe(invoice[name]));
  requireValue(invoice.amount_paid + invoice.amount_remaining === invoice.amount_due && invoice.amount_due === invoice.total);
  requireValue(invoice.amount_paid_off_stripe == null || invoice.amount_paid_off_stripe === 0);
  requireValue(["draft", "open", "paid", "void", "uncollectible"].includes(invoice.status));
  requireValue(invoice.status !== "paid" || invoice.amount_remaining === 0);
  if(invoice.status!=='draft')verifyBillingRecipient({name:invoice.customer_name,email:invoice.customer_email,address:invoice.customer_address},e.billingProfile);
  requireValue(invoice.lines?.has_more === false && invoice.lines.data?.length === 1);
  const line = invoice.lines.data[0];
  requireValue(line.object === "line_item" && line.livemode === false && objectId(line.invoice) === invoice.id && line.currency === "eur");
  requireValue(line.quantity === e.quantity && (line.quantity_decimal == null || line.quantity_decimal === String(e.quantity)));
  requireValue(typeof e.priceId === "string" && line.pricing?.type === "price_details" && objectId(line.pricing.price_details?.price) === e.priceId);
  let period = null, subscriptionId = null, metadata;
  if (e.kind === "personal") {
    const parent = invoice.parent?.subscription_details;
    const item = line.parent?.subscription_item_details;
    subscriptionId = objectId(parent?.subscription);
    requireValue(typeof e.subscriptionId === "string" && subscriptionId === e.subscriptionId);
    requireValue(invoice.parent?.type === "subscription_details" && line.parent?.type === "subscription_item_details" && item?.proration === false && objectId(item.subscription) === subscriptionId);
    metadata = parent.metadata;
    const start = line.period?.start * 1000, end = line.period?.end * 1000;
    requireValue(safe(start) && safe(end) && start < end);
    // Stripe's subscription billing boundaries are consecutive timestamps;
    // GradeCrew access always treats the end as exclusive.
    period = { startsAtMs: start, endsAtMs: end };
  } else {
    requireValue(!invoice.parent?.subscription_details && line.parent?.type === "invoice_item_details" && line.parent.invoice_item_details?.proration === false);
    requireValue(safe(e.startsAtMs) && safe(e.endsAtMs) && e.startsAtMs < e.endsAtMs && line.period?.start * 1000 === e.startsAtMs && line.period?.end * 1000 === e.endsAtMs);
    metadata = invoice.metadata;
  }
  requireValue(metadata?.gc_order_id === e.orderId);
  const amount = discountForInvoice(e, invoice);
  requireValue(invoice.total === amount.totalMinor);
  let taxSnapshot = {};
  if(invoice.total_excluding_tax!=null&&Array.isArray(invoice.total_taxes)){
    requireValue(safe(invoice.total_excluding_tax)&&invoice.total_taxes.length<=10);
    const taxRateIds=[],taxMinor=invoice.total_taxes.reduce((sum,tax)=>{
      requireValue(safe(tax.amount)&&tax.tax_behavior==='inclusive'&&tax.type==='tax_rate_details'&&/^txr_[A-Za-z0-9]+$/.test(tax.tax_rate_details?.tax_rate));
      taxRateIds.push(tax.tax_rate_details.tax_rate);return sum+tax.amount;
    },0);
    requireValue(safe(taxMinor)&&invoice.total_excluding_tax+taxMinor===invoice.total);
    if(e.taxRateId){
      requireValue(taxRateIds.every(id=>id===e.taxRateId));
      requireValue(invoice.total===0?taxMinor===0&&taxRateIds.length<=1:taxRateIds.length===1&&(taxMinor>0||invoice.total<=3));
    }
    taxSnapshot={netMinor:invoice.total_excluding_tax,taxMinor,taxRateIds};
  }else requireValue(!e.taxRateId);
  const timestamps={};
  for(const[field,name]of [['finalized_at','issuedAtMs'],['paid_at','paidAtMs']]){
    const raw=invoice.status_transitions?.[field];if(raw!=null){requireValue(Number.isSafeInteger(raw)&&safe(raw*1000));timestamps[name]=raw*1000;}
  }
  return { invoiceId: invoice.id, customerId: e.customerId, subscriptionId, orderId: e.orderId, currency: "eur", total: invoice.total,
    ...taxSnapshot,...timestamps,
    ...(typeof invoice.number === "string" && invoice.number.length > 0 && invoice.number.length <= 100 ? { invoiceNumber: invoice.number } : {}),
    paidAmount: invoice.amount_paid, remaining: invoice.amount_remaining, status: invoice.status,
    paid: invoice.status === "paid" && invoice.amount_remaining === 0, period };
}

module.exports = { mergePaidPeriods, normalizeInvoice,validateSchoolInvoiceDraft,verifyBillingRecipient };
