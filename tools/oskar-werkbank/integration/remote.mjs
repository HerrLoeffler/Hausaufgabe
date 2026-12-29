// The same origin, Firebase default app and session as studio/remy-reader.mjs.
// No keys, user ids or auth tokens in URLs or local storage handled by this page.
const stage='gradecrew-staging-2026';
let connection;
async function connect() {
  if (location.origin!=='https://'+stage+'.web.app') throw Error('Nur im Staging-Labor verfügbar.');
  const [{initializeApp},{getAuth,onAuthStateChanged},{getFunctions,httpsCallable},{firebaseConfig}]=await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/12.4.0/firebase-functions.js'),
    import('../../firebase-config.js')
  ]);
  if (firebaseConfig.projectId!==stage) throw Error('Falsche Testumgebung.');
  const app=initializeApp(firebaseConfig), auth=getAuth(app);
  const remote=httpsCallable(getFunctions(app,'europe-west1'),'remyMehrfeld30Review',{timeout:25000});
  await auth.authStateReady();
  const uid=auth.currentUser?.uid;
  if (!uid) throw Error('Bitte zuerst im Aufgabenlabor anmelden.');
  let current=true;
  const valid=()=>current && auth.currentUser?.uid===uid;
  onAuthStateChanged(auth,user=>{
    if (user?.uid!==uid) {current=false; location.reload()}
  },()=>{current=false; location.replace('/remy-labor/studio/')});
  return async request=>{
    if (!valid()) throw Error('Konto gewechselt.');
    const reply=await remote({action:'oskarWerkbank',request});
    if (!valid()) throw Error('Konto gewechselt.');
    return reply.data;
  };
}

export async function execute(request) {
  connection??=connect();
  const call=await connection;
  return call(request);
}
