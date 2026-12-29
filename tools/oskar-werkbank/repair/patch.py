"""Reproducible, offline replacement of two files on exactly the 00055-huq base."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

BASE = 'e755832e3e2e77c34435b479df855da3038f8fba8796de78b7e2964001c2379f'
PREFIX = 'tools/remy-mehrfeld30/'
WORKSHOP = PREFIX + 'workshop.cjs'
AI = PREFIX + 'workshop-ai.cjs'


def replace(source, anchor, updated):
    if source.count(anchor) != 1:
        raise ValueError('Unbekannte oder nicht eindeutige Änderungsstelle')
    return source.replace(anchor, updated)


def changes(archive_bytes):
    if sha256(archive_bytes).hexdigest() != BASE:
        raise ValueError('Abweichende Basis, erwartet 00055-huq')
    with ZipFile(BytesIO(archive_bytes)) as z:
        ai, workshop = (z.read(n).decode() for n in (AI, WORKSHOP))
    # Preserve the raw response hash before normalizing the key, then bind the
    # normalized card into every existing check, choice, receipt and review.
    anchor = '  const shortened=ai.prepare(phase,body);'
    workshop = replace(workshop, anchor, anchor + '''
  const reordered=ai.normalizeGallery(phase,body);''')
    workshop = replace(workshop,'...(shortened?{originalResponse,shortened}:{}),',
                       '...(shortened?{originalResponse,shortened}:{}),...(reordered.length?{originalResponse,reordered}:{}),')
    anchor = '    cards[index-1]=result.options[i];'
    workshop = replace(workshop, anchor, '''    if(ai.mechanism(cards[index-1])!==ai.mechanism(result.options[i]))
     throw Error('Karte '+index+' muss dieselbe Bedienhandlung behalten.');
''' + anchor)
    ai = replace(ai,'Gib keine unbeanstandeten Karten zurück.',
                 'Gib keine unbeanstandeten Karten zurück. Behalte je Index die Bedienhandlung und family unverändert. Aus order darf nie match werden.')
    ai = replace(ai,'order:\'Vier Elemente', "order:'Bei Uhrzeiten allein vier verschiedene Uhrzeiten desselben Tages und eine ausdrückliche Sortierrichtung (früheste zuerst oder späteste zuerst) angeben. Vier Elemente")
    anchor = " const model=role==='wilma'?"
    ai = replace(ai, anchor, """ if(['wish','remy','emmi','quality'].includes(phase))prompt+=' Prüfe auch die fachliche Kategorie jeder Aufgabe. Pilze sind keine Waldpflanzen. Bei Pilzen und Pflanzen eine passende gemeinsame Kategorie verwenden. ';
""" + anchor)
    helper = Path(__file__).with_name('clock.cjs').read_text(encoding='utf-8')
    ai = replace(ai,'module.exports={hash,', helper + '\nmodule.exports={normalizeGallery,hash,')
    return {WORKSHOP:workshop.encode(), AI:ai.encode()}
