"""Human-maintained preview cases in the existing work_items table; no external IO."""
import hashlib
import json
import math
import uuid
from datetime import datetime
from .store import encode, digest


def timestamp(value):
    try:
        parsed = datetime.fromisoformat(value.replace('Z', '+00:00'))
        if parsed.tzinfo is None:
            raise ValueError()
        return parsed.timestamp()
    except (AttributeError, TypeError, ValueError):
        raise ValueError('Bitte einen Zeitpunkt mit Zeitzone angeben.')


def current_test(daily, stamp):
    records = [t for t in daily.get('tests', []) if t['version'] == daily.get('version')]
    if not records:
        return None
    test = max(reversed(records), key=lambda t: (timestamp(t['testedAt']), timestamp(t['at'])))
    age = timestamp(stamp) - timestamp(test['testedAt'])
    return test if 0 <= age <= 14 * 86400 else None


def text(payload, key, required=True, limit=4000):
    value = payload.get(key, '')
    if not isinstance(value, str) or len(value) > limit or (required and not value.strip()):
        raise ValueError('Bitte das Feld „' + key + '“ vollständig ausfüllen (höchstens ' + str(limit) + ' Zeichen).')
    return value.strip()


class LocalCases:
    def __init__(self, operations):
        self.ops = operations

    def create(self, payload):
        try:
            ident = str(uuid.UUID(payload.get('id', '')))
        except (ValueError, TypeError, AttributeError):
            raise ValueError('Vorgangskennung fehlt.')
        values = {k: text(payload, k, limit=160 if k in ['title', 'responsible', 'version'] else 4000)
                  for k in ['title', 'responsible', 'version', 'scope', 'next']}
        from .desk import checklist
        domain=payload.get('domainId','central')
        if domain not in self.ops.domains:raise ValueError('Unbekannter Bereich.')
        steps=checklist(payload.get('steps',[]))
        fingerprint = digest([values,domain,steps] if steps or domain!='central' else values)
        inquiry = payload.get('inquiry')
        priority = payload.get('priority', 2 if inquiry else 9)
        if inquiry is not None and inquiry not in ('mail','phone','form','other'):
            raise ValueError('Unbekannter Eingangskanal.')
        if type(priority) is not int or priority not in (1, 2, 3, 9):
            raise ValueError('Ungültige Priorität.')
        if inquiry or priority != 9:
            fingerprint = digest([fingerprint, inquiry, priority])
        with self.ops.lock, self.ops.store.lock, self.ops.store.db:
            row = self.ops.store.db.execute('SELECT value FROM work_items WHERE id=?', (ident,)).fetchone()
            if row:
                value = json.loads(row[0])
                if value.get('localFingerprint') != fingerprint:
                    raise ValueError('Diese Kennung wurde bereits mit anderen Angaben gespeichert. Bestehenden Vorgang öffnen.')
                return value
            stamp = self.ops.clock()
            value = dict(id=ident, key=ident, externalTaskId=None, title=values['title'], scope=values['scope'],
                         next=values['next'], domainId=domain, desk={'steps':steps}, topicId='local', priority=priority, revision=1,
                         ownerId='local-preview', ownerConversationId=None, localOnly=True, delivery='local',
                         environment='local', gap='', createdAt=stamp, updatedAt=stamp,
                         source={'kind': 'local_entry', 'at': stamp, 'label': 'Eigener lokaler Vorgang'},
                         localFingerprint=fingerprint,
                         daily={'responsible': values['responsible'], 'version': values['version'],
                                'state': 'open', 'cost': {'status': 'unknown'}, 'tests': []})
            if inquiry:
                value['desk']['inquiry']={'channel':inquiry,'state':'open','at':stamp}
            self.ops.store.db.execute('INSERT INTO work_items VALUES(?,?)', (ident, encode(value)))
            self.ops.store._event('work/' + ident, 'local_case_created', {'title': value['title'], 'kind': 'local_entry'})
            return value

    def update(self, payload):
        with self.ops.lock, self.ops.store.lock, self.ops.store.db:
            item = self.ops.checked(payload)
            daily = json.loads(json.dumps(item.get('daily', {'state': 'open', 'cost': {'status': 'unknown'}, 'tests': []})))
            changes = {}
            version_changed = False
            stamp = self.ops.clock()
            for k in ['responsible', 'version']:
                if k in payload:
                    value = text(payload, k, limit=160)
                    if k == 'version' and value != daily.get('version'):
                        version_changed = True
                        daily.update(state='open', result=None, activity=None, completedAt=None)
                    daily[k] = value
            for k in ['title', 'scope', 'next']:
                if k in payload:
                    changes[k] = text(payload, k, limit=160 if k == 'title' else 4000)
            if 'costStatus' in payload:
                status = payload['costStatus']
                if status not in ['unknown', 'no_costs', 'recorded']:
                    raise ValueError('Kostenstatus ungültig.')
                cost = {'status': status, 'note': text(payload, 'costNote', False, 1000), 'at': stamp}
                if status == 'recorded':
                    amount = payload.get('costAmount')
                    try:
                        if isinstance(amount, bool):
                            raise ValueError()
                        amount = float(amount)
                    except (ValueError, TypeError):
                        raise ValueError('Bitte einen gültigen Kostenbetrag angeben.')
                    if not math.isfinite(amount) or not 0 <= amount <= 1000000 or round(amount, 2) != amount:
                        raise ValueError('Kostenbetrag muss positiv oder null sein und höchstens zwei Nachkommastellen haben.')
                    cost.update(amount=amount, currency='EUR')
                daily['cost'] = cost
            if 'decisionState' in payload:
                state = payload['decisionState']
                if state not in ['none', 'open', 'decided']:
                    raise ValueError('Entscheidungsstand ungültig.')
                previous = daily.get('decision') or {}
                decision = {'state': state, 'at': stamp}
                if state != 'none':
                    decision['question'] = text(payload, 'decisionQuestion', False) or previous.get('question', '')
                    if not decision['question']:
                        raise ValueError('Welche Entscheidung wird benötigt?')
                if state == 'decided':
                    decision.update(answer=text(payload, 'decisionAnswer'), reason=text(payload, 'decisionReason'))
                if previous.get('state') in ['open', 'decided'] and decision != previous:
                    decision['previous'] = {k: v for k, v in previous.items() if k != 'previous'}
                daily['decision'] = decision
            state = 'open' if version_changed else payload.get('state', daily['state'])
            if state not in ['open', 'working', 'blocked', 'done']:
                raise ValueError('Arbeitsstand ungültig.')
            if state == 'blocked':
                daily['blocker'] = text(payload, 'blocker', False) or daily.get('blocker', '')
                if not daily['blocker']:
                    raise ValueError('Bitte den konkreten Blocker angeben.')
            if state == 'working':
                activity = text(payload, 'activity', False)
                if activity:
                    daily['activity'] = dict(text=activity, at=stamp, version=daily.get('version'), kind='local_update')
                if not daily.get('activity') or daily['activity'].get('version') != daily.get('version'):
                    raise ValueError('Bitte den tatsächlich bearbeiteten Schritt als lokale Meldung festhalten.')
            if state == 'done':
                proof = current_test(daily, stamp)
                if not proof or proof['outcome'] != 'passed':
                    raise ValueError('Ein aktueller erfolgreicher lokaler Test für genau diese Version fehlt.')
                if (daily.get('decision') or {}).get('state') == 'open' or (item.get('decision') or {}).get('state') == 'open' or (item.get('review') or {}).get('question', {}).get('state') == 'open' or (item.get('review') or {}).get('state') == 'paused':
                    raise ValueError('Offene Entscheidung, Rückfrage oder Pause zuerst klären.')
                result = text(payload, 'result', False) or (daily.get('result') or {}).get('text', '')
                if not result:
                    raise ValueError('Bitte das prüfbare lokale Ergebnis beschreiben.')
                daily.update(result={'text': result, 'testId': proof['id'], 'at': stamp, 'accepted': False}, completedAt=stamp)
            elif daily.get('state') == 'done':
                daily.update(result=None, completedAt=None)
            daily['state'] = state
            daily['updatedAt'] = stamp
            return self.ops.save(dict(item, **changes, daily=daily), 'local_case_updated',
                                 {'changes': changes, 'daily': daily, 'kind': 'local_entry'})

    def record_test(self, payload):
        with self.ops.lock, self.ops.store.lock, self.ops.store.db:
            item = self.ops.checked(payload)
            daily = json.loads(json.dumps(item.get('daily', {'state': 'open', 'cost': {'status': 'unknown'}, 'tests': []})))
            stamp = self.ops.clock()
            tested_at = text(payload, 'testedAt', limit=40)
            if timestamp(tested_at) > timestamp(stamp):
                raise ValueError('Ein Testzeitpunkt darf nicht in der Zukunft liegen.')
            outcome = payload.get('outcome')
            if outcome not in ['passed', 'failed']:
                raise ValueError('Testergebnis muss erfolgreich oder fehlgeschlagen sein.')
            if len(daily['tests']) >= 200:
                raise ValueError('200 Nachweise vorhanden. Bestand vor weiterer Erweiterung sichern.')
            report = text(payload, 'report', limit=12000)
            proof = dict(id=str(uuid.uuid4()), caseId=item['id'], version=text(payload, 'version', limit=160),
                         name=text(payload, 'name', limit=160), steps=text(payload, 'steps'), report=report,
                         reportSha256=hashlib.sha256(report.encode()).hexdigest(), testedAt=tested_at, at=stamp,
                         environment='local', outcome=outcome, kind='manual_local_test', accepted=False)
            daily['tests'].append(proof)
            current = current_test(daily, stamp)
            if current and daily['state'] == 'done' and current['id'] != (daily.get('result') or {}).get('testId'):
                daily.update(state='blocked' if current['outcome'] == 'failed' else 'open', result=None, completedAt=None)
                if current['outcome'] == 'failed':
                    daily['blocker'] = 'Lokaler Folgetest fehlgeschlagen: ' + current['name']
            return self.ops.save(dict(item, daily=daily), 'local_test_recorded', proof)
