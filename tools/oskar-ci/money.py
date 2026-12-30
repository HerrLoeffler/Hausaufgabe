"""One campaign. Integers in micro-USD. No provider retry."""
import hashlib, json, os, urllib.request, urllib.error
MODEL='gpt-5.4-mini-2026-03-17'
PROJECT='proj_31HKapundYZhfvPMPdaVXlWn'
PRIOR=33474+32291+18023
LIMIT=30_000_000
# Internal safety charge EUR 1.50 per USD, plus an extra cent per response.
MAX_USD=LIMIT*2//3
MAX_IN=30000
MAX_OUT=5000
def cost(i,o):
    if type(i)!=int or type(o)!=int or not 1<=i<=MAX_IN or not 0<=o<=MAX_OUT:
        raise ValueError('usage')
    return (3*i+18*o+3)//4
HOLD=cost(MAX_IN,MAX_OUT)+10000

def total(s):
    if s['prior']!=PRIOR or s['limit']!=LIMIT or s['task']!='OSKAR-0b9f576c':
        raise ValueError('scope')
    ids=set()
    spent=PRIOR
    for v in s['receipts']:
        if v['request'] in ids or v['usd']!=cost(v['input'],v['output']) or v['model']!=MODEL:
            raise ValueError('receipt')
        ids.add(v['request'])
        spent+=v['usd']
    return spent

def free(s):
    if s['pending'] is not None:
        return 0
    return MAX_USD-total(s)-10000*len(s['receipts'])

def reserve(s,key,body):
    ident=hashlib.sha256(body).hexdigest()
    if len(body)>MAX_IN-3000 or free(s)<HOLD or any(x['request']==ident or x['key']==key for x in s['receipts']):
        raise ValueError('locked')
    s['pending']=dict(key=key,request=ident,hold=HOLD)
    return ident

def settle(s,res):
    if res.get('model')!=MODEL or res.get('service_tier') not in ('default',None) or not res.get('id'):
        raise ValueError('model or receipt')
    u=res['usage']
    i,o=u['input_tokens'],u['output_tokens']
    charge=cost(i,o)
    if i+o!=u['total_tokens'] or charge+10000>s['pending']['hold']:
        raise ValueError('accounting')
    s['receipts'].append(dict(**s['pending'],model=MODEL,input=i,output=o,usd=charge,
      responseHash=hashlib.sha256(res['id'].encode()).hexdigest(),status=res['status']))
    s['pending']=None

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def request(path,body=None,ident=None):
    headers={'Authorization':'Bearer '+os.environ['LAB_KEY'],'OpenAI-Project':PROJECT,
             'Content-Type':'application/json'}
    if ident:
        headers['X-Client-Request-Id']='oskar-'+ident
    req=urllib.request.Request('https://api.openai.com/v1/'+path,data=body,headers=headers)
    with urllib.request.build_opener(NoRedirect).open(req,timeout=115) as response:
        return json.load(response)

def payload(instructions,material,developer):
    schema={'type':'object','properties':{'befund':{'type':'string'},'naechsterTest':{'type':'string'},
             'urteil':{'type':'string','enum':['ok','reparieren','offen']}},
             'additionalProperties':False}
    if developer:
        schema['properties']['code']={'type':'string'}
    schema['required']=list(schema['properties'])
    body=dict(model=MODEL,store=False,service_tier='default',instructions=instructions,
       input=json.dumps(material,ensure_ascii=False,separators=(',',':')),
       reasoning={'effort':'medium' if developer else 'low'},max_output_tokens=MAX_OUT if developer else 1700,
       text={'format':dict(type='json_schema',name='labor',strict=True,schema=schema)})
    return json.dumps(body,ensure_ascii=False,separators=(',',':')).encode()
