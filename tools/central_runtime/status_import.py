"""Explicit, previewed status-file imports into the existing local case store. No file/network IO."""
import json
import re
import uuid
from .store import digest, encode
from .local_cases import timestamp

STAGES={'local':['local_checked'],'test':['test_deployed','test_tried'],'public':['public']}
ID=re.compile(r'[a-z0-9][a-z0-9._-]{0,79}')


def keys(value, allowed, required):
    if not isinstance(value,dict) or set(value)-set(allowed) or set(required)-set(value):
        raise ValueError('Statusdatei: fehlende oder nicht erlaubte Felder. Eingabevertrag verwenden.')


def string(value, limit=200, empty=False):
    if not isinstance(value,str) or len(value)>limit or (not empty and not value.strip()):
        raise ValueError('Statusdatei: Text fehlt oder ist zu lang.')
    return value.strip()


def identifier(value):
    if not isinstance(value,str) or not ID.fullmatch(value):
        raise ValueError('Quellen-/Vorgangskennungen nur als kleine Buchstaben, Ziffern, Punkt, Bindestrich oder Unterstrich.')
    return value


def pairs(values):
    result={}
    for key,value in values:
        if key in result:raise ValueError('Doppelter JSON-Feldname: '+key)
        result[key]=value
    return result


def env_conflicts(a,b):
    result=[]
    for x in a['environments']:
        y=next((v for v in b['environments'] if (v['kind'],v['target'])==(x['kind'],x['target'])),None)
        if not y:continue
        left={s['stage']:s['status'] for s in x['stages'] if s['status']!='unknown'}
        right={s['stage']:s['status'] for s in y['stages'] if s['status']!='unknown'}
        if x['version']!=y['version'] or any(right[k]!=v for k,v in left.items() if k in right):
            result.append(x['kind']+':'+x['target'])
    return result


class StatusImport:
    def __init__(self,operations):self.ops=operations

    def parse(self,text):
        if not isinstance(text,str) or not text.strip() or len(text.encode('utf-8'))>48000:
            raise ValueError('Bitte eine JSON-Statusdatei mit höchstens48000 UTF8-Bytes auswählen.')
        try:doc=json.loads(text,object_pairs_hook=pairs,parse_constant=lambda x:(_ for _ in ()).throw(ValueError('Ungültige JSON-Zahl')))
        except (json.JSONDecodeError,UnicodeError):raise ValueError('Die ausgewählte Datei ist kein gültiges JSON.')
        keys(doc,['schemaVersion','sourceId','sourceLabel','capturedAt','fictional','records'],['schemaVersion','sourceId','sourceLabel','capturedAt','fictional','records'])
        if type(doc['schemaVersion']) is not int or doc['schemaVersion']!=1 or type(doc['fictional']) is not bool:raise ValueError('schemaVersion1 und fictional true/false sind erforderlich.')
        identifier(doc['sourceId']);string(doc['sourceLabel'],100)
        captured=timestamp(doc['capturedAt'])
        if captured>timestamp(self.ops.clock()):raise ValueError('Quellenzeit darf nicht in der Zukunft liegen.')
        if not isinstance(doc['records'],list) or not 1<=len(doc['records'])<=50:raise ValueError('Statusdatei benötigt1bis50Vorgänge.')
        seen=set()
        for record in doc['records']:
            keys(record,['key','caseId','title','domainId','responsible','next','work','environments'],['key','title','next','environments'])
            key=identifier(record['key'])
            if key in seen:raise ValueError('Doppelte Vorgangskennung in der Statusdatei.')
            seen.add(key);string(record['title'],160);string(record['next'],2000)
            if 'caseId' in record:
                try:record['caseId']=str(uuid.UUID(record['caseId']))
                except (TypeError,ValueError,AttributeError):raise ValueError('caseId muss eine vorhandene Vorgangs-UUID sein.')
            if record.get('domainId','central') not in self.ops.domains:raise ValueError('Unbekannter Bereich in Statusdatei.')
            if 'responsible' in record:string(record['responsible'],100)
            if 'work' in record:
                w=record['work'];keys(w,['state','at','summary'],['state','at','summary']);string(w['summary'],2000)
                if w['state'] not in ['open','working','blocked','done'] or timestamp(w['at'])>captured:raise ValueError('Arbeitsstand oder Arbeitszeit ungültig.')
            if not isinstance(record['environments'],list) or len(record['environments'])>12:raise ValueError('Höchstens12Umgebungen je Vorgang.')
            targets=set()
            for env in record['environments']:
                keys(env,['kind','target','version','observedAt','stages'],['kind','target','version','observedAt','stages'])
                kind=env['kind'];target=identifier(env['target']);string(env['version'],160)
                if kind not in STAGES or (kind,target) in targets:raise ValueError('Umgebung ungültig oder doppelt.')
                targets.add((kind,target));observed=timestamp(env['observedAt'])
                if observed>captured:raise ValueError('Umgebungsstand liegt nach der Quellenzeit.')
                if not isinstance(env['stages'],list) or len(env['stages'])>len(STAGES[kind]):raise ValueError('Ungültige Nachweisstufen.')
                stages=set()
                for stage in env['stages']:
                    keys(stage,['stage','status','at','evidence'],['stage','status'])
                    if stage['stage'] not in STAGES[kind] or stage['stage'] in stages:raise ValueError('Nachweisstufe passt nicht zur Umgebung oder ist doppelt.')
                    stages.add(stage['stage'])
                    if stage['status'] not in ['unknown','passed','failed','withdrawn']:raise ValueError('Unbekannter Nachweisstatus.')
                    if stage['status']=='unknown':
                        if set(stage)!=set(['stage','status']):raise ValueError('Unbekannter Status enthält keinen positiven Nachweis.')
                    else:
                        if 'at' not in stage or 'evidence' not in stage or timestamp(stage['at'])>observed:raise ValueError('Nachweiszeit fehlt oder liegt nach dem Umgebungsstand.')
                        evidence=stage['evidence'];keys(evidence,['reference','summary','steps'],['reference','summary']);string(evidence['reference'],200);string(evidence['summary'],2000)
                        if 'steps' in evidence:string(evidence['steps'],2000)
        return doc

    def preview(self,payload):
        with self.ops.lock,self.ops.store.lock:
            return {k:v for k,v in self._plan(payload).items() if k!='_plans'}

    def _plan(self,payload):
        doc=self.parse(payload.get('text'));bindings=payload.get('bindings') or {}
        if not isinstance(bindings,dict) or set(bindings)-{r['key'] for r in doc['records']}:raise ValueError('Ungültige lokale Zuordnung.')
        items=self.ops.items();by_id={t['id']:t for t in items};bound={}
        for task in items:
            for k,feed in task.get('statusImports',{}).items():bound[k]=task['id']
            for hold in task.get('statusHolds',[]):bound[hold['bindingKey']]=task['id']
        entries=[];plans=[]
        for record in doc['records']:
            key=doc['sourceId']+':'+record['key'];choice=bindings.get(record['key']);case_id=record.get('caseId');reasons=[];notes=[]
            if choice and choice!='new':
                if choice not in by_id:raise ValueError('Gewählter Zielvorgang fehlt.')
                if case_id and case_id!=choice:raise ValueError('Dateizuordnung und Auswahl widersprechen sich.')
                case_id=choice
            if key in bound:
                if case_id and case_id!=bound[key]:reasons.append('Diese Quellenkennung ist bereits an einen anderen Vorgang gebunden. Keine automatische Neuzuordnung.')
                case_id=bound[key]
            elif case_id and case_id not in by_id:reasons.append('Die angegebene caseId existiert hier nicht. Keine neue Kopie anlegen.')
            if not case_id:
                similar=[t for t in items if t['title'].strip().casefold()==record['title'].strip().casefold()]
                if similar and choice!='new':reasons.append('Gleichnamiger Vorgang vorhanden. Ziel bewusst auswählen oder neuen Vorgang ausdrücklich wählen.')
                case_id=str(uuid.uuid5(uuid.NAMESPACE_URL,'gradecrew-status:'+key))
            task=by_id.get(case_id);record_hash=digest({k:v for k,v in record.items() if k!='caseId'})
            incoming={'sourceId':doc['sourceId'],'key':record['key'],'sourceLabel':doc['sourceLabel'],'capturedAt':doc['capturedAt'],'fictional':doc['fictional'],'recordHash':record_hash,'record':record}
            current=task and task.get('statusImports',{}).get(key);hold_reasons=[]
            if current:
                if record_hash==current['recordHash'] and timestamp(doc['capturedAt'])==timestamp(current['capturedAt']):action='unchanged'
                else:
                    action='update'
                    if timestamp(doc['capturedAt'])<timestamp(current['capturedAt']):hold_reasons.append('Ältere Quellenzeit als der bereits übernommene Stand.')
                    elif record_hash!=current['recordHash'] and timestamp(doc['capturedAt'])==timestamp(current['capturedAt']):hold_reasons.append('Gleiche Quellenzeit, aber geänderter Inhalt.')
            else:action='update' if task else 'create'
            if task and action!='unchanged':
                for other_key,other in task.get('statusImports',{}).items():
                    if other_key!=key and env_conflicts(record,other['record']):hold_reasons.append('Widerspruch zu anderer Statusquelle für dieselbe Umgebung oder Version.')
                if len(task.get('statusImports',{}))>=20 and key not in task.get('statusImports',{}):reasons.append('20Quellenbindungen vorhanden; vor weiterer Erweiterung Bestand prüfen.')
            hold_id=str(uuid.uuid5(uuid.NAMESPACE_URL,'gradecrew-status-hold:'+key+':'+digest(incoming)))
            existing_hold=next((h for h in (task or {}).get('statusHolds',[]) if h['id']==hold_id),None)
            if existing_hold:action='unchanged';notes.append('Dieser Vorbehalt ist bereits im Vorgang dokumentiert.')
            elif hold_reasons:
                action='hold'
                if len((task or {}).get('statusHolds',[]))>=50:reasons.append('50Vorbehalte vorhanden; Bestand vor weiterer Erweiterung prüfen.')
            if task and task.get('next')!=record['next']:notes.append('Eigener nächster Schritt bleibt erhalten; Quellschritt wird getrennt angezeigt.')
            stale=any(timestamp(self.ops.clock())-timestamp(s['at'])>14*86400 for e in record['environments'] for s in e['stages'] if s['status']!='unknown')
            if stale:notes.append('Mindestens ein Nachweis ist älter als14Tage; keine aktuelle positive Qualifizierung.')
            if doc['fictional']:notes.append('Fiktiver Beispieldatensatz; keine echte Projektfreigabe.')
            entry={'key':record['key'],'bindingKey':key,'caseId':case_id,'title':record['title'],'existingTitle':task and task['title'],'revision':task and task['revision'],'action':'blocked' if reasons else action,'reasons':reasons+hold_reasons,'notes':notes,'sourceNext':record['next'],'record':record}
            entries.append(entry);plans.append({'entry':entry,'incoming':incoming,'holdId':hold_id})
        plan_hash=digest([digest(doc),bindings,entries])
        return {'sourceId':doc['sourceId'],'sourceLabel':doc['sourceLabel'],'capturedAt':doc['capturedAt'],'fictional':doc['fictional'],'documentHash':digest(doc),'planHash':plan_hash,'canApply':not any(e['action']=='blocked' for e in entries),'entries':entries,'_plans':plans}

    def apply(self,payload):
        if payload.get('confirm') is not True:raise ValueError('Übernahme bewusst bestätigen.')
        with self.ops.lock,self.ops.store.lock,self.ops.store.db:
            plan=self._plan(payload)
            if payload.get('planHash')!=plan['planHash']:raise ValueError('Datei oder Vorgangsstand seit Vorschau geändert. Vorschau erneut prüfen; eigene Änderungen bleiben erhalten.')
            if not plan['canApply']:raise ValueError('Offene Zuordnung zuerst klären; es wurde nichts übernommen.')
            for p in plan['_plans']:
                e=p['entry'];incoming=p['incoming'];action=e['action'];ident=e['caseId'];stamp=self.ops.clock()
                if action=='unchanged':continue
                if action=='create':
                    value=dict(id=ident,key=ident,externalTaskId=None,title=e['title'],scope='Aus bewusst ausgewählter Statusdatei; Meldung ist keine unabhängige Freigabe.',next=e['sourceNext'],domainId=e['record'].get('domainId','central'),topicId='status-file',priority=9,revision=1,ownerId='local-preview',ownerConversationId=None,localOnly=True,delivery='local',environment='local',gap='',createdAt=stamp,updatedAt=stamp,source={'kind':'selected_status_file','at':incoming['capturedAt'],'label':incoming['sourceLabel']},daily={'state':'open','cost':{'status':'unknown'},'tests':[]})
                    self.ops.store.db.execute('INSERT INTO work_items VALUES(?,?)',(ident,encode(value)));self.ops.store._event('work/'+ident,'local_case_created',{'kind':'selected_status_file','title':e['title']})
                item=self.ops.get(ident)
                if action=='hold':
                    holds=list(item.get('statusHolds',[]));holds.append({'id':p['holdId'],'state':'open','bindingKey':e['bindingKey'],'incoming':incoming,'reason':' '.join(e['reasons']),'at':stamp})
                    self.ops.save(dict(item,statusHolds=holds),'local_status_held',{'bindingKey':e['bindingKey'],'reason':' '.join(e['reasons']),'incoming':incoming})
                else:
                    feeds=dict(item.get('statusImports',{}));feeds[e['bindingKey']]=dict(incoming,importedAt=stamp)
                    self.ops.save(dict(item,statusImports=feeds),'local_status_imported',{'bindingKey':e['bindingKey'],'incoming':incoming,'documentHash':plan['documentHash']})
            return {k:v for k,v in plan.items() if k!='_plans'}

    def resolve(self,payload):
        reason=string(payload.get('reason'),1000);action=payload.get('action')
        if action not in ['keep_current','accept_incoming']:raise ValueError('Vorbehalt bewusst beibehalten oder Quellstand wählen.')
        with self.ops.lock,self.ops.store.lock,self.ops.store.db:
            item=self.ops.checked(payload);holds=json.loads(json.dumps(item.get('statusHolds',[])));hold=next((h for h in holds if h['id']==payload.get('holdId') and h['state']=='open'),None)
            if not hold:raise ValueError('Offener Vorbehalt nicht gefunden. Neu laden.')
            stamp=self.ops.clock();resolution={'action':action,'reason':reason,'at':stamp};hold.update(state='resolved',resolution=resolution);changes={'statusHolds':holds}
            if action=='accept_incoming':
                incoming=hold['incoming'];feeds=dict(item.get('statusImports',{}));feeds[hold['bindingKey']]=dict(incoming,importedAt=stamp);choices=dict(item.get('statusChoices',{}))
                for env in incoming['record']['environments']:choices[env['kind']+':'+env['target']]={'bindingKey':hold['bindingKey'],'recordHash':incoming['recordHash'],'reason':reason,'at':stamp}
                changes.update(statusImports=feeds,statusChoices=choices)
            return self.ops.save(dict(item,**changes),'local_status_resolved',{'holdId':hold['id'],'resolution':resolution,'incoming':hold['incoming']})
