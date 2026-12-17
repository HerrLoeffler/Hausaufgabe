"""Compile the two-file staging overlay against the reviewed 849-file map."""
from pathlib import Path
src=Path('hosting.py').read_text()
def swap(old,new):
    global src
    if src.count(old)!=1:raise RuntimeError('hosting operator drift')
    src=src.replace(old,new)
swap('da8235d1109ae73f',"""'+sys.argv[2]+'""")
swap('1797267655146000',"""'+sys.argv[3]+'""")
swap("row['createTime']>'2026-12-14T17:00:55.146Z'","row['createTime']>cutoff")
swap('    seen=False',"    cutoff=request(base)['createTime']\n    seen=False")
swap('read(100000)','read(2000000)')
swap('.gc-iphone-61a6','.gc-essay-937b1c96')
swap('len(old)==832','len(old)==849')
swap('80be6733285e114d0e8ff48962c91e9908263916012a82dfe5657fac49de0f90','13c152f8e4d2f01d4bf075b9d51f755f2fe4fdb632b98207c9817725909625c5')
swap('len(target)==833','len(target)==850')
swap('target.items())==4','target.items())==2')
swap('base,832','base,849')
swap('iPhone scan 61a6e88b · four files','Essay trial 937b1c96 · two files')
swap('833 files, 829 preserved, four','850 files, 848 preserved, two')
swap('Four pinned files verified','Two pinned files verified')
i=src.index('pinned=')
j=src.index('sha=lambda',i)
src=src[:i]+"""import operator_trial as server
pinned=server.m['hosting']
payload={k:base64.b64encode(gzip.compress(pathlib.Path('hosting'+k).read_bytes(),mtime=0)) for k in pinned}
"""+src[j:]
i=src.index('        for path,h in ')
j=src.index('        print(',i)
src=src[:i]+"""        for path,h in {'/secure-student.js':'419ff01ff83b73d4d2cba94ac18843a2b94613383d6b971d9b6a42f6951598a0','/scan/scan-ui.mjs':'593ff24aa8c7673c0eada653c4755232b818fce99bdc419ff3e487b8f2d34e5c','/wilma/app.js':'1a5db2a0f761189c2b6af637343e5d7ec2d7bf6c97fe38a7993233611d8ad60d'}.items():public(path,h)
"""+src[j:]
swap("    old=inventory(base,'FINALIZED')","""    check(re.fullmatch(r'\\d{16}',sys.argv[3]),'release id')
    if mode in ('prepare','release'):
        check(all(server.have(n+'-verified') for n in server.services),'server receipts')
        server.auth();server.validate()
    old=inventory(base,'FINALIZED')""")
Path('trial-host.py').write_text(src)

