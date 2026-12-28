"use strict";
const { HttpsError, onCall } = require("firebase-functions/v2/https");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const { REGION } = require("./constants");
const { manifest } = require("./ui-manifest.mjs");

const fail = code => { throw new HttpsError(code, "UI language release unavailable"); };
function createUiPacks({db, auth, projectId, registry = manifest}) {
  const path = "uiLanguages/current";
  const ref = db.doc(path);
  const known = (locale,version) => registry.schema === 1 && registry.packs.some(p=>p.locale===locale && p.version===version);
  function project(data = {}) {
    const activeVersions = Object.fromEntries(Object.entries(data.activeVersions || {})
      .filter(([locale,version])=>known(locale,version)));
    return {projectId,revision:data.revision || 0,activeVersions};
  }
  async function get() {
    return project(registry.packs.length ? (await ref.get()).data() : undefined);
  }
  async function set(request) {
    const uid = request.auth?.uid;
    if (!uid) fail("unauthenticated");
    const {locale,version,expectedRevision,enabled} = request.data || {};
    if (!projectId || request.data?.projectId !== projectId || !known(locale,version) ||
        typeof enabled !== "boolean" || !Number.isSafeInteger(expectedRevision) || expectedRevision<0) fail("invalid-argument");
    const identity = await auth.getUser(uid);
    const authTime = Number(request.auth.token?.auth_time)*1000;
    if (identity.disabled || !authTime || authTime < Date.parse(identity.tokensValidAfterTime || "1970-01-01")) fail("permission-denied");
    return db.runTransaction(async tx=>{
      const profile = (await tx.get(db.doc("users/"+uid))).data();
      if (profile?.role!=="admin" || (profile.status && profile.status!=="active") ||
          profile.accountDeletionId || profile.isTestAccountArchived) fail("permission-denied");
      const data = (await tx.get(ref)).data() || {};
      const current = project(data);
      const activeVersions = {...data.activeVersions};
      const previous = activeVersions[locale];
      if (enabled ? previous===version : !previous) return current;
      if (current.revision!==expectedRevision || (!enabled && previous!==version)) fail("aborted");
      if (enabled) activeVersions[locale]=version;
      else delete activeVersions[locale];
      const next = {revision:current.revision+1,activeVersions};
      tx.set(ref,next);
      tx.set(db.doc(path+"/history/"+next.revision),{
        uid,locale,version,enabled,previous:previous || null,at:FieldValue.serverTimestamp(),
      });
      return project(next);
    });
  }
  return {get,set};
}

const service = () => createUiPacks({db:getFirestore(),auth:getAuth(),projectId:process.env.GCLOUD_PROJECT});
const options = {region:REGION,timeoutSeconds:15};
module.exports = {
  createUiPacks,
  getUiPackState:onCall(options,()=>service().get()),
  setUiPackEnabled:onCall(options,request=>service().set(request)),
};
