"use strict";

// Server-only. Use an isolated staging database with a separately provisioned
// test cohort. Never import sessions, checkout links or accounts from Firebase.
const { createBillingService } = require("./application");
const { createFirestoreBillingStore } = require("./firestore-store");
const { createPilotHandler, createPaymentHandler } = require("./handlers");
const { createStripeProvider } = require("./stripe-provider");
const { createStripeWebhookVerifier, createWebhookHandler } = require("./payment-http");

function createPrivateSandbox({ db, projectId, apiKey, webhookSecret, Stripe, now }) {
  if (projectId !== "gradecrew-staging-2026" || !db?.sql || typeof db.getUser !== "function" ||
      (db.projectId && db.projectId !== projectId)) throw new TypeError("Private Testdatenbank erforderlich.");
  const verify = createStripeWebhookVerifier(webhookSecret);
  const provider = createStripeProvider({ apiKey, Stripe, privateTunnel: true });
  const service = createBillingService({
    projectId, provider, now, store: createFirestoreBillingStore(db), getIdentity: uid => db.getUser(uid)
  });
  // Only trusted server code supplies auth. The webhook receives the untouched
  // request bytes on its own route, never a browser-provided session or UID.
  return {
    pilot: createPilotHandler(service),
    payments: createPaymentHandler(service),
    webhook: createWebhookHandler({ projectId, verify, getService: () => service })
  };
}
module.exports = { createPrivateSandbox };

// Register only on the private staging server. Any browser request still passes
// through the normal cookie, origin, role and application checks. No generic
// function dispatcher or fallback to the old Cloud Run webhook is exposed.
function bindPrivateSandbox({runtime, router, express, exclusive, ...options}) {
  const {db,project,api} = runtime;
  const pilot = api.get("billingPilot"), payments = api.get("billingPayments");
  if (project !== "gradecrew-staging-2026" || pilot?.kind !== "call" || payments?.kind !== "call" ||
      pilot.config?.enforceAppCheck || payments.config?.enforceAppCheck || typeof exclusive !== "function") {
    throw new TypeError("Private Testumgebung erforderlich.");
  }
  const sandbox = createPrivateSandbox({...options, db, projectId:project});
  router.post("/internal/stripe/sandbox", (req,res,next) => {
    res.set("Cache-Control", "no-store");
    if (req.headers.origin || req.headers.cookie || req.headers.authorization || !req.is("application/json")) {
      return res.status(403).end();
    }
    next();
  }, express.raw({type:"application/json",limit:1048576,inflate:false}), (req,res) =>
    exclusive(() => sandbox.webhook({method:req.method,headers:req.headers,rawBody:req.body},res)));
  api.set("billingPilot", {...pilot,run:sandbox.pilot});
  api.set("billingPayments", {...payments,run:sandbox.payments});
}
module.exports.bindPrivateSandbox = bindPrivateSandbox;
