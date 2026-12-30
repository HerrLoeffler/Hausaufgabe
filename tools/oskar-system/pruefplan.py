"""Controller-only acceptance examples. Only the contract and candidate inputs leave this side.

First 200 cases preserve the input order. The variant includes the seed because
multiple instances in the workshop share the same family revision. All workflow
events in these probes are synthetic. They never serve as operational receipts.
"""
from collections import Counter
from copy import deepcopy
from random import Random


_COMMON = (
    "inspect(input) gibt nur einen String zurück. input ist Objekt mit variant={id,seed,revision} "
    "und den unten genannten Pflichtfeldern. id und revision sind Texte, seed ist nichtnegative "
    "sichere Ganzzahl. Jeder Text ist String, nach trim nicht leer. Objekte sind keine Arrays. "
    "Gleichheit von JSON rekursiv typgenau, Objektschlüssel ungeordnet, Arrays geordnet. "
    "Fehlende oder ungültige Daten ergeben immer 'invalid' vor allen Fachregeln. "
    "Nicht genannte Zusatzfelder in input ignorieren. Keine Freigabe. "
)


def _module(title, goal, contract):
    return dict(title=title, goal=goal, contract=_COMMON + contract)


MODULE = {
    "uebernahme": _module(
        "Remy übernimmt den Entwurf",
        "Zeige den ersten Verlust beim Erstellen, auch wenn Punkte oder Bild nur teilweise übernommen wurden.",
        "source und restored sind Objekte mit den Texten action,prompt,language, den nichtleeren Objekten "
        "data,rubric und dem Array assets. Gib den ersten unterschiedlichen Feldnamen in dieser Reihenfolge "
        "zurück, sonst 'intact'. Vergleiche nur diese Felder, darin alle Daten."),
    "revision": _module(
        "Änderungen und Rücknahme",
        "Verhindere, dass Emmi nach einer Textänderung die alte Bewertung vererbt oder beim Rückgängigmachen etwas verliert.",
        "base,edit,undo sind Objekte mit Texten revision,prompt,rule und nichtleerem Objekt data. "
        "base.revision ungleich variant.revision ergibt 'stale'. Geänderte prompt oder data bei gleicher "
        "revision ODER gleicher rule wie base ergibt 'recheck' (rule bezeichnet den Prüfbeleg). "
        "Danach ergibt jede Abweichung von undo zu base in diesen vier Feldern 'lost', sonst 'restored'."),
    "nachweise": _module(
        "Widersprüche in Belegen",
        "Entdecke widersprechende und mehrfach verwendete Belege. Ein positives Votum darf einen Gegenbeleg nicht verdrängen.",
        "required ist nichtleeres Array verschiedener Texte. evidence ist Array von Objekten mit variant "
        "(gleiche Struktur), Texten gate,receipt und Boolean passed. Nur aktuelle Variante und verlangte gates "
        "zählen. Derselbe receipt für verschiedene gates ergibt 'collision', sonst irgendein false 'failed', "
        "sonst fehlendes gate 'missing', sonst 'covered'. Reihenfolge egal."),
    "denkhandlung": _module(
        "Was belegt die Antwort?",
        "Prüfe, ob die Interaktion eine Fehlstrategie von einer guten Leistung trennt oder ein einfacherer Weg reicht.",
        "action ist Text. withAction und withoutAction enthalten je good,bad als nichtleere Arrays von "
        "beobachtbaren JSON-Antworten (null unzulässig). Überschneiden sich good und bad in withAction "
        "mindestens einmal, gib 'ambiguous'. Sonst bei Überschneidung in withoutAction 'necessary', "
        "sonst 'simplify'. Keine semantische Deutung."),
    "fundus": _module(
        "Bekannte und verworfene Wege",
        "Unterscheide bekannte Bedienwege, frühere Sackgassen, fachlichen Transfer und offene Lücken.",
        "candidate ist Objekt mit Texten action,evidence,subject. known ist Array gleichartiger Objekte "
        "mit zusätzlichem Boolean rejected. Vergleiche Texte nach NFC, trim, Leerraumfolgen zu einem Leerzeichen "
        "und toLowerCase. Nur gleiche action und evidence zählen. Bei gleichem subject hat ein verworfener "
        "Treffer 'rejected' Vorrang vor 'known', dann 'transfer' für Treffer in anderen Fächern, sonst 'gap'."),
    "wiederanlauf": _module(
        "Nach Abbruch weiterarbeiten",
        "Vermeide Datenverlust beim Gerätewechsel und Vermischung verschiedener Lernender oder Bewertungsfassungen.",
        "student,attempt,rule sind Texte. local und remote sind Objekte mit variant, denselben drei "
        "Textfeldern, seq (nichtnegative sichere Ganzzahl) und answer (JSON, auch null). Falls eines der "
        "beiden Objekte in variant,student,attempt oder rule vom Hauptobjekt abweicht, gib 'isolate'. "
        "Sonst höhere seq gewinnt ('local' oder 'remote'), bei gleicher seq und gleicher answer 'synced', "
        "bei gleicher seq und anderer Antwort 'conflict'."),
    "niveau": _module(
        "Niveau und Testeignung",
        "Trenne fachlichen Anspruch, Leselast und Hilfen. Zeige den ersten Grund für eine ungeeignete Prüfung.",
        "prompt ist Text. min,max,difficulty,readingLimit,reading sind positive sichere Ganzzahlen, min<=max. "
        "mode ist 'exam' oder 'practice', hints ist Boolean. Im exam mit hints gib 'assisted'. "
        "Sonst bei reading>readingLimit 'language', dann bei difficulty<min 'easy', bei difficulty>max 'hard', "
        "sonst 'within'. Werte stammen aus Einschätzungen, keine Sprachmessung simulieren."),
    "korrektur": _module(
        "Unabhängige Wilma-Kontrolle",
        "Erkenne Abweichungen für Teilpunkte, Alternativen und offene Antworten, auch bei pauschaler Zustimmung.",
        "max ist positive endliche Zahl. first und second sind Objekte mit Text reviewer, variant und Objekt scores. "
        "scores enthält solution,alternative,partial,wrong,blank jeweils endliche Zahl in [0,max] oder null. "
        "Bei anderer Variante als input 'stale', dann bei gleichem reviewer 'dependent'. Widerspruch "
        "zwischen zwei Zahlen oder zur Regel ergibt 'mismatch'. Regel für bekannte Werte in obiger Folge "
        "max,max,strikt zwischen 0 und max,0,0. Sonst irgendein null 'manual', sonst 'consistent'."),
    "abgabe": _module(
        "Eine Abgabe pro Versuch",
        "Trenne erneute Übermittlung, Änderung derselben Abgabe und fremde Versuche unabhängig vom Transportweg.",
        "incoming ist Objekt mit variant, Texten student,attempt und answer (beliebiges JSON, auch null). "
        "stored ist Array derartiger Objekte. Abweichende incoming.variant gegenüber input ergibt 'stale'. "
        "Berücksichtige nur gleiche student und attempt wie incoming. Bei abweichender variant oder answer "
        "eines solchen Treffers 'conflict', sonst bei Treffer 'duplicate', ohne Treffer 'new'."),
    "anpassung": _module(
        "Folgen einer Anpassung",
        "Finde nach Sprach-, Bild-, Werte- oder Punkteänderungen alle abhängigen Teile, die erneut geprüft werden müssen.",
        "action ist Text. dependencies ist Objekt mit Textschlüsseln und Arrays von Texten als Werten "
        "(gerichtete Kanten vom geänderten zum abhängigen Feld, auch Zyklen). changed ist nichtleeres "
        "Array von Texten, checked ist Array von Texten. Gib alle direkt oder transitiv von changed erreichbaren "
        "Felder einschließlich changed abzüglich checked eindeutig nach JS-Standardsortierung als JSON.stringify "
        "des Arrays zurück. Unbekannte Knoten haben keine Folgekanten."),
    "bedienung": _module(
        "Gleiche Bedienwege",
        "Prüfe, ob dieselbe Denkhandlung auf kleinen Geräten mit Touch und Tastatur ohne Farb- oder Zeitdruck möglich ist.",
        "required ist nichtleeres Array von Texten, touch und keyboard sind Arrays von Texten. "
        "small,colorOnly,timed sind Booleans. Gib die erste Hürde in folgender Reihenfolge zurück "
        "small=false 'screen', colorOnly=true 'color', timed=true 'speed', fehlt mindestens eine erforderliche "
        "Aktion in touch 'touch', in keyboard 'keyboard', sonst 'equivalent'. Texte exakt vergleichen."),
    "reparatur": _module(
        "Kleinste sichere Reparatur",
        "Bewahre den Kontrollfall, beende zwei gescheiterte Eingriffe und halte offene Befunde für spätere Runden fest.",
        "issue ist Text, pending und control sind Booleans, history ein Array von Objekten mit Texten "
        "issue,revision und Boolean passed. Bei pending 'hold'. Für dasselbe issue nur unterschiedliche "
        "revision mit mindestens einem passed=false zählen, auch ältere Fassungen. Ab zwei 'park'. "
        "Sonst falls control=false 'rollback', sonst 'repair'."),
}


def _probes(module, row, rng):
    v = {k: row[k] for k in ("id", "seed", "revision")}
    token = str(rng.getrandbits(52))
    other = dict(v, seed=v["seed"] + 1)
    old = dict(v, revision="alt-" + token)
    a, act, prompt = row["answer"], row["action"], row["prompt"]
    data, checks = row["data"], row["checks"]
    if module == "uebernahme":
        s = dict(action=act, prompt=prompt, language="de", data=data, rubric=checks, assets=[token, 0])
        b = dict(source=s, restored=dict(s, data=dict(reversed(list(data.items())))))
        yield b, "intact"
        for key, changed in dict(action="vereinfacht", prompt=prompt+"?", language="es",
                                 data=dict(data, scale=[token]), rubric=dict(checks, partial=True),
                                 assets=[0, token]).items():
            yield dict(b, restored=dict(s, **{key: changed})), key
        yield dict(b, restored=dict(s, rubric=[])), "invalid"
    elif module == "revision":
        base = dict(revision=v["revision"], prompt=prompt, rule="r0", data=data)
        edit = dict(base, revision=token, prompt=prompt+"?", rule="r1")
        b = dict(base=base, edit=edit, undo=base)
        yield b, "restored"
        yield dict(b, edit=dict(edit, rule="r0")), "recheck"
        yield dict(b, edit=dict(edit, revision=base["revision"])), "recheck"
        yield dict(b, edit=dict(base, data=dict(data, scale=token))), "recheck"
        yield dict(b, undo=dict(base, data=dict(data, scale=token))), "lost"
        yield dict(b, base=dict(base, revision=token)), "stale"
        yield dict(b, undo={}), "invalid"
    elif module == "nachweise":
        required = ["blind", "remy", "wilma", token]
        rng.shuffle(required)
        ev = [dict(gate=g, receipt=g+token, variant=v, passed=True) for g in required]
        b = dict(required=required, evidence=ev)
        yield b, "covered"
        yield dict(b, evidence=ev+[ev[0], dict(ev[1], variant=old, passed=False)]), "covered"
        yield dict(b, evidence=[dict(ev[0], passed=False)]+ev), "failed"
        yield dict(b, evidence=ev[1:]+[dict(ev[0], variant=other)]), "missing"
        yield dict(b, evidence=ev+[dict(ev[0], receipt=ev[1]["receipt"])]), "collision"
        yield dict(b, evidence=[dict(ev[0], passed=1)]), "invalid"
    elif module == "denkhandlung":
        same = dict(good=[a], bad=[{"guess": token}, a])
        diff = dict(good=[a], bad=[{"guess": token}])
        b = dict(action=act, withAction=diff, withoutAction=same)
        yield b, "necessary"
        yield dict(b, withAction=same), "ambiguous"
        yield dict(b, withoutAction=diff), "simplify"
        yield dict(b, withAction=dict(good=[False], bad=[0])), "necessary"
        yield dict(b, withAction=dict(good=[a], bad=[None])), "invalid"
        yield dict(b, withoutAction={}), "invalid"
    elif module == "fundus":
        x = dict(action=act, evidence="Begründung prüfen", subject="Gebiet "+token)
        y = dict(x, action="  "+act+" ", evidence=" BEGRU\u0308NDUNG   prüfen ", rejected=False)
        z = dict(y, rejected=True)
        b = dict(candidate=x, known=[y])
        yield b, "known"
        yield dict(b, known=[z,y]), "rejected"
        yield dict(b, known=[y,z]), "rejected"
        yield dict(b, known=[dict(y, subject="Geografie")]), "transfer"
        yield dict(b, known=[dict(y, evidence=token)]), "gap"
        yield dict(b, known=[dict(y, rejected=1)]), "invalid"
        yield dict(b, candidate=dict(x, action="  ")), "invalid"
    elif module == "wiederanlauf":
        base = dict(student="S"+token, attempt="A"+token, rule="R"+token)
        loc = dict(base, variant=v, seq=rng.randrange(1, 200), answer=a)
        b = dict(base, local=loc, remote=loc)
        yield b, "synced"
        yield dict(b, remote=dict(loc, answer=None)), "conflict"
        yield dict(b, remote=dict(loc, seq=0)), "local"
        yield dict(b, remote=dict(loc, seq=loc["seq"]+1)), "remote"
        for key, value in dict(student="X", attempt="X", rule="X", variant=other).items():
            yield dict(b, local=dict(loc, **{key:value})), "isolate"
        yield dict(b, remote=dict(loc, seq=True)), "invalid"
    elif module == "niveau":
        n = rng.randrange(2, 10)
        b = dict(prompt=prompt, min=n, max=n+1, difficulty=n, readingLimit=n, reading=n, mode="exam", hints=False)
        yield b, "within"
        yield dict(b, difficulty=n+1, mode="practice", hints=True), "within"
        yield dict(b, difficulty=n+2), "hard"
        yield dict(b, difficulty=n-1), "easy"
        yield dict(b, reading=n+1, difficulty=n+2), "language"
        yield dict(b, hints=True, reading=n+1), "assisted"
        yield dict(b, min=n+2), "invalid"
        yield dict(b, hints=0), "invalid"
    elif module == "korrektur":
        first = dict(reviewer="R"+token, variant=v, scores=checks)
        second = dict(first, reviewer="W"+token)
        b = dict(first=first, second=second, max=checks["solution"])
        yield b, "manual" if None in checks.values() else "consistent"
        yield dict(b, second=first), "dependent"
        yield dict(b, second=dict(second, variant=other)), "stale"
        yield dict(b, second=dict(second, scores=dict(checks, blank=None))), "manual"
        for key in ["alternative", "partial", "wrong", "blank"]:
            bad = dict(checks, **{key:0 if key in ("alternative","partial") else 1})
            yield dict(b, first=dict(first, scores=bad), second=dict(second, scores=bad)), "mismatch"
        yield dict(b, first=dict(first, scores=dict(checks, partial=True))), "invalid"
    elif module == "abgabe":
        x = dict(student="S"+token, attempt="A"+token, variant=v, answer=a)
        b = dict(incoming=x, stored=[x])
        yield b, "duplicate"
        yield dict(b, stored=[dict(x, student="X"),dict(x, attempt="X")]), "new"
        yield dict(b, incoming=dict(x, variant=old)), "stale"
        yield dict(b, stored=[x, dict(x, variant=other)]), "conflict"
        yield dict(b, stored=[dict(x, answer=None),x]), "conflict"
        yield dict(b, incoming=dict(x, answer=None), stored=[dict(x, answer=None)]), "duplicate"
        yield dict(b, incoming={k:x[k] for k in x if k!="answer"}), "invalid"
    elif module == "anpassung":
        key = "data-"+token
        deps = {key:["Bild", "Text"], "Bild":["Punkte"], "Punkte":["Text"], "Text":["Bild"]}
        b = dict(action=act, dependencies=deps, changed=[key], checked=[key,"Bild"])
        yield b, '["Punkte","Text"]'
        yield dict(b, checked=[]), '["Bild","Punkte","Text","'+key+'"]'
        yield dict(b, changed=["Text"], checked=["Punkte","Text","Bild"]), "[]"
        yield dict(b, changed=["Ziel","Ziel","Sprache"]), '["Sprache","Ziel"]'
        yield dict(b, dependencies={"A":"B"}), "invalid"
        yield dict(b, changed=[]), "invalid"
    elif module == "bedienung":
        paths = [act, "Rücknahme "+token]
        b = dict(required=paths, touch=paths, keyboard=paths[::-1], small=True, colorOnly=False, timed=False)
        yield b, "equivalent"
        yield dict(b, small=False, timed=True), "screen"
        yield dict(b, colorOnly=True, timed=True), "color"
        yield dict(b, timed=True, touch=[]), "speed"
        yield dict(b, touch=paths[1:]), "touch"
        yield dict(b, keyboard=paths[:1]), "keyboard"
        yield dict(b, timed=0), "invalid"
    elif module == "reparatur":
        x = dict(issue=act, revision=v["revision"], passed=False)
        y = dict(x, revision=token)
        b = dict(issue=act, control=True, pending=False, history=[x,x,dict(y, issue="Andere"),dict(y, passed=True)])
        yield b, "repair"
        yield dict(b, history=[x,y], control=False), "park"
        yield dict(b, history=[y,x], pending=True), "hold"
        yield dict(b, control=False), "rollback"
        yield dict(b, history=[dict(y, passed=0)]), "invalid"
        yield dict(b, issue=" "), "invalid"


def _unseen(rng):
    # Synthetic boundary data only. No lesson or worked example is generated.
    for field, action, data, answer in [
        ("Musik", "Zeitfenster abgrenzen", {"offset":[0,0.5]}, {"beats":[0,0.5]}),
        ("Geografie", "Kartenschichten vergleichen", {"layers":[{"key":"Ä"}, {"key":"A"}]},
         [{"bbox":[-1,0,1,1],"active":False}]),
    ]:
        key = str(rng.getrandbits(52))
        yield dict(id="unseen-"+key, seed=rng.randrange(1024, 1000000), revision="r"+key,
                   prompt=field+" · "+action, action=action, data=data, answer=answer,
                   checks=dict(solution=3.5, alternative=3.5, partial=1.5, wrong=0, blank=None))


def cases(module_id, rows, nonce):
    """Produce baseline, counterexamples, two unseen domains and malformed inputs."""
    if module_id not in MODULE:
        raise KeyError(module_id)
    if not isinstance(nonce, str) or not nonce.strip():
        raise ValueError("Fehlender Testschlüssel")
    families = Counter(row["id"] for row in rows)
    if (len(families) != 10 or set(families.values()) != {20} or
            len({(row["id"],row["seed"]) for row in rows}) != 200):
        raise ValueError("Zehn Familien mit je zwanzig verschiedenen Startwerten erforderlich")
    rng = Random(nonce)
    primary, extra = [], []
    for index, row in enumerate([*rows, *_unseen(rng)]):
        v = {k:row[k] for k in ("id","seed","revision")}
        for pos, (payload, result) in enumerate(_probes(module_id, row, rng)):
            target = primary if index < len(rows) and pos == 0 else extra
            target.append((deepcopy(dict(payload, variant=v)), result))
    for value in (None, {}, [], False, " ", 0):
        extra.append((value, "invalid"))
    source = primary[rng.randrange(len(primary))][0]
    for key, value in (("id", "  "), ("seed", True), ("seed", -1), ("revision", 0)):
        extra.append((dict(source, variant=dict(source["variant"], **{key:value})), "invalid"))
    return primary + extra
