"""Independent acceptance oracles. Only inputs cross the sandbox boundary."""
import json, random
from copy import deepcopy

GATES = ['fach','blind','remy','emmi','undo','resume','touch','keyboard','submission','wilma','human']
TASKS = {
 'schueler': 'Schüleransicht aus einem internen Datensatz. Gib NUR {id,seed,revision,prompt,data} zurück. Entferne in data rekursiv auch in Arrays Schlüssel solution, answer, alternative, partial, wrong, rubric, checks, score, correct, expected, teacher, points, exampleId, sceneId, __proto__, constructor, prototype (ohne Beachtung der Großschreibung). Andere Werte und Schlüssel unverändert, auch target und max. Nur nichtleere Strings id/revision/prompt, Integer seed>=0 und data als Objekt (kein Array) zulässig, sonst null.',
 'bewertung': 'Prüfe die Ergebnisse eines Bewertungsadapters. Input {revision,submitted,checks:{solution,alternative,partial,wrong,blank}}. Nur identische nichtleere String-Revisionen. Erwartung 2,2,1,0,0 als exakte Zahlen. Einzelnes oder mehrfaches null ist manuell zu prüfen. Fehlender Wert, falsche Zahl, Typfehler, leere Revision oder Abweichung hat immer Vorrang. Gib genau einen String zurück: block, manual oder pass.',
 'versionen': 'Revisionsfeste Bearbeitung mit Rücknahme. Input {draft:{revision,prompt,data},events:[...]}. History startet mit draft. Event {op:"edit",base,revision,prompt,data} nur übernehmen bei base===aktuelle Revision, neuer noch nie verwendeter nichtleerer String-Revision, nichtleerem String prompt und data als Objekt (kein Array). Merke jede jemals gültig verwendete Revision. Bei {op:"undo",base} nur bei aktueller base und Vorgänger einen Schritt zurück. Ungültige Events ignorieren. Gib nur {revision,prompt,data} des aktuellen Stands ohne Zusatzfelder zurück. Keine Änderungen an Eingaben.',
 'abgabe': 'Offline-Wiederanlauf und idempotente Abgabe. Input {revision,events:[{op,revision,seq,answer}]} in Empfangsreihenfolge. Akzeptiere nur save oder submit mit exakt passender Revision, Integer seq>=0 strikt größer als bisher (Start -1) und vorhandenem answer (null zulässig). Erste gültige Abgabe friert den Stand ein. Ungültige und verspätete Nachrichten ignorieren. Gib exakt {seq,answer,submitted} zurück. Start -1,null,false.',
 'neuheit': 'Vergleiche {candidate,known:[...]} über die drei Pflichtstrings action, skill, evidence. Normalisiere Leerraum (trim und Folgen auf ein Leerzeichen), Unicode NFC und Kleinbuchstaben. Prüfe nur diese Felder. Fehlend, leer, nicht String beim Kandidaten ergibt "block". Unvollständige Altbestände ignorieren. Gleiche drei Felder trotz anderem Fach, Thema oder Grafik ergeben "variant". Sonst "review", niemals Freigabe.',
 'reparatur': 'Entscheidung über Nacharbeit. Input {revision,issue,history:[{revision,issue,passed}],pending,manual}. pending !== false sperrt als "hold". Dann manual !== false ergibt "human". Dann issue===null ergibt "review". Sonst zähle exakt passed===false mit gleichem issue in der gesamten Historie über Revisionen hinweg, pro nichtleerem String revision nur einmal. Mindestens zwei verschiedene solche Revisionen ergeben "change", sonst "repair". Leere oder ungültige History-Einträge ignorieren.',
 'uebergabe': 'Übernahme in den Editor. Input {source,restored}. Beide müssen Objekte mit den Pflichtfeldern id,revision,prompt,data,action,rubric,assets sein. id,revision,prompt,action sind nichtleere Strings, data und rubric sind nichtleere Objekte (keine Arrays), assets ist Array. Vergleiche diese sieben Felder rekursiv typgenau, unabhängig von Objektschlüsselreihenfolge, Arrays geordnet. Zusätzliche Felder nur auf oberster Ebene ignorieren. Gib true bei vollständiger Gleichheit, sonst false. Keine stillen Umwandlungen.',
 'freigabe': 'Entscheidungsvorlage ohne Veröffentlichung. Input {revision,evidence:[{gate,revision,passed,receipt}]}. Für jede der folgenden Stationen gilt nur der letzte Eintrag der aktuellen Revision. Er muss passed===true und nichtleeren String receipt haben. Andere Revisionen ignorieren. Fehlende oder ungültige Stationen als Array in fester Reihenfolge zurückgeben: '+','.join(GATES)+'. Bei ungültiger oder leerer Stringrevision alle Stationen melden. Auch [] ist nur eine Prüfliste.'
}

def cases(name, rows, salt=42):
    rng = random.Random(salt)
    result = []
    def test(value, expected):
        result.append((deepcopy(value),deepcopy(expected)))
    for i,r in enumerate(rows):
        rev=r['revision']
        old='alt-'+str(rng.randrange(10**8))
        data=r['data']
        if name=='schueler':
            exp={k:r[k] for k in ('id','seed','revision','prompt','data')}
            exp['data']={k:v for k,v in data.items() if k not in ('exampleId','sceneId')}
            test(r,exp)
            hidden={'x':[{'a':i,'SoluTion':1,'teacher':{},'constructor':0},[{'ANSWER':4}]]}
            test(dict(r,data=dict(data,**hidden)),dict(exp,data=dict(exp['data'],x=[{'a':i},[{}]])))
            test(dict(r,**{rng.choice(['seed','id','revision','prompt','data']):None}),None)
        elif name=='bewertung':
            obj=dict(revision=rev,submitted=rev,checks=r['checks'])
            test(obj,'manual' if None in r['checks'].values() else 'pass')
            test(dict(obj,submitted=old),'block')
            test(dict(obj,checks=dict(r['checks'],partial=True)),'block')
            test(dict(obj,checks=dict(r['checks'],solution=None)),'manual')
            test(dict(obj,checks={'wrong':0}),'block')
        elif name=='versionen':
            d=dict(revision=rev,prompt=r['prompt'],data=data)
            new=dict(revision=old,prompt='Überarbeitung '+str(i),data={'n':i})
            e=dict(new,op='edit',base=rev)
            undo=dict(op='undo',base=old)
            for ev,want in [([e],new),([e,undo,e],d),([dict(e,base=old)],d),([dict(e,prompt=' ')],d),([e,dict(undo,base=rev)],new),([None,e,dict(e,base=old,revision=old+'b',data=[])],new)]:
                test(dict(draft=d,events=ev),want)
        elif name=='abgabe':
            a=dict(op='save',revision=rev,seq=i,answer=r['answer'])
            b=dict(a,seq=i+1,op='submit',answer=None)
            for events,seq,answer,done in [([a,b,a,dict(a,seq=i+2)],i+1,None,True),([a,dict(b,seq=i)],i,a['answer'],False),([dict(a,revision=old),None,dict(b,seq=True)],-1,None,False),([a,dict(b,op='skip'),{'op':'submit','revision':rev,'seq':900}],i,a['answer'],False)]:
                test(dict(revision=rev,events=events),dict(seq=seq,answer=answer,submitted=done))
        elif name=='neuheit':
            x=dict(action=r['action'],skill='Größe prüfen',evidence='Beleg '+str(i))
            known=[None,{'skill':1},x]
            test(dict(candidate=dict(x,skill=' GRÖSSE prüfen ',theme='x'),known=known),'review')
            test(dict(candidate=dict(x,skill=' Größe  prüfen ',theme='x'),known=known),'variant')
            test(dict(candidate=dict(x,evidence='Übertragung'),known=known),'review')
            test(dict(candidate=dict(x,action='  '),known=known),'block')
        elif name=='reparatur':
            x=dict(revision=rev,issue=r['id'],passed=False)
            o=dict(revision=rev,issue=r['id'],history=[x,x,None,dict(x,revision=old,passed=True)],pending=False,manual=False)
            test(o,'repair')
            test(dict(o,history=[x,dict(x,revision=old)]),'change')
            test(dict(o,issue=None),'review')
            test(dict(o,pending=True,manual=True),'hold')
            test(dict(o,manual=True),'human')
        elif name=='uebergabe':
            x=dict(id=r['id'],revision=rev,prompt=r['prompt'],data=data,action=r['action'],rubric=r['checks'],assets=[i,0,'a'])
            test(dict(source=x,restored=dict(x,data=dict(reversed(list(data.items()))),ui='ok')),True)
            test(dict(source=x,restored=dict(x,assets=list(reversed(x['assets'])))),False)
            test(dict(source=x,restored=dict(x,action='dropdown')),False)
            test(dict(source=x,restored=dict(x,rubric=dict(r['checks'],partial=True))),False)
            test(dict(source=x,restored=None),False)
        elif name=='freigabe':
            ev=[dict(gate=g,revision=rev,passed=True,receipt='test-'+old+g) for g in GATES]
            test(dict(revision=rev,evidence=ev),[])
            ix=rng.randrange(len(ev))
            test(dict(revision=rev,evidence=ev+[dict(ev[ix],passed=False),dict(ev[ix],revision=old)]),[GATES[ix]])
            test(dict(revision=rev,evidence=ev[:-2]+[dict(ev[-1],receipt=' ')]),GATES[-2:])
            test(dict(revision=' ',evidence=ev),GATES)
        else:
            raise ValueError(name)
    # Independent malformed and held-out examples, never included in the developer prompt.
    for bad in [None,{},[],False]:
        test(bad,dict(schueler=None,bewertung='block',versionen=None,abgabe=None,neuheit='block',reparatur='hold',uebergabe=False,freigabe=GATES)[name])
    rng.shuffle(result)
    return result
