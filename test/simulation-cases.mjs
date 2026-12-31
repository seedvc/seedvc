// Prints made-up terms and our answers, for test/simulation.py to work out a second way.
import {preview} from '../dist/core/index.js';
let s=11;const rnd=(a,b)=>{s=(s*48271)%2147483647;return a+(s%(b-a))};const out=[];
for(let i=0;i<900;i++){const post=i%2===0;const f={seed:'0.1',venture:{name:'x',country:'US'},round:{template:'uk-advance-subscription',currency:'GBP',target:rnd(1e4,2e6),terms:{valuation_cap:rnd(1e6,2e7),valuation_basis:post?'post-money':'pre-money',longstop_months:6}}};
 if(i%3)f.round.terms.discount=rnd(5,40); f.outstanding=Array.from({length:rnd(0,4)},()=>({amount:rnd(1e4,4e5),...(rnd(0,4)?{valuation_cap:rnd(2e6,2e7),valuation_basis:rnd(0,2)?'post-money':'pre-money'}:{}),...(rnd(0,2)?{discount:rnd(5,40)}:{})}));
 if(i%9===1){delete f.round.terms.valuation_cap;delete f.round.terms.valuation_basis;}
 const next=i%4?{valuation:rnd(2e6,4e7),raise:rnd(1e5,9e6),pool:rnd(0,15)}:undefined; const p=preview(f,next);
 out.push({f,next,h:p.holders&&Object.fromEntries(p.holders.map(h=>[h.who,h.share.toNumber()]))});}
// Priced rounds: shares sold now, with everything earlier turning into shares at the same moment, and sometimes a later round on top.
for(let i=0;i<900;i++){const f={seed:'0.1',venture:{name:'x',country:'US'},round:{template:'priced-round',currency:'USD',target:rnd(2e5,6e6),terms:{pre_money_valuation:rnd(2e6,3e7),...(i%3?{new_pool:rnd(1,60)/4}:{})}}};
 f.outstanding=Array.from({length:rnd(0,5)},()=>({amount:rnd(1e4,6e5),...(rnd(0,4)?{valuation_cap:rnd(1e6,3e7),valuation_basis:rnd(0,2)?'post-money':'pre-money'}:{}),...(rnd(0,2)?{discount:rnd(5,40)}:{})}));
 const next=i%2?{valuation:rnd(5e6,8e7),raise:rnd(1e6,2e7),pool:rnd(0,15)}:undefined; const p=preview(f,next);
 out.push({f,next,h:p.holders&&Object.fromEntries(p.holders.map(h=>[h.who,h.share.toNumber()]))});}
console.log(JSON.stringify(out));
