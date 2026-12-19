/* Conquering a Homeland, driving a Hero off the map, the return, and reclaiming the Homeland. node tests/homeland.js */
const D = require('../js/data.js'), E = require('../js/engine.js');
let drove=0,back=0,noHero=0,tries=0;
for(let g=0;g<400;g++){const s=E.newGame({seed:g+1,players:[{faction:'pact',name:'A'},{faction:'legion',name:'B'}]});
 while(s.phase==='setup')E.act(s,{t:'settle',hex:E.settleSpots(s)[g%E.settleSpots(s).length]});
 const h0=s.P[0].home,h1=s.P[1].home;
 // closed in round 1-3
 const nb=E.NB[h1][0];s.hex[h0]={o:-1,a:0,h:0,m:[],s:[]};s.hex[nb]={o:0,a:5,h:1,m:[],s:[]};
 if(E.reach(s,0,nb,{a:5,h:1,m:[]},1)[h1])throw Error('entered in round 1');
 s.round=4;if(!E.reach(s,0,nb,{a:5,h:1,m:[]},1)[h1])throw Error('still closed in round 4');
 E.NB[h1].forEach(i=>{if(i!==nb)s.hex[i]={o:0,a:1,h:0,m:[],s:[]}});        // surrounded
 s.hex[h1]={o:1,a:1,h:1,m:[],s:[]};s.pending=[{k:'march',n:1,atk:20}];s.phase='main';s.turn=0;
 const e=E.act(s,{t:'march',from:nb,to:h1,a:4,h:1,m:[]});if(e)throw Error(e);if(s.defend)E.act(s,{t:'stand'});tries++;
 if(s.hex[h1].o!==0)throw Error('not conquered');if(!s.P[1].lost)throw Error('not lost');if(s.retreat)throw Error('waits');
 if(!s.P[1].exile)throw Error('no exile');drove++;
 if(E.castleOf(s,h1)!==0)throw Error('castle');if(!E.recruitSpots(s,0,{n:1,at:'home'}).includes(h1))throw Error('recruit there');
 s.pending=[];E.act(s,{t:'end'});if(s.turn!==1)throw Error('turn');const hh=E.heroHex(s,1);if(hh<0||s.hex[hh].a!==2||s.P[1].exile)throw Error('no return '+hh);
 const best=Math.min(...s.hex.map((h,i)=>i).filter(i=>(s.hex[i].o<0||i===hh)&&(E.castleOf(s,i)<0||i===hh)).map(i=>E.DIST[i][h1]));if(E.DIST[hh][h1]!==best)throw Error('not nearest');back++;
 // take it back
 s.hex[h1]={o:-1,a:0,h:0,m:[],s:[]};s.hex[hh]={o:-1,a:0,h:0,m:[],s:[]};const n2=E.NB[h1][1];s.hex[n2]={o:1,a:2,h:1,m:[],s:[]};s.pending=[{k:'march',n:1}];s.phase='main';
 const e2=E.act(s,{t:'march',from:n2,to:h1,a:2,h:1,m:[]});if(e2)throw Error(e2);if(s.defend)E.act(s,{t:'stand'});if(s.P[1].lost||E.homeOwner(s,h1)!==1)throw Error('not reclaimed');
}
console.log('tries',tries,'driven off',drove,'returned',back,'all reclaimed');
