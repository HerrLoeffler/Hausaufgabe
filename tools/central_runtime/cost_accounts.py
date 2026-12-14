"""Optional local cost notes on existing cases; no financial authority or external IO."""
import json
import re
import uuid
from datetime import date,datetime
from zoneinfo import ZoneInfo
from .store import digest

PROVIDERS={'google-cloud':'Google Cloud','openai-api':'OpenAI-API','other':'Anderer Bereich'}
FACTS=('requested','approval','incurred','reservation')

def text(value,limit,required=True):
    if not isinstance(value,str) or len(value)>limit or (required and not value.strip()):
        raise ValueError('Kostenakte: Text fehlt oder ist zu lang.')
    return value.strip()

def money(value):
    if value is None or value=='':return None
    if not isinstance(value,str) or not re.fullmatch(r'\d{1,9}(?:[.,]\d{1,2})?',value):
        raise ValueError('Betrag als nicht negative Zahl mit höchstens zwei Nachkommastellen angeben; leer bedeutet unbekannt.')
    parts=value.replace(',','.').split('.')
    return int(parts[0])*100+int((parts[1] if len(parts)>1 else '').ljust(2,'0'))

def calendar(value,today):
    if not isinstance(value,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',value):raise ValueError('Belegdatum im Format JJJJ-MM-TT fehlt.')
    try:parsed=date.fromisoformat(value)
    except ValueError:raise ValueError('Ungültiges Belegdatum.')
    if parsed>today:raise ValueError('Kostenstand oder Belegdatum darf nicht in der Zukunft liegen.')
    return parsed

def normalize(value,clock):
    allowed={'provider','providerLabel','currency','scope','asOf','historical','reason',*FACTS,'awaitingEvidence','pending'}
    if not isinstance(value,dict) or set(value)-allowed:raise ValueError('Ungültige Kostenfelder; kein Import fremder Daten.')
    provider=value.get('provider');currency=value.get('currency')
    if provider not in PROVIDERS or currency not in ['EUR','USD']:raise ValueError('Kostenbereich und EUR oder USD auswählen.')
    today=datetime.fromisoformat(clock.replace('Z','+00:00')).astimezone(ZoneInfo('Europe/Berlin')).date()
    as_of=calendar(value.get('asOf'),today)
    if type(value.get('historical')) is not bool or type(value.get('awaitingEvidence')) is not bool:raise ValueError('Historisch und ausstehender Nachweis müssen ausdrücklich angegeben werden.')
    out=dict(provider=provider,providerLabel=text(value.get('providerLabel',''),80) if provider=='other' else PROVIDERS[provider],currency=currency,scope=text(value.get('scope'),1500),asOf=as_of.isoformat(),historical=value['historical'],reason=text(value.get('reason'),2000),awaitingEvidence=value['awaitingEvidence'],externallyEffective=False,kind='local_cost_note')
    for key in FACTS:
        fact=value.get(key)
        if not isinstance(fact,dict) or set(fact)!={'amount','reference','date'}:raise ValueError('Kostenstand benötigt Betrag, Belegkennung und Datum je Stufe.')
        minor=money(fact['amount']);reference=text(fact['reference'],160,False);raw_date=fact['date']
        if not isinstance(raw_date,str):raise ValueError('Ungültiges Datum.')
        if minor is not None or reference or raw_date:
            if not reference:raise ValueError('Auch für einen Nullbetrag Belegkennung und Datum dokumentieren.')
            at=calendar(raw_date,today)
            if at>as_of:raise ValueError('Belegdatum liegt nach dem angegebenen Meldungsstand.')
            raw_date=at.isoformat()
        out[key]={'minor':minor,'reference':reference,'date':raw_date or None}
    pending=value.get('pending')
    if not isinstance(pending,dict) or set(pending)!={'amount','note'}:raise ValueError('Ausstehender Nachweis benötigt eine eigene Einordnung.')
    out['pending']={'minor':money(pending['amount']),'note':text(pending['note'],2000,value['awaitingEvidence'])}
    if not value['awaitingEvidence'] and (out['pending']['minor'] is not None or out['pending']['note']):raise ValueError('Ungeklärten Betrag nur mit „Nachweis ausstehend“ dokumentieren.')
    return out

class CostAccounts:
    def __init__(self,operations):self.ops=operations
    def save(self,payload):
        if not isinstance(payload,dict) or set(payload)-{'id','revision','entryId','mutationId','action','entry'}:raise ValueError('Ungültige lokale Kostenanfrage.')
        try:entry_id=str(uuid.UUID(payload.get('entryId','')));mutation_id=str(uuid.UUID(payload.get('mutationId','')))
        except (ValueError,TypeError,AttributeError):raise ValueError('Kosten- oder Speicherkennung fehlt.')
        if payload.get('action') not in ['create','update']:raise ValueError('Kostenakte nur anlegen oder mit Grund bearbeiten.')
        value=normalize(payload.get('entry'),self.ops.clock());fingerprint=digest([payload['action'],entry_id,value])
        with self.ops.lock,self.ops.store.lock,self.ops.store.db:
            item=self.ops.get(payload.get('id'));entries=json.loads(json.dumps(item.get('costAccounts',[])))
            existing=next((x for x in entries if x['id']==entry_id),None)
            if existing and existing.get('lastMutationId')==mutation_id:
                if existing.get('lastPayloadHash')!=fingerprint:raise ValueError('Diese Speicherung wurde bereits mit anderen Angaben verwendet.')
                return item
            item=self.ops.checked(payload)
            if payload['action']=='create' and existing:raise ValueError('Kostenbereich bereits vorhanden. Bestehenden Eintrag bearbeiten.')
            if payload['action']=='update' and not existing:raise ValueError('Zu bearbeitender Kostenbereich fehlt.')
            if existing and any(existing[k]!=value[k] for k in ['provider','providerLabel','currency']):raise ValueError('Bereich und Währung bleiben fest. Einen neuen getrennten Kostenbereich anlegen.')
            if not existing and len(entries)>=30:raise ValueError('Höchstens30getrennte Kostenbereiche je Akte.')
            stamp=self.ops.clock();snapshot=dict(value,id=entry_id,revision=(existing or {}).get('revision',0)+1,createdAt=(existing or {}).get('createdAt',stamp),updatedAt=stamp,lastMutationId=mutation_id,lastPayloadHash=fingerprint)
            if existing:entries[entries.index(existing)]=snapshot
            else:entries.append(snapshot)
            return self.ops.save(dict(item,costAccounts=entries),'local_cost_saved',{'action':payload['action'],'entry':snapshot,'kind':'local_cost_note','externallyEffective':False})
