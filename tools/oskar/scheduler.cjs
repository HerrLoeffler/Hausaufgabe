// Separate optional function. Never deployed or enabled by a manual studio release.
exports.oskarResearchNight=require('firebase-functions/v2/scheduler').onSchedule({
 schedule:'*/10 0-6 * * *',timeZone:'Europe/Berlin',region:'europe-west1',
 secrets:[secret],maxInstances:1,concurrency:1,retryCount:0,timeoutSeconds:150,memory:'512MiB'
},async ()=>{
 const owner=process.env.GRADECREW_OSKAR_NIGHT_OWNER,project=app.options.projectId||process.env.GCLOUD_PROJECT;
 if(!owner||project!=='gradecrew-staging-2026')return;
 await require('./training/night.cjs').tick({
  db,owner,project,secret,binding:require('./training/studio-service.cjs').binding,
  G:require('./training/studio-core.cjs'),runner:require('./training/runner.cjs'),
  parse:require('../../functions/lib/structured-response').parseStructuredResponse,
  refresh:require('./training/sources.cjs').refresh
 })
});
