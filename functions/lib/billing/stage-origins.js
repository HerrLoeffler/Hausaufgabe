'use strict';
const {URL}=require('node:url');
// Only the explicitly agreed 2026 Stage and its dedicated billing previews.
// This does not enroll accounts or permit any production origin.
const BILLING_STAGE_CORS=/^https:\/\/gradecrew-staging-2026(?:--billing-(?:product|plan-01)-[a-z0-9]+)?\.web\.app$/;
function isBillingStageAddress(value){
 try{const u=new URL(value);return !u.username&&!u.password&&!u.port&&BILLING_STAGE_CORS.test(u.origin);}catch{return false;}
}
module.exports={BILLING_STAGE_CORS,isBillingStageAddress};
