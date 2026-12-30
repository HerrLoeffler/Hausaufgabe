"""One-shot Firebase Hosting overlay for GradeCrew Staging only. No account or role changes."""
import base64,gzip,hashlib,json,pathlib,re,subprocess,sys,time,urllib.request,urllib.parse,urllib.error
project='gradecrew-staging-2026'
site='projects/'+project+'/sites/'+project
channel=site+'/channels/live'
base=site+'/versions/da8235d1109ae73f'
release=channel+'/releases/1797267655146000'
api='https://firebasehosting.googleapis.com/v1beta1/'
pinned={'/secure-student.js': '5c20df97a426ec9de09fdaac78cd8e4b151354f2106164a86b0e2ff335809e08', '/wilma/secure-student.js': '39dec1f04a1e8ca60b5e0aac2ef7f549c5a4511ba2f5ad2cb0f416c6af6f18a9', '/scan/essay-camera.mjs': '296c3dbe6230bb821e11b5a00f4cae1e710017bdf86717a6f60f98792435c573', '/scan/phone-entry.mjs': 'e88bb7eacb944ab1d7a626959282aeb5a631a3be1a947f5ebda9dd55ef25c7f2'}
payload={} # packed by build script
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda x:sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def check(test,msg):
    if not test:raise RuntimeError(msg)
def qualified(name):
    if name.startswith('sites/'):name='projects/'+project+'/'+name
    check(re.fullmatch(site+'/versions/[a-f0-9]{16}',name),'wrong project or version')
    return name
def request(path,method='GET',data=None,query=None):
    binary=isinstance(data,bytes)
    if binary:
        u=urllib.parse.urlsplit(path)
        check(u.scheme=='https' and u.netloc=='upload-firebasehosting.googleapis.com','unexpected upload destination')
    else:
        check(path.startswith(site+'/') or re.fullmatch('projects/840345136563/operations/[a-zA-Z0-9_=-]+',path),'unexpected resource')
    url=path if binary else api+path
    if query:url+='?'+urllib.parse.urlencode(query)
    body=data if binary or data is None else json.dumps(data).encode()
    req=urllib.request.Request(url,method=method,data=body,headers={'Authorization':'Bearer '+token,'Content-Type':'application/octet-stream' if binary else 'application/json'})
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args):return None
    try:
        with urllib.request.build_opener(NoRedirect).open(req,timeout=40) as res:
            b=res.read()
            return {} if binary else json.loads(b or b'{}')
    except urllib.error.HTTPError as e:raise RuntimeError(method+' HTTP '+str(e.code)) from None
def current(v,r):
    a=request(channel)['release']
    if qualified(a['version']['name'])!=v or a['name']!=r:raise RuntimeError('live changed: '+qualified(a['version']['name'])+' '+a['name'])
def inventory(v,status):
    info=request(qualified(v))
    check(info['status']==status and qualified(info['name'])==v,'unexpected version state')
    check(digest(info['config'])=='2483e5d9c2e4aeeb83b2f789247dd69c2ff93f588df205964b9c50b741998c9a','hosting config changed')
    files={};q={'pageSize':1000}
    for _ in range(5):
        d=request(v+'/files',query=q)
        for f in d.get('files',[]):
            check(f['path'] not in files,'duplicate path')
            files[f['path']]=f['hash']
        if not d.get('nextPageToken'):return files
        q['pageToken']=d['nextPageToken']
    raise RuntimeError('excessive file pages')
# Verified non-live preview channel releases on 14 Dec, immutable and disjoint.
reviewed_previews={
 ('34fabf8027e61fd2','2026-12-14T16:39:39.534306Z'),
 ('571350bffde41983','2026-12-14T16:36:12.349016Z')
}
def guard(extra=None):
    current(base,release)
    q={'pageSize':100,'fields':'versions(name,status,createTime),nextPageToken'}
    seen=False
    for _ in range(15):
        d=request(site+'/versions',query=q)
        for row in d['versions']:
            v=qualified(row['name'])
            seen|=v==base
            if row['status']=='CREATED' or row['createTime']>'2026-12-14T17:00:55.146Z':
                if row['status']=='FINALIZED' and (v.split('/')[-1],row['createTime']) in reviewed_previews:continue
                print('version audit',v.split('/')[-1],row['status'],row['createTime'])
                check(v==extra or (row['status']=='CREATED' and (v.split('/')[-1],row['createTime']) in
                    [('2174ec7a772de81b','2026-12-09T08:30:50.536953Z'),('a0bba909b6612d8d','2026-12-09T01:16:42.270942Z')]),'concurrent or unreviewed deployment')
        if not d.get('nextPageToken'):break
        q['pageToken']=d['nextPageToken']
    else:raise RuntimeError('excessive version count')
    check(seen,'missing baseline')
    current(base,release)
def public(path,want):
    req=urllib.request.Request('https://'+project+'.web.app'+path,headers={'Accept-Encoding':'identity','Cache-Control':'no-cache'})
    with urllib.request.urlopen(req,timeout=25) as res:
        data=res.read(100000)
        if res.headers.get('Content-Encoding')=='gzip':data=gzip.decompress(data)
        check(res.url==req.full_url and sha(data)==want,'public mismatch '+path)
def run(mode):
    global token
    files={k:base64.b64decode(v,validate=True) for k,v in payload.items()}
    check({k:sha(gzip.decompress(b)) for k,b in files.items()}==pinned,'wrong build')
    if mode=='offline':print('Four pinned files verified');return
    check(mode in ['check','prepare','release','verify'],'invalid mode')
    token=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
    folder=pathlib.Path.home()/'.gc-iphone-61a6'
    def record(name,value):
        with (folder/name).open('x') as out:json.dump(value,out)
    old=inventory(base,'FINALIZED')
    check(len(old)==832 and digest(old)=='80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90','base mismatch')
    target={**old,**{k:sha(b) for k,b in files.items()}}
    check(len(target)==833 and sum(old.get(k)!=v for k,v in target.items())==4,'unexpected diff')
    if mode in ['check','prepare']:
        guard()
        for path,h in {'/secure-student.js': '18cf9d2210559b3701337cf75005c2ab4a68d1205c25860cfce7015a4cdaada9', '/wilma/secure-student.js': '4513d9c0d00fde3693dbecb19bf63a6c6594b14c6f5a490d19e19c094c9286ed', '/scan/essay-camera.mjs': 'd3e693dfa9c686c8ead928cc7e65003ae924699eb31b6849d9cd05077fc892c8', '/scan/scan-ui.mjs': '9c0e08170543b434b471a800b4a5e8b1667bf11033cab1d4ba66fe87771a1e33'}.items():public(path,h)
        print('Staging confirmed',base,832,'paths, configuration and source verified')
        if mode=='check':return
        folder.mkdir(mode=0o700)
        record('intent',{'project':project,'base':base,'release':release,'target':digest(target)})
        op=request(site+'/versions:clone','POST',{'sourceVersion':base,'finalize':False})
        record('clone',op['name'])
        for _ in range(15):
            if op.get('done'):break
            time.sleep(1.5);op=request(op['name'])
        check(op.get('done') and not op.get('error'),'clone unconfirmed')
        v=qualified((op['response'].get('version') or op['response'])['name'])
        check(v!=base and inventory(v,'CREATED')==old,'clone differs')
        record('version',v)
        p=request(v+':populateFiles','POST',{'files':{k:target[k] for k in files}})
        for h in set(p.get('uploadRequiredHashes',[])):
            blob={sha(b):b for b in files.values()}[h]
            u=urllib.parse.urlsplit(p['uploadUrl'])
            request(u._replace(path=u.path.rstrip('/')+'/'+h).geturl(),'POST',blob)
        check(inventory(v,'CREATED')==target,'prepared diff mismatch')
        guard(v);record('prepared',v);print('Prepared only:',v,digest(target));return
    v=qualified(json.loads((folder/'prepared').read_text()))
    if mode=='release':
        guard(v)
        check(inventory(v,'CREATED')==target,'unexpected staged files')
        record('finalize-intent',v)
        request(v,'PATCH',{'status':'FINALIZED'},{'updateMask':'status'})
        check(inventory(v,'FINALIZED')==target,'final diff mismatch')
        guard(v);record('release-intent',v)
        r=request(channel+'/releases','POST',{'message':'iPhone scan 61a6e88b · four files'},{'versionName':v})
        check(qualified(r['version']['name'])==v and r['name'].startswith(channel+'/releases/'),'release mismatch')
        record('released',r['name']);print('Released:',r['name'],v)
    r=json.loads((folder/'released').read_text())
    current(v,r);check(inventory(v,'FINALIZED')==target,'published files differ')
    for k,h in pinned.items():public(k,h)
    current(v,r);print('Verified',r,v,'833 files, 829 preserved, four public hashes match')
if __name__=='__main__':run(sys.argv[1] if len(sys.argv)>1 else 'check')
