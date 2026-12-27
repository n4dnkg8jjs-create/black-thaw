// Who works in Varnholm prison and at what, by day and by night, and what can be done inside. Form of the step `site` (js/missions/stealth/site.js).
// The same data serves the city in free play (js/world/prisonlife.js) and any mission that plays in `prison_main`: {t:'site', room:…, ...prisonSite({day})}. Points: js/world/roomprison.js.
const H=Math.PI/2,g=(id,kind,jobs,o={})=>({id,kind,jobs,...o}),look=(a=1.2,t=3)=>[[0,t],[a,t],[-a,t]];
/** ground floor cells with people in them; their gates are drawn and moved by js/world/prisonlife.js */
export const LIVE=[0,1,3,4,7];
export function prisonSite({day=true,outfit='officer',open=false}={}){const D=day;
 const cast=[
  // reception: two at the counter, one with the search table
  g('desk1','police',[{at:[21.6,26.9,0],t:50,look:look(.9),say:['Name, and who you are here for.','Everything out of your pockets.'],sayAt:12}],{post:true,name:'Warder Lindqvist'}),
  g('post_main','police',[{at:[23.6,23.0,H],t:26,look:look(1.4)},{at:[13.0,22.8,-H],t:14,look:look(1.2)}],{name:'Warder Aas'}),
  // guard room
  g('watch','police',[{at:[31.4,32.0,0],t:44,look:[[0,16],[.7,3],[-.7,3]],say:['Yard three is empty. Good.','That camera has ice on it again.'],sayAt:9},{at:[29.4,30.6,-H],t:7},{at:[30.4,27.0,0],t:16,pose:'smoke'}],{name:'Sergeant Orvik'}),
  // the hall: one on the floor, a pair on the galleries' ends by turns, all on their loops
  g('hall1','police',[{at:'post_w',t:9,look:look()},{at:[17.0,12.4,PI2(1)],t:4},{at:[23.2,12.4,PI2(1)],t:4,say:['Lights out means mouths shut.','Eat. You do not know when the next one is.'],sayAt:1},{at:'post_e',t:9,look:look()},{at:[24.0,18.4,0],t:4},{at:[14.0,18.4,0],t:4}],{name:'Warder Dahl'}),
  g('hall2','trooper',[{at:'post_e',t:10,look:look()},{at:[20.0,18.4,0],t:5},{at:[12.8,18.4,0],t:5},{at:'post_w',t:7,look:look()},{at:[27.0,12.4,PI2(1)],t:5}],{name:'Private Moen',first:2}),
  // the service way and the isolation cells
  g('serv','police',[{at:[31.2,8.2,-H],t:8,look:look()},{at:[20.0,8.2,-H],t:4},{at:[10.2,8.2,-H],t:8,look:look(),say:['Something smells burnt. Again.'],sayAt:2}],{name:'Warder Strand'}),
  g('iso','police',[{at:[42.6,8.9,-H],t:46,look:look(1.1,5),say:['Number three has stopped singing.','I count them by the breathing.'],sayAt:14},{at:[39.4,9.9,0],t:5},{at:[34.8,9.6,0],t:5}],{name:'Warder Bye'}),
  g('main2','trooper',[{at:[43.6,22.8,-H],t:9,look:look()},{at:[37.0,22.8,-H],t:3},{at:[28.0,22.8,-H],t:5,look:look()}],{name:'Private Ness'})];
 if(D)cast.push(
  g('desk2','police',[{at:[24.0,26.9,0],t:34,look:look(.8)},{at:[18.9,26.6,-H],t:8,pose:'read'}],{name:'Warder Solberg'}),
  g('search','police',[{at:[14.2,30.2,H],t:30,look:look(.9),say:['Shoes too.','Arms out.'],sayAt:8},{at:[14.4,26.8,0],t:8}],{name:'Warder Eide'}),
  g('visit','police',[{at:[11.6,26.4,-H],t:30,look:look(.8,5)},{at:[1.2,26.0,H],t:16,look:look(.8)}],{name:'Warder Vik'}),
  g('dock','trooper',[{at:[11.4,4.6,PI2(1)],t:18,look:look()},{at:[14.0,2.0,PI2(1)],t:12,pose:'smoke'}],{name:'Private Lie'}),
  g('laundry','police',[{at:[7.0,13.6,-H],t:26,look:look(.9)},{at:[4.0,20.2,0],t:9}],{name:'Warder Hauge'}),
  g('nurse','nurse',[{at:'medicine',t:14,pose:'work'},{at:'bed1',t:16},{at:'bed2',t:12}],{name:'The nurse'}),
  g('governor','suit_m',[{at:[41,28.6,PI2(1)],t:14},{at:'gov_seat',t:26},{at:[38.2,26.6,PI2(1)],t:12,pose:'read',say:['Twelve again. They always want twelve.'],sayAt:3}],{name:'The governor',eyes:.7}),
  g('cook','cook',[{at:'kettle',t:22,pose:'work',say:['Potatoes. It says meat on the paper.'],sayAt:6},{at:[4.0,4.6,H],t:18,pose:'work'}],{name:'The cook',eyes:.5}));
 else cast.push(g('sleep','police',[{at:[32.6,26.2,PI2(1)],t:60,look:[[0,40]],say:['Wake me at five.'],sayAt:2}],{name:'Warder Rud',eyes:.5}),
  g('gate','police',[{at:[22.4,31.6,0],t:24,look:look(1.3)},{at:[19.0,29.0,-H],t:8}],{name:'Warder Foss'}));
 const cover=outfit&&{outfit,zones:['recep','search','visit','main','serv','kitchen','dock','laundry','drying','infirmary','showers','canteen',...(D?['hall']:[])]};
 return{id:'prison',room:'prison_main',hard:1.1,free:D?['recep']:[],cover,switches:['main','hall','kitchen','laundry','drying','dock','boiler','showers','serv','isolation','infirmary','search','visit','governor'].map(r=>({room:r,at:'sw_'+r})),
  fuses:{at:'fuses',rooms:['main','serv','hall','isolation','showers','dock']},
  lures:[{id:'tap',at:'shower',label:'Turn on the showers',stop:'Turn off the showers',snd:'steam',loop:true,r:14,secs:40,fix:3},{id:'valve',at:'valve',label:'Open the steam valve',stop:'Shut the steam valve',snd:'steam',loop:true,r:16,secs:45,fix:4}],
  facts:{},cast,talks:[],
  acts:[
   {id:'keys',at:'keypress',label:'Take the keys',hold:.6,time:1.4,once:true,then:[['key','gate'],['key','guard'],['key','gov']]},
   {id:'safe',at:'safe',label:'Open the governor’s safe',time:9,if:{flag:'prison_safe',not:true},then:[['flag','prison_safe',true]]},
   {id:'rifles',at:'rifles',label:'Take ammunition from the rack',time:2,if:{flag:'prison_ammo',not:true},then:[['flag','prison_ammo',true]]},
   {id:'cells',at:'lockdown',label:'Throw the lever: ground floor cells',time:1.6,if:{flag:'prison_open',not:true},then:[['flag','prison_open',true]]}],
  goals:[{id:'in',obj:null}],exits:[{id:'front',at:[22.4,32.6,PI2(1)],from:99,label:'Go out'}],front:[22.4,32.4,PI2(1)],reinSay:[],reinforce:45,
  bluff:{ask:[[['Warder','Nobody told me about an officer today.']],[['Warder','Sir. Who are you looking for, sir?']]],options:[{id:'count',label:'I am here to count them. All of them',ok:true,say:[['Elias','I count them. Then I go home.'],['Warder','Twice a day we count them. ...Go on, sir.']]},{id:'orders',label:'Do you ask every officer that?',ok:true,say:[['Elias','Do you ask every officer that?'],['Warder','No, sir. Sorry, sir.']]},{id:'lost',label:'I am looking for the way out',ok:false,say:[['Elias','Which way is out?'],['Warder','...You came in, sir. Stand still, please.']]}]}}}
function PI2(k){return Math.PI*k}
