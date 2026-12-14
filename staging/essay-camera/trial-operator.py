"""GradeCrew essay trial: source-only, one-shot staging changes. No credentials in journal."""
import hashlib,json,os,pathlib,subprocess,sys,time,urllib.request as http,urllib.parse as url,urllib.error as err
P='gradecrew-staging-2026'
L='projects/'+P+'/locations/europe-west1'
C='https://cloudfunctions.googleapis.com/v2/'
R='https://run.googleapis.com/v2/'
B='https://cloudbuild.googleapis.com/v1/'
F=C+L+'/functions'
A=pathlib.Path
sha=lambda data:hashlib.sha256(data).hexdigest()
digest=lambda d:sha(json.dumps(d,sort_keys=True,separators=(',',':')).encode())
def check(x,msg):
    if not x:raise RuntimeError(msg)
os.umask(0o077)
def record(k,v):
    with A(k+'.json').open('x') as out:json.dump(v,out)
def load(k):return json.loads(A(k+'.json').read_text())
def have(k):return A(k+'.json').exists()
check(sha(A('manifest.json').read_bytes())=='71a66d3bf43be79ed01f408132e7a69fcb14d06fec466af2ee50c8c8ecc7480d','manifest')
m=load('manifest')
services=m['services']
for n,d in services.items():check(sha(A(n+'.zip').read_bytes())==d['candidate'],'bundle')
class NoRedirect(http.HTTPRedirectHandler):
    def redirect_request(self,*args):return None
def api(u,method='GET',data=None,raw=False,optional=False):
    parsed=url.urlsplit(u)
    put=method=='PUT'
    check(parsed.scheme=='https' and parsed.netloc in (['storage.googleapis.com'] if put else [s+'.googleapis.com' for s in ['cloudfunctions','run','cloudbuild','storage','firebasehosting','firestore']]),'endpoint')
    headers={'Content-Type':'application/zip'} if put else {'Authorization':'Bearer '+token,'Content-Type':'application/json'}
    req=http.Request(u,method=method,headers=headers,data=data if put or data is None else json.dumps(data).encode())
    try:
        with http.build_opener(NoRedirect).open(req,timeout=60) as res:
            b=res.read()
            if put:return res.headers
            return b if raw else json.loads(b or b'{}')
    except err.HTTPError as e:
        if e.code==404 and optional:return None
        raise RuntimeError(method+' '+parsed.netloc+' HTTP '+str(e.code)) from None
def idle():
    for q,key in [(C+L+'/operations?pageSize=100&fields=operations(done)','operations'),(B+L+'/builds?pageSize=50&fields=builds(status)','builds')]:
        rows=api(q).get(key,[])
        active=[r for r in rows if (not r.get('done'))] if key=='operations' else [r for r in rows if r.get('status') in ('WORKING','PENDING','QUEUED')]
        print('active',key,len(active))
        check(not active,'busy')
def inspect(n,want=None):
    f=api(F+'/'+n)
    sc,bc=f['serviceConfig'],f['buildConfig']
    ss=bc['source']['storageSource']
    check(f['name']==L+'/functions/'+n and f['environment']=='GEN_2' and bc['entryPoint']==n and f['state']=='ACTIVE','function '+n)
    check(ss['bucket']=='gcf-v2-sources-840345136563-europe-west1' and ss['object']==n+'/function-source.zip' and str(ss['generation']).isdigit(),'source')
    src=api('https://storage.googleapis.com/storage/v1/b/'+ss['bucket']+'/o/'+url.quote(ss['object'],safe='')+'?alt=media&generation='+str(ss['generation']),raw=True)
    check(sc['service']==L+'/services/'+n.lower(),'service')
    s=api(R+sc['service'])
    rev=sc['revision']
    traffic=[(t.get('revision','').split('/')[-1],t['percent']) for t in s.get('trafficStatuses',[]) if t.get('percent')]
    check(not s.get('reconciling') and s['latestReadyRevision'].split('/')[-1]==rev==s['latestCreatedRevision'].split('/')[-1] and traffic==[(rev,100)],'traffic '+n)
    h=sha(src)
    print(rev,h[:12],'100%')
    if want:check(h==want,'source mismatch '+n)
    cfg={k:f.get(k) for k in ('labels','eventTrigger','kmsKeyName','environment')}
    if 'eventFilters' in (cfg['eventTrigger'] or {}):
        e=cfg['eventTrigger']
        cfg['eventTrigger']={**e,'eventFilters':sorted(e['eventFilters'],key=digest)}
    cfg['service']={k:v for k,v in sc.items() if k!='revision'}
    cfg['build']={k:v for k,v in bc.items() if k not in ('build','source','sourceProvenance')}
    cfg['iam']=api(R+sc['service']+':getIamPolicy')
    return dict(revision=rev,source=h,config=digest(cfg),updated=f['updateTime'],build=bc['build']),src
def validate():
    for n,h in m['dependencies'].items():inspect(n,h)
    for n,d in services.items():
        check(not have(n+'-intent') or have(n+'-verified'),'pending '+n)
        check(not have(n+'-restore-intent'),'restore '+n)
        info,_=inspect(n,d['candidate' if have(n+'-verified') else 'base'])
        if have(n+'-verified'):check(info==load(n+'-verified'),'drift')
    idle()
def verify(n,restore=False):
    k=n+('-restore' if restore else '')
    op=load(k+'-operation')
    check(op.startswith(L+'/operations/'),'operation')
    for _ in range(40):
        a=api(C+op)
        if a.get('done'):
            check(not a.get('error'),'operation failed '+str(a.get('error',{}).get('code')))
            break
        time.sleep(8)
    else:raise RuntimeError('monitor '+k)
    pre=load(k+'-intent')
    post,_=inspect(n,services[n]['base' if restore else 'candidate'])
    check(post['config']==pre['config'] and post['revision']!=pre['revision'] and post['build']!=pre['build'],'drift after build')
    check(post['build'].startswith((L+'/builds/','projects/840345136563/locations/europe-west1/builds/')),'unexpected build location')
    b=api(B+post['build']+'?fields=status,options(machineType),finishTime,startTime')
    check(b['status']=='SUCCESS' and b.get('options',{}).get('machineType') in (None,'E2_STANDARD_2','UNSPECIFIED'),'build')
    record(k+'-verified',post)
    print('verified',k,b['startTime'],b['finishTime'])
def publish(n,restore=False):
    k=n+('-restore' if restore else '')
    check(n in services and not have(k+'-intent') and not have(k+'-upload') and not have(k+'-operation'),'prior action')
    if not restore:validate()
    else:idle()
    pre,old=inspect(n,services[n]['candidate' if restore else 'base'])
    if restore:check(pre==load(n+'-verified'),'restore baseline')
    else:
        with A(n+'.original.zip').open('xb') as f:f.write(old)
    data=A(n+('.original' if restore else '')+'.zip').read_bytes()
    check(sha(data)==services[n]['base' if restore else 'candidate'],'archive')
    record(k+'-upload',sha(data))
    up=api(F+':generateUploadUrl','POST',{'environment':'GEN_2'})
    ss=up['storageSource']
    check(ss['bucket']=='gcf-v2-uploads-840345136563.europe-west1.cloudfunctions.appspot.com' and ss['object'],'upload destination')
    hdr=api(up['uploadUrl'],'PUT',data)
    ss['generation']=hdr.get('x-goog-generation') or ss.get('generation')
    check(str(ss['generation']).isdigit() and hdr.get('etag','').strip('"')==hashlib.md5(data).hexdigest(),'upload verification')
    idle()
    check(inspect(n)[0]==pre,'concurrent change')
    record(k+'-intent',pre)
    op=api(F+'/'+n+'?updateMask=buildConfig.source','PATCH',{'name':L+'/functions/'+n,'buildConfig':{'source':{'storageSource':ss}}})
    record(k+'-operation',op['name'])
    print('operation',op['name'].split('/')[-1])
    verify(n,restore)
def auth():
    global token
    token=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='offline':print('package OK');sys.exit()
    auth()
    if mode=='status':
        for n in [*services,*m['dependencies']]:inspect(n)
        idle()
    elif mode=='validate':validate()
    elif mode in ('publish','restore','verify','verify-restore') and sys.argv[2] in services:
        (verify if mode.startswith('verify') else publish)(sys.argv[2],mode.endswith('restore'))
    else:raise ValueError('mode')

