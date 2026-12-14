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
print('rubric',rubric[:12],len(c),'criteria',q['points'],'points',q['scanMode'],'hash',h[:12])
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

