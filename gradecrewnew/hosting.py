"""GC-DESIGN-05. Transfer a reviewed static snapshot into the dedicated test site only."""
import gzip, hashlib, json, re, sys, time, urllib.parse
from pathlib import Path

PROJECT = 'gradecrew-staging-2026'
ROOT = 'projects/' + PROJECT + '/sites/'
SRC, DST = ROOT + PROJECT, ROOT + 'gradecrewnew'
BASE = SRC + '/versions/5b58d3998a9038f4'
API = 'https://firebasehosting.googleapis.com/v1beta1/'
FILES = {'/index.html','/workspace.html','/secure-student.html','/new/account.css','/new/account.js','/new/schule.webp'}
def sha(data):
    return hashlib.sha256(data).hexdigest()
def digest(value):
    return sha(json.dumps(value,sort_keys=True,separators=(',',':')).encode())
def check(ok,why):
    if not ok:
        raise RuntimeError(why)
def norm(path):
    if path.startswith('sites/'):
        return 'projects/'+PROJECT+'/'+path
    return path.replace('projects/840345136563/', 'projects/'+PROJECT+'/',1)
def record(key,value):
    with Path('gc-'+key+'.json').open('x') as out:
        json.dump(value,out)
def read(key):
    return json.loads(Path('gc-'+key+'.json').read_text())
def api(path,method='GET',body=None,params=None):
    binary=isinstance(body,bytes)
    if binary:
        url=urllib.parse.urlsplit(path)
        check(url.scheme=='https' and url.netloc=='upload-firebasehosting.googleapis.com' and method=='POST','unexpected blob destination')
        args={'data':body,'headers':{'Content-Type':'application/octet-stream'}}
    else:
        write=path.startswith(DST+'/')
        check(write or (method=='GET' and (path==DST or path==BASE or path==BASE+'/files' or path==SRC+'/channels/live' or
              re.fullmatch(r'projects/(840345136563|gradecrew-staging-2026)/operations/[a-zA-Z0-9_=-]+',path))),'out of scope')
        args={'json':body} if body is not None else {}
    r=session.request(method,path if binary else API+path,params=params,timeout=60,allow_redirects=False,**args)
    if not 200<=r.status_code<300:
        print(method,'upload' if binary else path,r.status_code)
        if not binary:
            try: print(r.json()['error']['status'],r.json()['error']['message'][:160])
            except (KeyError,ValueError): pass
        raise RuntimeError('Hosting request not confirmed')
    return {} if binary else r.json()
def inventory(v,status):
    check(v==BASE or re.fullmatch(DST+'/versions/[a-f0-9]{16}',v),'unexpected version')
    info=api(v)
    check(norm(info['name'])==v and info['status']==status,'unexpected status')
    check(digest(info['config'])=='2483e5d9c2e4aeeb83b2f789247dd69c2ff93f588df205964b9c50b741998c9a','hosting config changed')
    files={}; query={'pageSize':1000}
    for _ in range(5):
        d=api(v+'/files',params=query)
        for f in d.get('files',[]):
            check(f['path'] not in files,'duplicate path')
            files[f['path']]=f['hash']
        if not d.get('nextPageToken'): return files
        query['pageToken']=d['nextPageToken']
    raise RuntimeError('too many pages')
def current():
    releases=api(DST+'/releases',params={'pageSize':1}).get('releases',[])
    return norm(releases[0]['version']['name']).split('/')[-1] if releases else 'empty'
def guard(prev,extra=''):
    check(norm(api(DST)['name'])==DST,'incorrect project')
    initial=current()
    print('Destination gradecrewnew',initial,flush=True)
    check(initial==prev,'destination moved')
    d=api(DST+'/versions',params={'pageSize':100})
    check(not d.get('nextPageToken'),'review versions')
    for row in d.get('versions',[]):
        if row['status']=='CREATED' or prev=='empty':
            check(norm(row['name'])==extra,'unreviewed parallel version')
def public(pinned):
    import requests
    for p,h in pinned.items():
        url='https://gradecrewnew.web.app'+('/' if p=='/index.html' else p)
        for attempt in range(4):
            r=requests.get(url,timeout=30,allow_redirects=False,headers={'Cache-Control':'no-cache'})
            if r.status_code==200 and sha(r.content)==h:break
            if attempt==3: raise RuntimeError('public mismatch '+p)
            time.sleep(3)
    print('HTTPS verified',len(pinned),'files')
def run(mode):
    global session
    m=json.loads(Path('manifest.json').read_text())
    check(re.fullmatch('[a-f0-9]{40}',m['commit']) and re.fullmatch('empty|[a-f0-9]{16}',m['prev']),'invalid revision')
    check(set(m['hashes'])==FILES,'unexpected paths')
    payload={p:Path(p[1:]).read_bytes() for p in FILES}
    check({p:sha(b) for p,b in payload.items()}==m['hashes'],'build changed')
    blobs={p:gzip.compress(b,compresslevel=9,mtime=0) for p,b in payload.items()}
    delta={p:sha(b) for p,b in blobs.items()}
    print('GC-DESIGN-05',m['commit'],len(blobs),'files',flush=True)
    if mode=='offline': return
    check(mode in ['check','prepare','release','verify'],'invalid mode')
    import google.auth
    from google.auth.transport.requests import AuthorizedSession
    credentials,_=google.auth.default(scopes=['https://www.googleapis.com/auth/cloud-platform'])
    session=AuthorizedSession(credentials)
    src=norm(api(SRC+'/channels/live')['release']['version']['name'])
    print('Current source',src,'pinned',BASE.split('/')[-1])
    old=inventory(BASE,'FINALIZED')
    check(len(old)==850 and digest(old)=='cb7b3093d9dd96e71a198312207a28459488d2fc71eaeb2a182a632ddaa38398','source changed')
    target={**old,**delta}
    check(len(target)==853 and sum(old.get(k)!=v for k,v in target.items())==6,'unexpected diff')
    print('850 source files verified, target',digest(target),flush=True)
    if mode in ['check','prepare']:
        guard(m['prev'])
        if mode=='check':return
        record('intent',dict(commit=m['commit'],base=BASE,previous=m['prev'],target=digest(target)))
        op=api(DST+'/versions:clone','POST',{'sourceVersion':BASE,'finalize':False})
        record('clone',op['name'])
        for _ in range(25):
            if op.get('done'):break
            time.sleep(1.5)
            op=api(op['name'])
        check(op.get('done') and not op.get('error'),'clone not confirmed')
        v=norm((op['response'].get('version') or op['response'])['name'])
        check(re.fullmatch(DST+'/versions/[0-9a-f]{16}',v),'incorrect clone destination')
        record('version',v)
        print('Cloned',v,flush=True)
        check(inventory(v,'CREATED')==old,'clone changed')
        upload=api(v+':populateFiles','POST',{'files':delta})
        for h in sorted(set(upload.get('uploadRequiredHashes',[]))):
            blob={sha(b):b for b in blobs.values()}[h]
            u=urllib.parse.urlsplit(upload['uploadUrl'])
            api(u._replace(path=u.path.rstrip('/')+'/'+h).geturl(),'POST',blob)
        check(inventory(v,'CREATED')==target,'unexpected pre-release diff')
        guard(m['prev'],v)
        record('prepared',v)
        print('Prepared',v)
        return
    v=read('prepared')
    check(digest(target)==read('intent')['target'] and read('intent')['commit']==m['commit'],'mismatched intent')
    if mode=='release':
        guard(m['prev'],v)
        check(inventory(v,'CREATED')==target,'candidate changed')
        record('finalize-intent',v)
        api(v,'PATCH',{'status':'FINALIZED'},{'updateMask':'status'})
        check(inventory(v,'FINALIZED')==target,'final diff mismatch')
        guard(m['prev'],v)
        record('release-intent',v)
        r=api(DST+'/channels/live/releases','POST',{'message':'GC-DESIGN-05 / '+m['commit']},{'versionName':v})
        check(norm(r['version']['name'])==v and norm(r['name']).startswith(DST+'/channels/live/releases/'),'release mismatch')
        record('released',r['name'])
        print('Released',r['name'],v,flush=True)
    check(current()==v.split('/')[-1] and inventory(v,'FINALIZED')==target,'published inventory differs')
    public(m['hashes'])
    print('Verified',v,'853 files, 847 preserved, only gradecrewnew published')
if __name__=='__main__':
    run(sys.argv[1] if len(sys.argv)>1 else 'check')
