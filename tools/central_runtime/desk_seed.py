"""One explicit build-time import into an empty preview directory. Never run on app launch."""
from hashlib import sha256
from pathlib import Path
from .store import Store
from .operations import Operations
from .status_import import StatusImport

STATUS_DIGEST='16a40ba2993b8617299fd4a7c98cddf6e7c8a473228e4dd1088771d95d8cf72b'

def build_project_cases(root,destination):
    raw=(Path(root)/'docs/prototypes/firmenzentrale/snapshots/GradeCrew-Status-20261214.json').read_bytes()
    if sha256(raw).hexdigest()!=STATUS_DIGEST:
        raise ValueError('Abweichender Projektstand. Bitte vor der Übernahme prüfen.')
    destination.mkdir(parents=True,exist_ok=False)
    store=Store(destination)
    try:
        ops=Operations(store,root,start=False)
        request={'text':raw.decode('utf-8')}
        importer=StatusImport(ops)
        plan=importer.preview(request)
        if not plan['canApply'] or sorted(e['action'] for e in plan['entries'])!=['create']*4+['update']*3:
            raise ValueError('Unerwartete Zuordnung der sieben Meldungen.')
        importer.apply(dict(request,confirm=True,planHash=plan['planHash']))
        if any(e['action']!='unchanged' for e in importer.preview(request)['entries']):
            raise ValueError('Die Wiederholung würde Vorgänge verändern.')
        store.db.execute('PRAGMA wal_checkpoint(TRUNCATE)').fetchall()
        return ops.items()
    finally:
        store.close()
