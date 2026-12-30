"""Pack only the two verified GradeCrew staging modules, never project credentials."""
from pathlib import Path
import base64,gzip,json,sys
from hosting import pinned,sha
source=Path(sys.argv[1])
files={p:(source/p[1:]).read_bytes() for p in pinned}
if {p:sha(b) for p,b in files.items()}!=pinned:raise ValueError('Build mismatch')
payload={p:base64.b64encode(gzip.compress(b,compresslevel=9,mtime=0)).decode() for p,b in files.items()}
code=Path('hosting.py').read_text().replace('payload={} # packed by build script','payload='+json.dumps(payload))
with Path(sys.argv[2]).open('x') as out:out.write(code)
