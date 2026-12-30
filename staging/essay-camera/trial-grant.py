"""Verify the synthetic essay by pinned rubric and owner policy. No changes to existing tests, policies or counters."""
import json,re,sys,time
import operator_trial as op
from operator_trial import P,api,check,sha
Q=sys.argv[2]
check(sha(Q.encode())=='d11802c9a81d5ec98a2ac0ce8217351726d3234a4ba40e7537102ed41a26ccf7','quiz')
base='https://firestore.googleapis.com/v1/projects/'+P+'/databases/(default)/documents/'
def decode(v):
    k,t=next(iter(v.items()))
    if k=='mapValue':return {a:decode(b) for a,b in t.get('fields',{}).items()}
    if k=='arrayValue':return [decode(b) for b in t.get('values',[])]
    if k=='integerValue':return int(t)
    if k=='doubleValue' and float(t).is_integer():return int(t)
    return t
def fields(doc):return {k:decode(v) for k,v in doc['fields'].items()} if doc else {}
def get(path):return fields(api(base+path,optional=True))
def digest(v):return sha(json.dumps(v,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode())
mode=sys.argv[1]
op.auth()
root='quizzes/'+Q
quiz=get(root)
check(quiz and quiz.get('ownerId') and not quiz.get('isDeleted') and not quiz.get('rightsHold'),'quiz unavailable')
rows=api(base+root+'/questions?pageSize=2')
check(len(rows['documents'])==1 and not rows.get('nextPageToken'),'task count')
doc=rows['documents'][0]
qid=doc['name'].split('/')[-1]
q={**fields(doc),'id':qid}
c=q['essayRubric']['criteria']
rubric=digest([[a[k] for k in ('group','title','description','points')] for a in c])
h=digest({k:q[k] for k in 'id type text points answerFormat essayRubric scanMode richBlocks parentId parentContextHash parentGroup reviewCriteria reviewCriteriaContract'.split() if k in q})
policy=get('scanPolicies/'+Q)
ok=policy.get('enabled') is True and policy.get('ownerId')==quiz['ownerId'] and policy.get('version')==1 and policy.get('quizId')==Q and {'questionId':qid,'sourceHash':h} in policy['bindings']
private='_wilmaPilotPrivate/'
grant=private+'essay-trial-'+Q
known=get(grant)
print('published',quiz.get('published'),'start',quiz.get('startMode'),'policy',ok,'grant',known.get('enabled'))
print('rubric',rubric[:12],len(c),'criteria',q['points'],'points',q['scanMode'],'hash',h)
for prefix in ['scan-test-','essay-review-']:
    d=get(private+prefix+Q)
    print(prefix,d.get('started',0),'ceiling',d.get('maxMicros',0))
    if mode=='enable':check(not d,'prior usage')
check(rubric=='228cb32e6bf09898189e6c234d559e33177959064e79ba3914e3ab167da036a7','rubric mismatch')
check(q['points']==27 and q['type']=='text' and q['scanMode']=='extend' and q['answerFormat']=='essay','wrong question')
if mode=='enable':
    check(not known and ok and not quiz.get('ended') and quiz.get('published') and quiz.get('startMode')=='student','draft or mismatched grant')
    check(all(op.have(n+'-verified') for n in op.services),'service check')
    op.validate()
    expiry=1797893999000
    check(time.time()*1000<expiry,'expired')
    obj={'ownerId':quiz['ownerId'],'quizId':Q,'questionId':qid,'sourceHash':h,'enabled':True,'syntheticOnly':True,'expiresAt':expiry}
    values={k:({'booleanValue':v} if isinstance(v,bool) else {'integerValue':str(v)} if isinstance(v,int) else {'stringValue':v}) for k,v in obj.items()}
    op.record('grant-intent',{'hash':h,'expiresAt':expiry})
    reply=api(base+private[:-1]+'?documentId=essay-trial-'+Q,'POST',{'fields':values})
    check(fields(reply)==obj==get(grant),'grant not confirmed')
    op.record('grant-verified',{'hash':h,'expiresAt':expiry})
    print('verified',h[:12],expiry)

# Atomic operator path for the one known synthetic staging draft. No user login or credentials are provisioned.
if mode=='publish-fixture':
    check(not known and not policy and not quiz.get('published') and not quiz.get('ended'),'existing publication')
    check(quiz.get('startMode')=='student' and quiz.get('solutionReleaseMode')=='exam_after_end' and quiz.get('totalPoints')==27 and not quiz.get('timeLimitMinutes'),'settings')
    check(h.startswith('aa6eaec7f791') and h==sys.argv[3],'unreviewed source')
    check(all(op.have(n+'-verified') for n in op.services),'service check')
    op.validate()
    now=int(time.time()*1000)
    expiry=1797893999000
    check(now<expiry,'expired')
    db=base[:-1]
    trans=api(db+':beginTransaction','POST',{'options':{'readWrite':{}}})['transaction']
    import urllib.parse
    arg='?transaction='+urllib.parse.quote(trans,safe='')
    def read(path):return api(base+path+arg,optional=True)
    metadata=read(root)
    check(fields(metadata)==quiz and read(root+'/questions/'+qid)==doc,'draft changed')
    uid=quiz['ownerId']
    owner=fields(read('users/'+uid))
    check(owner.get('role') in ('admin','teacher') and owner.get('status','active')=='active' and not read('accountDeletions/'+uid),'owner not active')
    for prefix in ['scan-test-','essay-review-']:check(not read(private+prefix+Q),'previous trial')
    for sub in ['submissions','attempts','questions']:
        docs=api(base+root+'/'+sub+arg+'&pageSize=2')
        check(not docs.get('nextPageToken') and docs.get('documents',[])==([doc] if sub=='questions' else []),'nonempty or changed draft')
    def typed(v):
        if v is None:return {'nullValue':None}
        if isinstance(v,bool):return {'booleanValue':v}
        if isinstance(v,int):return {'integerValue':str(v)}
        if isinstance(v,str):return {'stringValue':v}
        if isinstance(v,list):return {'arrayValue':{'values':[typed(i) for i in v]}}
        return {'mapValue':{'fields':{k:typed(w) for k,w in v.items()}}}
    def write(path,data,stamps=(),update=False):
        result={'update':{'name':db.split('/v1/')[1]+'/'+path,'fields':typed(data)['mapValue']['fields']},
          'currentDocument':{'updateTime':metadata['updateTime']} if update else {'exists':False}}
        if stamps:result['updateTransforms']=[{'fieldPath':key,'setToServerValue':'REQUEST_TIME'} for key in stamps]
        if update:result['updateMask']={'fieldPaths':list(data)}
        return result
    access={'ownerId':uid,'quizId':Q,'questionId':qid,'sourceHash':h,'enabled':True,'syntheticOnly':True,'expiresAt':expiry}
    binding={'version':1,'quizId':Q,'ownerId':uid,'enabled':True,'revision':1,'bindings':[{'questionId':qid,'sourceHash':h}]}
    patch={'published':True,'ended':False,'sessionState':'open','sessionRunId':None,'sessionStartedAt':None}
    writes=[write(grant,access),write('scanPolicies/'+Q,binding,['updatedAt']),write(root,patch,['updatedAt','publishedAt'],True)]
    op.record('fixture-intent',{'hash':h,'expiresAt':expiry})
    receipt=api(db+':commit','POST',{'transaction':trans,'writes':writes})
    check(len(receipt['writeResults'])==3,'transaction receipt')
    result=get(root)
    check(get(grant)==access and all(result.get(k)==v for k,v in patch.items()) and result.get('publishedAt'),'publication')
    actual=get('scanPolicies/'+Q)
    check(all(actual[k]==v for k,v in binding.items()) and get(root+'/questions/'+qid)==fields(doc),'binding')
    op.record('fixture-verified',{'hash':h,'time':receipt['commitTime']})
    print('published fixture',receipt['commitTime'],h[:12])
