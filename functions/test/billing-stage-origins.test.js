'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const{BILLING_STAGE_CORS,isBillingStageAddress}=require('../lib/billing/stage-origins');
const{isPaymentReady}=require('../lib/billing/payments');
const{SANDBOX_ACCOUNT}=require('../lib/billing/stripe-provider');
test('canonical GradeCrew Stage and existing dedicated previews are the only billing origins',()=>{
 for(const origin of ['https://gradecrew-staging-2026.web.app','https://gradecrew-staging-2026--billing-product-uiwqa85y.web.app','https://gradecrew-staging-2026--billing-plan-01-abc.web.app']){assert.equal(BILLING_STAGE_CORS.test(origin),true);assert.equal(isBillingStageAddress(origin+'/workspace.html?account=school'),true);}
 for(const origin of ['https://gradecrew.de','https://gradecrew-staging-2026.web.app.evil.invalid','https://other.web.app','https://gradecrew-staging-2026.firebaseapp.com','http://gradecrew-staging-2026.web.app','https://gradecrew-staging-2026.web.app:8443','https://user@gradecrew-staging-2026.web.app']){assert.equal(BILLING_STAGE_CORS.test(origin),false);assert.equal(isBillingStageAddress(origin),false);}
});
test('canonical returns still require the fixed sandbox and existing server prices',()=>{
 const config={enabled:true,ready:true,accountId:SANDBOX_ACCOUNT,portalConfigurationId:'bpc_existing',personalTestClockId:'clock_existing',prices:{'personal-monthly':'price_month','personal-yearly':'price_year','school-yearly':'price_school'},returnUrl:'https://gradecrew-staging-2026.web.app/workspace.html'};
 assert.equal(isPaymentReady(config),true);assert.equal(isPaymentReady({...config,returnUrl:'https://gradecrew.de/workspace.html'}),false);assert.equal(isPaymentReady({...config,accountId:'acct_other'}),false);
});
