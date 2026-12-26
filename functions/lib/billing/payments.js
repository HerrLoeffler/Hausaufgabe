"use strict";
const { normalizeInvoice, mergePaidPeriods } = require("./domain/stripe-contracts");
const { PERSONAL_PLANS, SCHOOL_ANNUAL_SEAT_MINOR } = require("./domain/catalog");
const { SANDBOX_ACCOUNT } = require("./stripe-provider");
const { URL } = require("node:url");
const { isBillingStageAddress } = require("./stage-origins");
const objectId = value => typeof value === "string" ? value : value?.id;
const MAX_UNCERTAIN_AGE_MS = 20 * 3600000;
function isPaymentReady(c) {
    if (c?.enabled !== true || c.ready !== true || c.accountId !== SANDBOX_ACCOUNT || typeof c.portalConfigurationId !== "string" || !/^bpc_[A-Za-z0-9]+$/.test(c.portalConfigurationId) || !["personal-monthly", "personal-yearly", "school-yearly"].every(code => typeof c.prices?.[code] === "string" && /^price_[A-Za-z0-9]+$/.test(c.prices[code]))) return false;
    return isBillingStageAddress(c.returnUrl);
  }
function createPaymentOperations({ store, now, caller, context, projectWrites, provider, fail, key, identifier, requestId, offers, amendments, profiles }) {
  const orderPath = id => "billingV2Orders/" + identifier(id);
  const buyerPath = id => "billingV2Buyers/" + identifier(id);
  const lockPath = uid => "billingV2PurchaseLocks/" + identifier(uid);
  // Only a terminal Stripe subscription can release its purchase lock. A
  // cancellation scheduled for later or an unpaid renewal is not terminal.
  function canRepurchase(order, ctx) {
    if (!order?.subscriptionId || !["canceled", "incomplete_expired"].includes(order.subscriptionStatus)) return false;
    if (order.kind !== "personal" || order.ownerId !== ctx.person.id || order.personId !== ctx.person.id) return false;
    const grant = ctx.grants.find(g => g.source === "stripe" && g.orderId === order.id && g.subscriptionId === order.subscriptionId);
    if (!grant) return order.state !== "paid";
    return Array.isArray(grant.paidPeriods) && grant.paidPeriods.length > 0 &&
      grant.paidPeriods.every(p => Number.isSafeInteger(p.endsAtMs) && p.endsAtMs <= now());
  }
  async function describeState(tx, ctx, actor) {
    const buyer = await tx.get(buyerPath(key("personal", actor.uid))), lock = await tx.get(lockPath(actor.uid)), order = lock ? await tx.get(orderPath(lock.orderId)) : null;
    const invoices = await tx.find("billingV2Invoices", [["kind", "==", "personal"], ["ownerId", "==", actor.uid]], 51);
    return { ...(offers ? await offers.describeOffers(tx, ctx, actor) : {}), purchasingEnabled: isPaymentReady(ctx.config.payments) && ctx.person.emailVerified === true,
      payments: { portalAvailable: !!buyer?.customerId && isPaymentReady(ctx.config.payments),
        hasSubscription: !!order?.subscriptionId && !canRepurchase(order, ctx),
        subscriptionStatus: order?.subscriptionStatus || null, cancelAtMs: order?.cancelAtMs || null,
        planCode: order?.subscriptionId ? order.planCode : null,
        invoices: invoices.sort((a,b)=>(b.issuedAtMs || 0)-(a.issuedAtMs || 0)).slice(0, 50).map(i => ({
          id: i.id, invoiceNumber: i.invoiceNumber || null, total: i.total, remaining: i.remaining, status: i.status,
          issuedAtMs: i.issuedAtMs ?? null, taxMinor: i.taxMinor ?? null, hasDocument: i.status !== "draft"
        })), hasMoreInvoices: invoices.length > 50 } };
  }
  function configuration(ctx) {
    const c = ctx.config.payments;
    if (!provider || !ctx.person.emailVerified || !isPaymentReady(c)) fail("failed-precondition", "Zahlungstest noch nicht verfügbar.");
    return c;
  }
  function checkedObject(value) {
    if (!value?.id || value.livemode !== false) fail("failed-precondition", "Unstimmiges Stripe-Testobjekt.");
    identifier(value.id); return value;
  }
  function checkedUrl(value, kind) {
    let url;
    try { url = new URL(value); } catch { fail("failed-precondition", "Zahlungsadresse fehlt."); }
    const host = { checkout: "checkout.stripe.com", invoice: "invoice.stripe.com", pdf: "pay.stripe.com", portal: "billing.stripe.com" }[kind];
    if (url.protocol !== "https:" || url.hostname !== host || url.username || url.password || url.port) fail("failed-precondition", "Unstimmige Zahlungsadresse.");
    return url.href;
  }
  function resumeWindow(at) {
    if (!Number.isSafeInteger(at) || now() - at >= MAX_UNCERTAIN_AGE_MS || at > now()) fail("failed-precondition", "Unterbrochener Zahlungsvorgang muss geprüft werden, bevor ein neuer Kauf beginnt.");
  }
  async function ensureCustomer(order) {
    const buyer = await store.transaction(tx => tx.get(buyerPath(order.buyerKey)));
    if (!buyer || buyer.kind !== order.kind || buyer.ownerId !== order.ownerId) fail("failed-precondition", "Käuferbindung fehlt.");
    if (buyer.customerId) return buyer.customerId;
    resumeWindow(buyer.createdAtMs);
    const customer = checkedObject(await provider.createCustomer({ buyerKey: order.buyerKey, testClockId: buyer.testClockId || null }));
    await store.transaction(async tx => {
      const current = await tx.get(buyerPath(order.buyerKey));
      if (!current || (current.customerId && current.customerId !== customer.id)) fail("failed-precondition", "Käuferbindung widersprüchlich.");
      tx.patch(buyerPath(order.buyerKey), { customerId: customer.id });
    });
    return customer.id;
  }
  async function applyCustomerProfile(order,customerId){
    if(!order.billingProfile)return;
    if(!provider.updateCustomerProfile)fail("failed-precondition","Rechnungsdaten können gerade nicht sicher übertragen werden.");
    // A customer's draft invoice copies mutable customer details on finalization.
    // Serialize unfinished orders so another period cannot replace that profile.
    await store.transaction(async tx=>{
      const path="billingV2CustomerProfileLocks/"+order.buyerKey,lock=await tx.get(path);
      const previous=lock&&lock.orderId!==order.id?await tx.get(orderPath(lock.orderId)):null;
      if(lock&&lock.orderId!==order.id&&(!previous||!["checkout_ready","invoice_open","paid","expired","canceled","subscription_bound"].includes(previous.state)))fail("failed-precondition","Eine andere Rechnung dieses Empfängers wird noch abgeglichen.");
      tx.put(path,{orderId:order.id,buyerKey:order.buyerKey,atMs:now()});
    });
    await provider.updateCustomerProfile({customerId,buyerKey:order.buyerKey,orderId:order.id,...order.billingProfile});
  }
  async function validateReplayQuote(tx, actor, data, order, allowMissing = false) {
    if (data.quoteId === order.quoteId || !data.quoteId && (allowMissing || !order.quoteId)) return;
    const quote = data.quoteId ? await tx.get("billingV2OfferQuotes/" + identifier(data.quoteId)) : null;
    if (!quote || quote.personId !== actor.uid || quote.ownerId !== order.ownerId ||
      !(quote.state === "quoted" && quote.expiresAtMs > now() || quote.state === "bound" && quote.orderId === order.id) ||
      ["kind", "planCode", "priceId", "quantity", "unitAmount"].some(field => quote[field] !== order[field]) ||
      order.kind === "school" && quote.periodId !== order.periodId || quote.totalMinor !== (order.totalMinor ?? order.unitAmount * order.quantity) ||
      (quote.offer?.id || null) !== (order.offer?.id || null) || (quote.offer?.fingerprint || null) !== (order.offer?.fingerprint || null))
      fail("failed-precondition", "Ein Kauf mit anderen Konditionen ist noch offen. Bitte die bestehende Bestellung zuerst abschließen oder ablaufen lassen.");
    if (quote.state === "quoted") tx.patch("billingV2OfferQuotes/" + quote.id, { state: "bound", orderId: order.id });
  }
  async function checkout(request) {
    const actor = await caller(request), data = request.data || {}, rid = requestId(data.requestId);
    const plan = PERSONAL_PLANS.find(p => p.code === data.planCode);
    if (!plan) fail("invalid-argument", "Gültigen Tarif auswählen.");
    const stale = await store.transaction(async tx => {
      const ctx = await context(tx, actor); configuration(ctx);
      const lock = await tx.get(lockPath(actor.uid));
      const order = lock ? await tx.get(orderPath(lock.orderId)) : null;
      return order && ["creating", "checkout_ready"].includes(order.state) && Number.isSafeInteger(order.checkoutExpiresAtMs) && order.checkoutExpiresAtMs <= now() ? order : null;
    });
    if (stale) {
      const existing = stale.checkoutId ? await provider.retrieveCheckout(stale.checkoutId) : stale.customerId ? await provider.findCheckoutForOrder({ orderId: stale.id, customerId: stale.customerId, createdAtMs: stale.createdAtMs }) : null;
      if (existing) { checkedObject(existing); await expireCheckout(stale.id, existing); }
      else await expireCheckout(stale.id, null, stale);
    }
    const prepared = await store.transaction(async tx => {
      const ctx = await context(tx, actor), config = configuration(ctx);
      const lock = await tx.get(lockPath(actor.uid));
      const previous = lock ? await tx.get(orderPath(lock.orderId)) : null;
      if (lock && !previous) fail("failed-precondition", "Kaufvorgang bitte prüfen.");
      if (previous && previous.state !== "expired" && !canRepurchase(previous, ctx)) {
        await validateReplayQuote(tx, actor, data, previous);
        if (previous.planCode !== plan.code || ["subscription_bound", "paid", "canceled"].includes(previous.state)) fail("failed-precondition", "Es besteht bereits ein Abo oder Kaufvorgang. Bitte die Aboverwaltung verwenden.");
        return previous;
      }
      const id = key(actor.uid, "personal-order", rid), buyerKey = key("personal", actor.uid), buyer = await tx.get(buyerPath(buyerKey));
      const priceId = identifier(config.prices?.[plan.code]);
      const billingSnapshot = profiles ? await profiles.snapshot(tx,ctx,"personal",actor.uid) : {};
      const offerUse = offers ? await offers.prepareQuoteUse(tx, actor, ctx, data, { kind: "personal", ownerId: actor.uid, planCode: plan.code, priceId, quantity: 1, unitAmount: plan.amountMinor }) : null;
      const order = { id, kind: "personal", ownerId: actor.uid, buyerKey, personId: actor.uid, planCode: plan.code, priceId, unitAmount: plan.amountMinor, quantity: 1, interval: plan.interval, ...billingSnapshot,
        returnUrl: config.returnUrl, createdAtMs: now(), state: "creating", ...(offerUse ? { offer: offerUse.offer, quoteId: offerUse.quoteId || null, totalMinor: offerUse.totalMinor, ...(offerUse.reservationId ? { offerReservationId: offerUse.reservationId } : {}) } : {}),
        checkoutExpiresAtMs: Math.floor(now() / 1000) * 1000 + 35 * 60000 };
      ctx.saveAccount();
      // The old clock is advanced to a future month. Preserve the existing
      // simulation, but always use real wall time for new sandbox buyers.
      if (!buyer) tx.create(buyerPath(buyerKey), { kind: "personal", ownerId: actor.uid, createdAtMs: now(), customerId: null, testClockId: null });
      offerUse?.write(id); tx.create(orderPath(id), order); tx.put(lockPath(actor.uid), { orderId: id });
      return order;
    });
    if (prepared.checkoutUrl) {
      if (!Number.isSafeInteger(prepared.checkoutExpiresAtMs) || prepared.checkoutExpiresAtMs <= now()) fail("failed-precondition", "Der Testcheckout ist abgelaufen. Bitte den Vorgang prüfen lassen.");
      return { orderId: prepared.id, url: prepared.checkoutUrl, replayed: true };
    }
    resumeWindow(prepared.createdAtMs);
    const customerId = await ensureCustomer(prepared);
    await applyCustomerProfile(prepared,customerId);
    await store.transaction(async tx => {
      const order = await tx.get(orderPath(prepared.id));
      if (order.customerId && order.customerId !== customerId) fail("failed-precondition", "Käuferbindung widersprüchlich.");
      tx.patch(orderPath(prepared.id), { customerId });
    });
    let freshOrder = await store.transaction(tx => tx.get(orderPath(prepared.id)));
    const discount = offers ? await offers.materializeOrderOffer(freshOrder) : {};
    freshOrder = await store.transaction(tx => tx.get(orderPath(prepared.id)));
    let recovered = null;
    // A lost response may have created a real session. Look it up before ever
    // releasing its reservation or attempting to create another session.
    if (freshOrder.checkoutExpiresAtMs && (freshOrder.checkoutAttemptedAtMs || freshOrder.checkoutExpiresAtMs - now() < 31 * 60000)) {
      if (!provider.findCheckoutForOrder) fail("failed-precondition", "Der offene Checkout muss abgeglichen werden.");
      recovered = await provider.findCheckoutForOrder({ orderId: freshOrder.id, customerId, createdAtMs: freshOrder.createdAtMs });
      if (recovered && (recovered.status === "expired" || recovered.expires_at * 1000 <= now())) {
        checkedObject(recovered);
        await expireCheckout(freshOrder.id, recovered);
        fail("failed-precondition", "Der vorige Checkout ist abgelaufen. Bitte den aktuellen Preis erneut prüfen.");
      }
      if (!recovered) {
        if (freshOrder.checkoutAttemptedAtMs && freshOrder.checkoutAttemptedAtMs + 5 * 60000 > now()) fail("failed-precondition", "Die Zahlung wird noch abgeglichen. Bitte in einigen Minuten erneut versuchen.");
        if (freshOrder.checkoutExpiresAtMs - now() < 31 * 60000) {
          await expireCheckout(freshOrder.id, null, freshOrder);
          fail("failed-precondition", "Der Checkout wurde nicht erstellt. Bitte den aktuellen Preis erneut prüfen.");
        }
      }
    }
    if (!recovered && freshOrder.checkoutExpiresAtMs) await store.transaction(async tx => {
      const order = await tx.get(orderPath(freshOrder.id));
      if (order.state === "expired" || order.checkoutId || order.checkoutAttemptedAtMs && order.checkoutAttemptedAtMs + 5 * 60000 > now()) fail("failed-precondition", "Ein Checkout wird gerade abgeglichen.");
      tx.patch(orderPath(order.id), { checkoutAttemptedAtMs: now() });
    });
    const session = checkedObject(recovered || await provider.createCheckout({ ...freshOrder, ...discount, orderId: prepared.id, customerId }));
    const url = checkedUrl(session.url, "checkout");
    await store.transaction(async tx => {
      const current = await tx.get(orderPath(prepared.id));
      if (current.checkoutId && current.checkoutId !== session.id) fail("failed-precondition", "Checkoutbindung widersprüchlich.");
      tx.patch(orderPath(prepared.id), { checkoutId: session.id, checkoutUrl: url, checkoutExpiresAtMs: session.expires_at * 1000,
        state: current.state === "creating" ? "checkout_ready" : current.state });
    });
    return { orderId: prepared.id, url, replayed: false };
  }
  async function expireCheckout(orderId, session, absentSnapshot) {
    return store.transaction(async tx => {
      const current = await tx.get(orderPath(orderId));
      if (!current || current.kind !== "personal" || current.subscriptionId || ["paid", "subscription_bound", "canceled"].includes(current.state)) fail("failed-precondition", "Checkout muss geprüft werden.");
      if (session) {
        if (session.status !== "expired" || session.mode !== "subscription" || session.client_reference_id !== current.id || session.metadata?.gc_order_id !== current.id ||
          current.checkoutId && session.id !== current.checkoutId || objectId(session.customer) !== current.customerId || session.expires_at * 1000 !== current.checkoutExpiresAtMs) fail("failed-precondition", "Abgelaufener Checkout nicht eindeutig zugeordnet.");
      } else if (!absentSnapshot || key(current) !== key(absentSnapshot) || current.checkoutId || current.checkoutAttemptedAtMs && current.checkoutAttemptedAtMs + 5 * 60000 > now()) fail("failed-precondition", "Der Checkoutabgleich wurde inzwischen verändert.");
      const release = offers ? await offers.prepareExpiry(tx, current) : () => {};
      release(); tx.patch(orderPath(orderId), { state: "expired" }); return { expired: true };
    });
  }
  async function portal(request) {
    const actor = await caller(request);
    const data = await store.transaction(async tx => {
      const ctx = await context(tx, actor), config = configuration(ctx);
      const buyer = await tx.get(buyerPath(key("personal", actor.uid)));
      if (!buyer?.customerId || buyer.kind !== "personal" || buyer.ownerId !== actor.uid) fail("not-found", "Noch kein persönliches Zahlungskonto vorhanden.");
      return { customerId: buyer.customerId, returnUrl: config.returnUrl, configurationId: config.portalConfigurationId };
    });
    const result = await provider.createPortal(data);
    return { url: checkedUrl(result.url, "portal") };
  }
  async function getPersonalInvoiceDocuments(request) {
    const actor = await caller(request), invoiceId = identifier(request.data?.invoiceId);
    async function binding(tx) {
      const ctx = await context(tx, actor);
      configuration(ctx);
      const row = await tx.get("billingV2Invoices/" + invoiceId);
      if (!row || row.kind !== "personal" || row.invoiceId !== invoiceId || row.ownerId !== actor.uid || row.status === "draft")
        fail("not-found", "Rechnung nicht verfügbar.");
      const order = await tx.get(orderPath(row.orderId)), buyer = await tx.get(buyerPath(key("personal",actor.uid)));
      if (order?.kind !== "personal" || order.id !== row.orderId || order.ownerId !== actor.uid || order.personId !== actor.uid ||
          !row.subscriptionId || row.subscriptionId !== order.subscriptionId || !row.customerId || order.customerId !== row.customerId ||
          buyer?.ownerId !== actor.uid || buyer.kind !== "personal" || buyer.customerId !== row.customerId)
        fail("failed-precondition", "Rechnung nicht eindeutig zugeordnet.");
      return [row.orderId,row.customerId,row.subscriptionId,row.invoiceNumber,row.total,row.status];
    }
    const before = await store.transaction(binding);
    const actual = checkedObject(await provider.retrieveInvoice(invoiceId)), parent = actual.parent?.subscription_details;
    if (actual.id !== invoiceId || actual.object !== "invoice" || actual.currency !== "eur" ||
        actual.parent?.type !== "subscription_details" || !parent || actual.status === "draft" ||
        JSON.stringify([parent.metadata?.gc_order_id,objectId(actual.customer),objectId(parent.subscription),actual.number,actual.total,actual.status]) !== JSON.stringify(before))
      fail("failed-precondition", "Rechnung wird abgeglichen. Bitte den Status aktualisieren.");
    const links = { invoicePdfUrl:actual.invoice_pdf ? checkedUrl(actual.invoice_pdf,"pdf") : null,
      hostedInvoiceUrl:actual.hosted_invoice_url ? checkedUrl(actual.hosted_invoice_url,"invoice") : null };
    if (!links.invoicePdfUrl && !links.hostedInvoiceUrl) fail("not-found","Rechnungsdokument noch nicht verfügbar.");
    if (JSON.stringify(await store.transaction(binding)) !== JSON.stringify(before))
      fail("failed-precondition","Die Rechnung hat sich geändert. Bitte erneut abrufen.");
    return links;
  }
  async function schoolInvoice(request) {
    const actor = await caller(request), data = request.data || {}, schoolId = identifier(data.schoolId);
    requestId(data.requestId);
    const prepared = await store.transaction(async tx => {
      const ctx = await context(tx, actor), config = configuration(ctx);
      const school = await tx.get("billingV2Schools/" + schoolId), member = await tx.get("billingV2Memberships/" + key(schoolId, actor.uid));
      if (!school || school.status !== "active") fail("not-found", "Schule nicht verfügbar.");
      if (ctx.person.role !== "admin" && !(member?.status === "active" && ["school_admin", "billing"].includes(member.role))) fail("permission-denied", "Nur für die Schulabrechnung.");
      if (school.stageTestLicense === true) fail("failed-precondition", "Diese Schule nutzt eine kostenlose Stage-Freigabe; es wird keine Bestellung angelegt.");
      const periodId = identifier(data.periodId || school.currentPeriodId);
      if(![school.currentPeriodId,school.nextPeriodId].includes(periodId))fail("permission-denied","Fremder oder nicht bestätigter Schulzeitraum.");
      const period = await tx.get("billingV2Periods/" + periodId);
      if (!period || period.schoolId !== schoolId || period.unitAmountMinor !== SCHOOL_ANNUAL_SEAT_MINOR || !Number.isInteger(period.quantity) || period.quantity < 1 || period.quantity > 500 || period.amountMinor !== period.quantity * SCHOOL_ANNUAL_SEAT_MINOR || period.currency !== "eur") fail("failed-precondition", "Schulzeitraum bitte prüfen.");
      const id = key("school-order", schoolId, periodId), previous = await tx.get(orderPath(id)), buyerKey = key("school", schoolId), buyer = await tx.get(buyerPath(buyerKey));
      if (previous) {
        await validateReplayQuote(tx, actor, data, previous, true);
        if (previous.kind !== "school" || previous.schoolId !== schoolId || previous.periodId !== periodId || previous.quantity !== period.quantity || previous.unitAmount !== period.unitAmountMinor || previous.startsAtMs !== period.startsAtMs || previous.endsAtMs !== period.endsAtMs) fail("failed-precondition", "Schulbestellung widersprüchlich.");
        return previous;
      }
      if (period.paymentStatus !== "open") fail("failed-precondition", "Schulzeitraum bereits abgeschlossen.");
      if(!Number.isSafeInteger(period.endsAtMs)||period.endsAtMs<=now())fail("failed-precondition","Dieser Schulzeitraum ist bereits abgelaufen. Bitte den neuen Start vereinbaren.");
      if((period.previousPeriodId||school.discountAgreement)&&!data.quoteId)fail("failed-precondition","Bitte zuerst die verbindliche Preisvorschau für diesen Schulzeitraum prüfen.");
      const priceId = identifier(config.prices?.["school-yearly"]);
      const billingSnapshot = profiles ? await profiles.snapshot(tx,ctx,"school",schoolId) : {};
      const offerUse = offers ? await offers.prepareQuoteUse(tx, actor, ctx, data, { kind: "school", ownerId: schoolId, planCode: "school-yearly", priceId, quantity: period.quantity, unitAmount: SCHOOL_ANNUAL_SEAT_MINOR, periodId }) : null;
      const order = { id, kind: "school", ownerId: schoolId, schoolId, periodId, buyerKey, priceId, planCode: "school-yearly", unitAmount: SCHOOL_ANNUAL_SEAT_MINOR, ...billingSnapshot,
        offerReservationEndsAtMs: Math.floor(now() / 1000) * 1000 + 35 * 60000, quantity: period.quantity, startsAtMs: period.startsAtMs, endsAtMs: period.endsAtMs, createdAtMs: now(), state: "creating",
        ...(offerUse ? { offer: offerUse.offer, quoteId: offerUse.quoteId || null, totalMinor: offerUse.totalMinor, ...(offerUse.reservationId ? { offerReservationId: offerUse.reservationId } : {}) } : {}) };
      if (!buyer) tx.create(buyerPath(buyerKey), { kind: "school", ownerId: schoolId, createdAtMs: now(), customerId: null });
      offerUse?.write(id); tx.create(orderPath(id), order); tx.patch("billingV2Periods/" + periodId, { orderId: id, ...(offerUse ? { agreedAmountMinor: offerUse.totalMinor } : {}) });
      return order;
    });
    if (prepared.invoiceId && prepared.invoiceUrl) return saveInvoice({id:prepared.invoiceId},true);
    async function saveInvoice(invoice, replayed) {
      const actual=checkedObject(await provider.retrieveInvoice(invoice.id));
      const url = checkedUrl(actual.hosted_invoice_url, "invoice");
      await store.transaction(async tx => {
        const ctx=await context(tx,actor),school=await tx.get("billingV2Schools/"+schoolId),member=await tx.get("billingV2Memberships/"+key(schoolId,actor.uid));
        const current = await tx.get(orderPath(prepared.id));
        if(!school||school.status!=="active"||ctx.person.role!=="admin"&&!(member?.status==="active"&&["school_admin","billing"].includes(member.role)))fail("permission-denied","Keine aktuelle Berechtigung für die Schulabrechnung.");
        normalizeInvoice(actual,{...current,orderId:current.id});
        if(actual.status==='draft')fail("failed-precondition","Die Rechnung ist noch nicht finalisiert.");
        if (current.invoiceId && current.invoiceId !== invoice.id) fail("failed-precondition", "Rechnungsbindung widersprüchlich.");
        tx.patch(orderPath(prepared.id), { invoiceId: invoice.id, invoiceUrl: url, state: current.state === "creating" ? "invoice_open" : current.state });
        tx.patch("billingV2Periods/" + prepared.periodId, { invoiceId: invoice.id });
      });
      return { orderId: prepared.id, invoiceId: invoice.id, url, replayed };
    }
    if (prepared.invoiceId) {
      const existing = checkedObject(await provider.retrieveInvoice(prepared.invoiceId));
      if (existing.status !== "draft") {
        normalizeInvoice(existing, { ...prepared, orderId: prepared.id });
        return saveInvoice(existing, true);
      }
    }
    resumeWindow(prepared.createdAtMs);
    const customerId = await ensureCustomer(prepared);
    await applyCustomerProfile(prepared,customerId);
    await store.transaction(async tx => { const current = await tx.get(orderPath(prepared.id)); if (current.customerId && current.customerId !== customerId) fail("failed-precondition", "Käuferbindung widersprüchlich."); tx.patch(orderPath(prepared.id), { customerId }); });
    let freshOrder = await store.transaction(tx => tx.get(orderPath(prepared.id)));
    const discount = offers ? await offers.materializeOrderOffer(freshOrder) : {};
    freshOrder=await store.transaction(tx=>tx.get(orderPath(prepared.id)));
    const invoice = checkedObject(await provider.createSchoolInvoice({ ...freshOrder, ...discount, customerId, orderId: prepared.id,
      onDraft: async invoiceId => {
        identifier(invoiceId);
        await store.transaction(async tx => {
          const current = await tx.get(orderPath(prepared.id));
          if (current.invoiceId && current.invoiceId !== invoiceId) fail("failed-precondition", "Rechnungsbindung widersprüchlich.");
          tx.patch(orderPath(prepared.id), { invoiceId }); tx.patch("billingV2Periods/" + prepared.periodId, { invoiceId });
        });
      }
    }));
    return saveInvoice(invoice, false);
  }
  function validateSubscription(subscription, order) {
    checkedObject(subscription);
    if (objectId(subscription.customer) !== order.customerId || subscription.metadata?.gc_order_id !== order.id || subscription.items?.has_more !== false || subscription.items.data?.length !== 1 ||
      objectId(subscription.items.data[0].price) !== order.priceId || subscription.items.data[0].quantity !== 1) fail("failed-precondition", "Abonnement nicht der Bestellung zugeordnet.");
  }
  async function processStripeEvent(event) {
    if (!provider || event?.object !== "event" || event.livemode !== false || (event.account && event.account !== SANDBOX_ACCOUNT) || typeof event.type !== "string") fail("failed-precondition", "Ungültiges Stripe-Testereignis.");
    identifier(event.id); const objectIdValue = identifier(event.data?.object?.id), eventPath = "billingV2StripeEvents/" + event.id;
    const previousEvent = await store.transaction(tx => tx.get(eventPath));
    const sameEvent = previous => { if (previous.type !== event.type || previous.objectId !== objectIdValue) fail("failed-precondition", "Ereigniskennung widersprüchlich."); return { replayed: true }; };
    if (previousEvent) return sameEvent(previousEvent);
    const receipt = { type: event.type, objectId: objectIdValue, receivedAtMs: now(), state: "processed" };
    if (/^(charge\.refunded|charge\.dispute\.|refund\.)/.test(event.type)) {
      return store.transaction(async tx => { const seen = await tx.get(eventPath); if (seen) return sameEvent(seen);
        tx.create(eventPath, { ...receipt, state: "review" }); tx.create("billingV2Reviews/" + event.id, { type: event.type, objectId: objectIdValue, state: "open", createdAtMs: now() }); return { review: true }; });
    }
    if (["customer.subscription.updated", "customer.subscription.deleted"].includes(event.type)) {
      const sub = checkedObject(await provider.retrieveSubscription(objectIdValue));
      if (sub.id !== objectIdValue) fail("failed-precondition", "Abonnement nicht zugeordnet.");
      if (!sub.metadata?.gc_order_id) return { unmanaged:true };
      const orderId = identifier(sub.metadata.gc_order_id);
      return store.transaction(async tx => {
        const seen = await tx.get(eventPath), current = await tx.get(orderPath(orderId));
        if (seen) return sameEvent(seen);
        if (current?.kind !== "personal" || current.id !== orderId || (current.subscriptionId && current.subscriptionId !== sub.id))
          fail("failed-precondition","Abonnementbindung widersprüchlich.");
        validateSubscription(sub,current);
        if (!["active","trialing","incomplete","incomplete_expired","past_due","unpaid","paused","canceled"].includes(sub.status))
          fail("failed-precondition","Unbekannter Abostatus.");
        const terminal = ["canceled","incomplete_expired"];
        const cancelAt = sub.cancel_at || (sub.cancel_at_period_end ? sub.items.data[0].current_period_end : null);
        // A late event must never reopen a closed subscription, rewrite a
        // paid invoice, move a purchase lock or grant/revoke paid time.
        if (!terminal.includes(current.subscriptionStatus) &&
            (!current.subscriptionEventAt || (event.created || 0) >= current.subscriptionEventAt || terminal.includes(sub.status))) {
          tx.patch(orderPath(orderId), {subscriptionId:sub.id, subscriptionStatus:sub.status,
            subscriptionEventAt:event.created || 0, cancelAtMs:!terminal.includes(sub.status) && Number.isSafeInteger(cancelAt) ? cancelAt*1000 : null});
        }
        tx.create(eventPath,receipt);
        return { processed:true };
      });
    }
    if (event.type === "checkout.session.expired") {
      const session = checkedObject(await provider.retrieveCheckout(objectIdValue));
      if (!session.metadata?.gc_order_id) return { unmanaged: true };
      const orderId = identifier(session.metadata.gc_order_id);
      return store.transaction(async tx => {
        const seen = await tx.get(eventPath), current = await tx.get(orderPath(orderId)); if (seen) return sameEvent(seen);
        if (!current || (current.checkoutId && session.id !== current.checkoutId) || session.mode !== "subscription" || session.client_reference_id !== current.id || session.expires_at * 1000 !== current.checkoutExpiresAtMs || objectId(session.customer) !== current.customerId || session.status !== "expired" || current.subscriptionId || current.state === "paid") fail("failed-precondition", "Abgelaufener Checkout nicht eindeutig zugeordnet.");
        const release = offers ? await offers.prepareExpiry(tx, current) : () => {};
        release(); tx.patch(orderPath(orderId), { state: "expired" }); tx.create(eventPath, receipt); return { expired: true };
      });
    }
    if (event.type === "checkout.session.completed") {
      const session = checkedObject(await provider.retrieveCheckout(objectIdValue));
      if (!session.metadata?.gc_order_id) return { unmanaged: true };
      const orderId = identifier(session.metadata.gc_order_id);
      const order = await store.transaction(tx => tx.get(orderPath(orderId)));
      if (!order || order.kind !== "personal" || order.checkoutId && session.id !== order.checkoutId || !order.checkoutId && (session.mode !== "subscription" || session.client_reference_id !== order.id || session.expires_at * 1000 !== order.checkoutExpiresAtMs) || objectId(session.customer) !== order.customerId) fail("failed-precondition", "Checkout nicht zugeordnet.");
      const subscription = await provider.retrieveSubscription(identifier(objectId(session.subscription))); validateSubscription(subscription, order);
      return store.transaction(async tx => {
        const seen = await tx.get(eventPath), current = await tx.get(orderPath(orderId)); if (seen) return sameEvent(seen);
        if (current.subscriptionId && current.subscriptionId !== subscription.id) fail("failed-precondition", "Abonnementbindung widersprüchlich.");
        tx.patch(orderPath(orderId), { checkoutId: session.id, subscriptionId: subscription.id, state: current.state === "paid" ? "paid" : "subscription_bound" }); tx.create(eventPath, receipt); return { bound: true };
      });
    }
    if (!/^invoice\.(paid|payment_succeeded|payment_failed|updated|finalized|voided|marked_uncollectible)$/.test(event.type)) {
      return store.transaction(async tx => { const seen = await tx.get(eventPath); if (seen) return sameEvent(seen); tx.create(eventPath, { ...receipt, state: "ignored" }); return { ignored: true }; });
    }
    const invoice = checkedObject(await provider.retrieveInvoice(objectIdValue));
    const mappedOrderId = invoice.parent?.subscription_details?.metadata?.gc_order_id || invoice.metadata?.gc_order_id;
    if (!mappedOrderId) return { unmanaged: true };
    const orderId = identifier(mappedOrderId);
    let order = await store.transaction(tx => tx.get(orderPath(orderId)));
    if (order?.kind === "personal" && amendments) order = await amendments.recoverOrderAmendment(order);
    if (!order?.customerId) fail("failed-precondition", "Rechnung nicht zugeordnet.");
    const subscriptionId = order.kind === "personal" ? identifier(objectId(invoice.parent?.subscription_details?.subscription)) : null;
    const subscription = subscriptionId ? await provider.retrieveSubscription(subscriptionId) : null;
    if (subscription) validateSubscription(subscription, order);
    const normalized = normalizeInvoice(invoice, { ...order, orderId, subscriptionId, ...(subscription ? { subscriptionStartsAtMs: subscription.start_date * 1000 } : {}) });
    const schoolInvoiceUrl = order.kind === "school" && invoice.hosted_invoice_url ? checkedUrl(invoice.hosted_invoice_url, "invoice") : null;
    return store.transaction(async tx => {
      const seen = await tx.get(eventPath), current = await tx.get(orderPath(orderId)), previous = await tx.get("billingV2Invoices/" + invoice.id);
      if (seen) return sameEvent(seen);
      if (!current || current.customerId !== normalized.customerId || (current.subscriptionId && current.subscriptionId !== subscriptionId) || (current.kind === "school" && current.invoiceId && current.invoiceId !== invoice.id)) fail("failed-precondition", "Zahlungsbindung widersprüchlich.");
      let account, profile, deletion, grants, grant, grantId, period;
      if (current.kind === "personal" && normalized.paid) {
        grantId = key("stripe-subscription", subscriptionId);
        grant = await tx.get("billingV2Grants/" + grantId);
        if (grant && (grant.personId !== current.personId || grant.orderId !== orderId)) fail("failed-precondition", "Zugangsquelle widersprüchlich.");
        account = await tx.get("billingV2Accounts/" + current.personId); profile = await tx.get("users/" + current.personId); deletion = await tx.get("accountDeletions/" + current.personId);
        grants = await tx.find("billingV2Grants", [["personId", "==", current.personId], ["status", "==", "active"]], 51);
        if (grants.length > 50) fail("failed-precondition", "Zu viele Zugangsquellen, bitte prüfen.");
      }
      if (current.kind === "school") {
        period = await tx.get("billingV2Periods/" + current.periodId);
        if (!period || period.schoolId !== current.schoolId || period.orderId !== orderId || (period.agreedAmountMinor ?? period.amountMinor) !== normalized.total || period.startsAtMs !== current.startsAtMs || period.endsAtMs !== current.endsAtMs) fail("failed-precondition", "Schulzeitraum nicht zugeordnet.");
      }
      const settleOffer = offers ? await offers.prepareSettlement(tx, { ...current, ...(current.kind === "school" ? { offerAgreementStartMs: invoice.created * 1000 } : {}) }, normalized.paid) : () => {};
      const saved = previous?.paid || (previous && previous.paidAmount > normalized.paidAmount) ? previous : normalized;
      tx.put("billingV2Invoices/" + invoice.id, { ...saved, kind: current.kind, ownerId: current.ownerId, updatedAtMs: now() });
      if (subscriptionId || normalized.paid || current.kind === "school") tx.patch(orderPath(orderId), {
        ...(subscriptionId ? { subscriptionId } : {}), ...(normalized.paid ? { state: "paid" } : {}),
        ...(current.kind === "school" ? { invoiceId: invoice.id, ...(schoolInvoiceUrl ? { invoiceUrl: schoolInvoiceUrl } : {}) } : {})
      });
      if (current.kind === "school" && normalized.paid) tx.patch("billingV2Periods/" + current.periodId, { paymentStatus: "paid", invoiceId: invoice.id, paidAtMs: now() });
      if (current.kind === "personal" && normalized.paid) {
        const next = { personId: current.personId, scope: { kind: "personal", id: current.personId }, source: "stripe", status: "active", orderId, subscriptionId,
          paidPeriods: mergePaidPeriods([...(grant?.paidPeriods || []), normalized.period]), updatedAtMs: now() };
        tx.put("billingV2Grants/" + grantId, next);
        if (account) projectWrites(tx, current.personId, account, { ...profile, id: current.personId, role: profile?.role || "missing", emailVerified: account.emailVerified === true,
          ...(deletion ? { accountDeletionId: "deleted" } : {}) }, [...grants.filter(g => g.id !== grantId), { ...next, id: grantId }]);
      }
      settleOffer(); tx.create(eventPath, receipt); return { paid: normalized.paid, remaining: normalized.remaining };
    });
  }
  return { checkout, portal, schoolInvoice, getPersonalInvoiceDocuments, processStripeEvent, describeState };
}

module.exports = { createPaymentOperations, isPaymentReady };
