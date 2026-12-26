// The ladder of what J.A.Y. sends, as pure rules (tools/test_ladder.mjs checks them). One car looks; more come only when the officers there ask for them.
// tier: 1 a car to have a look · 2 two cars · 3 four cars and a cordon · 4 the response team · 5 armour and the helicopter
export const TIERS=[null,{n:1,label:'One car on its way to look'},{n:2,label:'Two cars'},{n:4,label:'Four cars, street closed'},{n:5,label:'J.A.Y. response team'},{n:5,label:'Armour and helicopter'}];
// how bad each thing is once dispatch knows of it. start = how many cars go at once, max = as far as this alone can climb
export const ACT={vandal:[1,1],trespass:[1,1],breakin:[1,1],theft:[1,1],body:[1,2],residue:[1,2],flee:[1,2],assault:[1,2],armed:[2,2],copassault:[2,3],shot:[2,3],toxin:[2,3],bheem:[2,3],explosion:[3,4],murder:[3,3],melt:[3,3],copdown:[3,4],copkill:[3,5],hostage:[3,4]};
export const levelTier=l=>l<1?0:l>=5?5:l|0;
export const tierLabel=t=>TIERS[t]?.label||'';
// how many cars should be on the case now. o={tier,site (officers there),asked (cars they asked for),since (s since the first report)}
export function wanted(o){const T=TIERS[o.tier];if(!T)return 0;if(o.tier===1)return 1;// the first car goes and looks. The second one is sent when somebody there has asked for it, or when nobody has been heard from for a while
  if(o.tier===2)return o.asked&&o.since>14||o.since>38?2:1;
  // a killing: two cars soon after each other, a third after a good minute, the fourth with the cordon
  if(o.tier===3)return o.since<16?1:o.since<75?2:o.since<140?3:4;if(o.tier===4)return o.since<30?3:o.since<80?4:T.n;return T.n}
// seconds before the next car can leave, and before the first one does
export const gap=(tier,x)=>[0,60,22,22,18,14][tier]*(.85+x*.5);
export const firstCar=(tier,x)=>[0,9,6,4,3,3][tier]+x*5;
// how long a car needs over a distance in metres: streets, corners and snow
export const eta=(m,tier)=>6+m/(tier>=2?11.5:9);
// how long they look round before they give up, with nothing found and nothing seen
export const stay=(tier,hurt)=>[0,32,50,85,120,150][tier]+(hurt?25:0);
// what the first officers on the spot report back. o={dead,wounded,out,cops (their own down),shots,suspect,armed,x} -> the act to raise, or null for nothing found
export function onSite(o){if(o.cops>1)return'copkill';if(o.cops)return'copdown';if(o.dead)return'murder';if(o.wounded)return o.shots?'shot':'assault';if(o.out)return'assault';if(o.shots&&o.x<.5)return'shot';return null}
// places where a telephone is no use: whole blocks in the radio shadow, the long piers, the woods
const H=(a,b)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export const signal=(x,z,deep)=>!deep&&!(Math.hypot(x,z)>640)&&!(z>470)&&H(Math.floor((x+420)/84)+31,Math.floor((z+420)/84)+57)>.13;
