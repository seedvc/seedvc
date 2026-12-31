"""Works out the same rounds a second way: issue real shares one agreement at a time until the numbers settle, then count them.
Run: node test/simulation-cases.mjs | python3 test/simulation.py"""
import json, sys
bad=n=0;worst=0
for c in json.load(sys.stdin):
    if not c['h']: continue
    f=c['f'];t=f['round']['terms'];A=f['round']['target'];nx=c.get('next');E=10_000_000.0
    out=f.get('outstanding') or []
    so=[0.0]*len(out);new=0.0;N=0.0;P=0.0
    for _ in range(20000):
        cap=E+sum(so)+new
        if nx:
            price=nx['valuation']/(cap+P); N2=nx['raise']/price; P2=nx['pool']/100*(cap+P+N2)
        else: price=None;N2=P2=0
        so2=[max(o['amount']/(o['valuation_cap']/(cap if o['valuation_basis']=='post-money' else E)) if 'valuation_cap' in o else 0, o['amount']/(price*(1-o.get('discount',0)/100)) if price else 0) for o in out]
        new2=max(A/(t['valuation_cap']/(cap if t['valuation_basis']=='post-money' else E)) if 'valuation_cap' in t else 0, A/(price*(1-t.get('discount',0)/100)) if price else 0)
        d=max([abs(N2-N),abs(P2-P),abs(new2-new)]+[abs(a-b) for a,b in zip(so2,so)])
        so,new,N,P=so2,new2,N2,P2
        if d<1e-6: break
    else: print('no convergence'); continue
    T=E+sum(so)+new+N+P;n+=1
    m={'existing':E/T,'new':new/T,'earlier':sum(so)/T,'next':N/T,'pool':P/T}
    e=max(abs(m[k]-c['h'].get(k,0)) for k in m);worst=max(worst,e);bad+=e>1e-6
print(n,'cases simulated share by share; disagreements:',bad,'; worst gap:',f'{worst:.1e}')
sys.exit(bool(bad))
