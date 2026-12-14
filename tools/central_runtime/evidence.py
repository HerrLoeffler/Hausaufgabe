"""Pinned, non-personal evidence extracts. Reading never starts a connection."""
import json,hashlib
from pathlib import Path

def load_evidence(root):
 app=Path(root)/'docs/prototypes/firmenzentrale'
 try:
  data=json.loads((app/'company-evidence.json').read_text())
 except (OSError,ValueError):return {'sources':[],'items':[],'error':'Der Quellenstand ist nicht lesbar.'}
 for source in data.get('sources',[]):
  relative=source.get('url','')
  if not relative.startswith('./evidence/'):
   source['invalid']=True;continue
  path=(app/relative).resolve()
  try:source['invalid']=not path.is_relative_to((app/'evidence').resolve()) or hashlib.sha256(path.read_bytes()).hexdigest()!=source.get('sha256')
  except OSError:source['invalid']=True
 return data
