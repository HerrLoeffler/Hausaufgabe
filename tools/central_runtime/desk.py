"""Private planning actions. No release state, execution rights or external IO."""
from datetime import date
import re
from .local_cases import text

def checklist(raw):
    if not isinstance(raw, list) or len(raw)>16 or any(not isinstance(s,str) or not s.strip() or len(s)>150 for s in raw):
        raise ValueError('Höchstens 16 kurze Schritte angeben.')
    if len(set(s.strip().lower() for s in raw)) != len(raw):
        raise ValueError('Jeden Schritt nur einmal eintragen.')
    return [dict(label=s.strip(), done=False) for s in raw]

def change(ops, data):
    with ops.lock, ops.store.lock, ops.store.db:
        if type(data.get('revision')) is not int or not isinstance(data.get('id'),str):
            raise ValueError('Stand des Vorgangs fehlt.')
        item=ops.checked(data)
        desk=item.setdefault('desk',{})
        stamp=ops.clock()
        action=data.get('action')
        record={'at':stamp,'action':action}
        if action=='plan':
            due=text(data,'due',False,10)
            if due and (not re.fullmatch(r'\d{4}-\d{2}-\d{2}',due) or date.fromisoformat(due).isoformat()!=due):
                raise ValueError('Datum prüfen.')
            priority=data.get('priority')
            if type(priority) is not int or not 1<=priority<=99:
                raise ValueError('Priorität prüfen.')
            person=text(data,'responsible',limit=160)
            item.update(next=text(data,'next',limit=2000),priority=priority)
            desk.update(responsible=person,due=due)
            if item.get('daily') is not None:
                item['daily']['responsible']=person
            record.update(responsible=person,due=due,next=item['next'],priority=priority)
        elif action=='inquiry':
            request=desk.get('inquiry')
            state=data.get('state')
            if not request or state not in ('open','waiting','closed') or state==request.get('state'):
                raise ValueError('Anderen Bearbeitungsstand für die Anfrage wählen.')
            message=text(data,'message',limit=800)
            request.update(state=state,reason=message,updatedAt=stamp)
            record.update(state=state,message=message)
        elif action=='step':
            idx=data.get('index')
            if type(idx) is not int or not 0<=idx<len(desk.get('steps',[])) or type(data.get('done')) is not bool:
                raise ValueError('Schritt nicht gefunden.')
            step=desk['steps'][idx]
            if step.get('source')=='project' or step['done']==data['done']:
                raise ValueError('Quellenstand nicht veränderbar oder Schritt bereits gespeichert.')
            step.update(done=data['done'],source='local',at=stamp,reason=text(data,'reason',limit=800))
            record.update(step)
        elif action=='add':
            label=text(data,'label',limit=150)
            steps=desk.setdefault('steps',[])
            checklist([s['label'] for s in steps]+[label])
            steps.append({'label':label,'done':False})
            record.update(label=label)
        elif action in ['raise','resolve','question','answer','note']:
            message=text(data,'message',limit=2000)
            record.update(message=message)
            if action=='raise':
                if desk.get('incident'):raise ValueError('Die bestehende Meldung zuerst klären.')
                desk['incident']=dict(at=stamp,message=message)
            if action=='resolve':
                if not desk.pop('incident',None):raise ValueError('Keine manuelle Meldung offen.')
            if action=='question':
                review=item.setdefault('review',{'state':'open'})
                if (review.get('question') or {}).get('state')=='open':
                    raise ValueError('Die bestehende Frage zuerst beantworten.')
                review['question']=dict(text=message,state='open',at=stamp,kind='local_note')
            if action=='answer':
                reason=text(data,'reason',limit=800)
                source=data.get('source')
                question={'daily':(item.get('daily') or {}).get('decision'),'review':(item.get('review') or {}).get('question'),'catalog':item.get('decision')}.get(source)
                if not question or question.get('state')!='open':raise ValueError('Diese Frage ist nicht mehr offen.')
                record.update(reason=reason,question=question.get('text') or question.get('question'))
                question.update(state='decided' if source=='daily' else 'answered',answer=message,reason=reason,answeredAt=stamp)
        elif action=='seen':
            key=text(data,'key',limit=180)
            if not re.fullmatch(r'[a-z0-9._:+-]+',key,re.I):raise ValueError('Hinweis nicht gefunden.')
            desk['seen']=key
            record.update(key=key)
        else:
            raise ValueError('Unbekannte Aktion.')
        desk['history']=(desk.get('history',[])+[record])[-40:]
        return ops.save(item,'desk_'+action,record)
