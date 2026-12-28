"""Read the pinned private source in memory. Emit only local modules needed for testing."""
import json
from pathlib import Path
import sys
import patch
import zipfile

archive=Path(sys.argv[1]).read_bytes()
files=patch.additions(archive)
with zipfile.ZipFile(sys.argv[1]) as z:
    for name in ['core.js','models.js','round.cjs','team-shared.cjs']:
        files[patch.TEAM+name]=z.read(patch.TEAM+name)
    assert 'agent_' not in ''.join(text.decode() for text in files.values())
    assert set(patch.changes(archive))=={patch.ROOT+'cloud.cjs'}
    assert not set(patch.additions(archive)).intersection(z.namelist())
    assert patch.digest(z.read(patch.TEAM+'discover.cjs'))=='5eb0de1dd9511e5e4cea3fa9f65a1bf47e92cdcb0a6538f313bccea8bd03b6c5'
print(json.dumps({Path(k).name:v.decode() for k,v in files.items()}))
