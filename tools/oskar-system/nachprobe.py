"""Recheck immutable artifacts without any provider access. Never execute in the repo."""
import json,re,sys
from steuerung import DIR,OUT,STATE,git,fixtures,run_checks,require,sha,dump,sandbox,cases,MODULE,BASE,compact

def recheck():
    data=json.loads(STATE.read_text())
    rows=fixtures()
    image=sandbox.prepare()
    results=[]
    for r in data['rounds']:
        m,version=r['id'],r['version']
        require(m in MODULE and re.fullmatch(re.escape(m)+r'-[1-3]',version))
        folder=DIR/version
        receipt=json.loads((folder/'Entwickler.json').read_text())
        code=receipt['answer']
        require(sha(compact([MODULE[m],r['nonce'],code]).encode())==r['revision'])
        tests=cases(m,rows,r['nonce'])
        check=run_checks(image,code,tests)
        print(version,check['passed'],check['total'],'Wiederholung',check.get('repeat',0),'Einwände',len(r['objections']),flush=True)
        results.append(dict(version=version,revision=r['revision'],objections=len(r['objections']),
                            previous=r['passed'],**check))
    return dict(control=data['run'],evidence=results,release=False)

if __name__=='__main__':
    git('merge-base','--is-ancestor',BASE,'HEAD')
    require(not git('diff','--name-only',BASE,'HEAD','--','tools/oskar-werkbank'))
    if STATE.exists():
        checks=recheck()
        if '--save' in sys.argv and checks['evidence']:
            require(git('ls-remote','origin','refs/heads/'+OUT).split()[0]==git('rev-parse','HEAD'))
            dump(DIR/'nachprobe.json',checks)
            git('add','--','laborbericht/system/nachprobe.json')
            if git('diff','--cached','--name-only'):
                git('-c','user.name=Oskar Labor','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com',
                    'commit','-qm','OSKAR-0b9f576c · Unabhängige Nachmessung ohne API-Aufrufe')
                git('push','origin','HEAD:refs/heads/'+OUT)
                require(git('ls-remote','origin','refs/heads/'+OUT).split()[0]==git('rev-parse','HEAD'))
