import json,glob,csv,re,collections,subprocess
D='tools/cache/'
wc=json.loads(subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('world-countries')))"]))
W={c['cca2']:c for c in wc}
P=json.load(open(D+'passports.json'))['passports']; codes=[p['code'] for p in P]
fall={}
for r in csv.DictReader(open(D+'tidy_main.csv')): fall[r['Passport'],r['Destination']]=r['Requirement']
print(collections.Counter(v if not v.isdigit() else 'N' for v in fall.values()))
REQ={'visa-free':'f','freedom-of-movement':'m','eta':'t','evisa':'e','visa-on-arrival':'a','embassy-visa':'v','visa-required':'v','banned':'x','travel-permit':'p','unconfirmed':'u'}
FB={'visa free':'f','eta':'t','e-visa':'e','visa on arrival':'a','visa required':'v','no admission':'x'}
METH={'e':['evisa'],'t':['eta'],'a':['visa-on-arrival'],'v':['embassy','unstated'],'p':['embassy']}
esim=json.load(open('tools/esim.json')); ppp={}
for r in csv.DictReader(open(D+'ppp-gdp.csv')):
    if r['Year']=='2024': ppp[r['Country ID']]=(float(r['PPP']),r['Country'])
fx={}
for kv in open('tools/fx.txt').read().split(';'):
    k,v=kv.strip().split('='); 
    if v!='..': fx[k]=float(v.replace(',',''))
def norm(s): return re.sub(r'[^a-z]','',s.lower().replace('&','and'))
fxn={norm(k):v for k,v in fx.items()}
lvl={};miss=[]
for c,(p,n) in ppp.items():
    f=fxn.get(norm(n))
    if f is None: miss.append(n); continue
    x=p/f
    if .12<x<1.6 and c not in('IR','LB','YE','SS','ZW'): lvl[c]=round(x,2)
    else: print('drop',c,n,round(x,3))
print('no fx match',miss); print(len(lvl),{k:lvl.get(k) for k in('UA','PL','TH','CH','US','TR','JP','DE','EG')})
pop={}
for r in csv.DictReader(open(D+'population.csv')): pop[r['Country Code']]=round(float(r['Value'])/1e6,3)  # last year wins
rates=json.load(open(D+'exchange-rates.json'))['rates']
name2={norm(c['name']['common']):c['cca2'] for c in wc}
name2.update({norm(k):v for k,v in {'Czechia':'CZ','Macau':'MO','Turkey':'TR','Vatican City':'VA','US Virgin Islands':'VI','United States Virgin Islands':'VI',"Cote d'Ivoire":'CI','Republic of the Congo':'CG','DR Congo':'CD','Curaçao':'CW','Réunion':'RE','Saint Martin':'MF'}.items()})
sim={}
for kv in esim['raw'].split(';'):
    n,v=kv.strip().rsplit(' $',1); c=name2.get(norm(n))
    if c: sim[c]=float(v)
    else: print('esim?',n)
out={};fees=0
recs={json.load(open(g))['iso2']:json.load(open(g)) for g in glob.glob(D+'dest/*.json')}
for c2,w in W.items():
    d=recs.get(c2); o={'r':w['region'],'s':w['subregion'],'ll':w['latlng'],'cu':list(w['currencies'])if w['currencies'] else [], 'la':list(w['languages']) if w['languages'] else [],'ar':w['area'],'cap':(w['capital'] or [''])[0]}
    i=w['idd']; 
    if i.get('root'): o['tel']=i['root']+(i['suffixes'][0] if len(i.get('suffixes',[]))==1 else '')
    if w['cca3'] in pop:o['po']=pop[w['cca3']]
    if c2 in sim:o['sim']=sim[c2]
    if c2 in lvl:o['pl']=lvl[c2]
    if d or w.get('unMember') : o['m']=1 if (w.get('unMember') or c2 in('VA','PS')) else 0
    if d:
        f=d['countryFacts']; 
        if f.get('plugs'): o['pg']=f['plugs'].get('types'); o['vo']=f['plugs'].get('voltage')
        o['em']={k:v for k,v in (f.get('emergency')or{}).items() if v and k in('general','police','ambulance','fire','touristPolice')}
        if f.get('timezone'): o['tz']=f['timezone']
        if f.get('drivingSide'): o['dr']=f['drivingSide'][0]
        if f.get('tapWaterSafe') is not None:o['tw']=int(f['tapWaterSafe'])
        if f.get('safety'): o['sf']={'generally-safe':1,'exercise-caution':2,'high-risk':3}.get(f['safety']['level'])
        if f.get('currency'): o['cu']=[f['currency']['code']]+[x for x in o['cu'] if x!=f['currency']['code']]
        er=d['entryRequirements']; o['pv']=er['passportValidity'].get('rule')
        ti=er.get('travelInsurance')or{}
        if ti.get('required') and ti.get('appliesTo')in('all',None): o['ins']=1
        o['ac']=[{'n':x['name'],'u':x.get('url')} for x in er.get('declarations')or[] if x.get('mandatory')][:2]
        if not o['ac']: del o['ac']
        o['up']=d['meta']['lastUpdated']; ds=d['visaPolicy']['defaultSource']; o['src']=ds['url']
        types=[t for t in d['visaTypes'] if t['category']=='tourist' and t['method'] in('evisa','embassy','visa-on-arrival','eta','unstated')]
        o['vt']=[]
        for t in types:
            fe=t.get('fee')or{}; z={}
            if fe.get('amount') is not None: z['f']=[fe['amount'],fe['currency']];fees+=1
            if t.get('stayDays'):z['d']=t['stayDays']
            if t.get('applyUrl'):z['u']=t['applyUrl']
            o['vt'].append(z)
        ids=[t['id'] for t in types]; g=collections.OrderedDict()
        for n,pc in enumerate(codes):
            if pc==c2: continue
            v=d['visaPolicy']['byPassport'].get(pc)
            q=REQ[v['requirement']] if v else 'u'; days=(v or{}).get('maxStayDays') or 0; un=0
            if q=='u':
                fb=fall.get((pc,c2)); un=1
                if fb is None or fb=='-1': q='u'
                elif fb.isdigit(): q='f';days=int(fb)
                else: q=FB.get(fb,'u')
            ty=-1
            if q in METH:
                cand=[ids.index(x) for x in (v or{}).get('visaTypes')or[] if x in ids]
                pri=[k for k in cand if types[k]['method'] in METH[q]] or ([] if cand else [k for k,t in enumerate(types) if t['method'] in METH[q]])
                if not (v or{}).get('visaTypes') and len(pri)>1: pri=[k for k in pri if types[k].get('fee')] or pri
                if pri: ty=pri[0]
            g.setdefault((q,days,ty,un),[]).append(n)
        o['v']=[[*k,''.join('%s%s'%(chr(48+n//62) if 0 else '', '') for n in [])or ns] for k,ns in g.items()]
    out[c2]=o
for c in out.values():
    for r in c.get('v',[]):
        # run-length encode passport indexes
        ns=r[4];s=[];a=b=ns[0]
        for n in ns[1:]+[None]:
            if n is not None and n==b+1:b=n
            else:
                s.append(str(a) if a==b else f'{a}-{b}');a=b=n
        r[4]=','.join(s)
rt=json.load(open(D+'exchange-rates.json'))
js='// Generated by tools/build_data.py. Sources: see README.\nwindow.DB='+json.dumps({'pass':codes,'rates':{k:v for k,v in rt['rates'].items()},'rdate':rt['date'],'c':out},ensure_ascii=False,separators=(',',':')).replace('},"','},\n"')+';\n'
open('www/data/countries.js','w').write(js);print(len(js),'fees',fees,len(sim))
print({k:v for k,v in out['TH'].items() if k!='v'},out['TH']['v'][:2])
