from pathlib import Path
import traceback
folder=Path(__file__).resolve().parent
proof=folder.parent/'proof'
try:
    args=(folder/'run.txt').read_text().split()
    if args[0]=='test':scripts=['core','test']
    elif args[0]=='build':scripts=['core','headphones','stage','edit']
    else:scripts=[args[0]]
    (proof/'state').write_text('Started '+str(args))
    for fn in scripts:
        p=folder/(fn+'.py')
        exec(compile(p.read_text(),str(p),'exec'),globals())
    (proof/'state').write_text('OK '+str(args))
except Exception:
    (proof/'state').write_text(traceback.format_exc())
