"""One portable, buildless HTML file using the exact same controller readers as the site."""
import re,sys
from pathlib import Path
src=Path(__file__).parent
def read(name):return (src/name).read_text()
files=['pruefkette.mjs','gradecrew.mjs','stand.mjs','aufgaben.mjs','labor.mjs']
code='\n'.join(re.sub('^import .*? from .*?$','',read(name),flags=re.M).replace('export function ', 'function ').replace('export const ', 'const ').replace('export async function ', 'async function ') for name in files)
code=re.sub('</script',r'<\\/script',code,flags=re.I)
page=read('index.html').replace('<script type="module" src="./labor.mjs"></script>','<script type="module">\n'+code+'\n</script>')
Path(sys.argv[1]).write_text(page)
