from pathlib import Path
import traceback
p=Path(__file__).resolve().parent/'build_study.py'
try:
    exec(compile(p.read_text(),str(p),'exec'),{'__name__':'__main__','__file__':str(p)})
except Exception:
    (p.parents[1]/'issue.txt').write_text(traceback.format_exc())
    raise
