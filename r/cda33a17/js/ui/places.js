// What the map knows about places: name, kind, what you can do there, opening hours, and what Elias pencilled next to it.
// k = kind (see KINDS); s = drawing in assets/ui/places.webp; p = importance for labels (3 = always wins)
export const KINDS={job:['Orders','job'],side:['Side work','side'],safe:['Places to sleep','safe'],shop:['Shops','cash'],sight:['Landmarks','sight'],jay:['Closed to civilians','jay'],door:['Open doors','door']};
export const PLACES={
 hideout:{n:'The cellar in Klockgränd',k:'safe',i:'home',p:3,t:'The iron door in the back lane, number 14. Dug in 1941, and on nobody\'s list since.',d:['Rest and save','Change clothes and face','Fetch weapons from the locked room'],h:'You have the key'},
 // shops
 gunsmith:{n:'Lindqvist sporting arms',k:'shop',i:'gun',p:2,t:'Three generations of hunting rifles in the window. The rest is under the counter.',d:['Buy weapons and ammunition'],h:'Rings open day and night'},
 scrapyard:{n:'Back of the scrapyard',k:'shop',i:'gun',p:2,s:'scrapyard',t:'A caravan between the stacks. Cash only, no names.',d:['Buy weapons and ammunition'],h:'Always somebody there'},
 clinic:{n:'Night clinic',k:'shop',i:'heal',p:2,t:'They ask where it hurts. They do not ask what colour it is.',d:['Get patched up','Wash off N-4 foam'],h:'Open all night'},
 hospital:{n:'Varnholms lasarett',k:'shop',i:'heal',p:3,t:'Six floors of wards, one emergency door, its own generator. The ambulances come from here.',d:['Get treated','Do not let the nurses look too closely'],h:'Open all night'},
 bathhouse:{n:'Bathhouse',k:'door',i:'wash',p:1,t:'Steam, cold pool, lockers. J.A.Y. officers bathe for nothing on Tuesdays and Fridays.',d:['Go in'],h:'Open until ten in the evening'},
 launderette:{n:"Agnes's launderette",k:'shop',i:'wash',p:2,t:'Agnes Moe, seventy-four, has seen every kind of stain.',d:['Boil wash: takes blood out of a coat','Calms a search'],h:'Open all night'},
 bakery:{n:'Bakery',k:'shop',i:'food',p:2,t:'Rye, coffee and whatever flour the convoy brought.',d:['Eat: restores health'],h:'From four in the morning'},
 bar:{n:'The Lantern',k:'shop',i:'rumour',p:2,t:'Dockers, clerks and off-duty police, at different tables.',d:['Buy a round and hear about work'],h:'Until the last one leaves'},
 casino:{n:'Casino Norden',k:'shop',i:'bet',p:2,s:'casino',t:'Red carpet, real palms, officers most evenings.',d:['Play red or black'],h:'Open all night'},
 theatre:{n:'Kungs Theatre',k:'shop',i:'faces',p:2,s:'theatre',t:'Lena Brandt runs the wardrobe. She makes faces.',d:['Buy, repair and fit human masks'],h:'Stage door, ask for Lena'},
 // landmarks
 church:{n:'St. Birgitta',k:'sight',p:3,s:'church',t:'The burial book for 1918 is still in the vestry.',d:['Step inside'],h:'Never locked'},
 square:{n:'Market square',k:'sight',p:2,t:'Stalls by day, patrols by night.',d:[]},
 hotel:{n:'Hotel Varn',k:'sight',p:2,s:'hotel',t:'Seventh floor closed since January. Water damage, they say.',d:[]},
 plaza:{n:'Kasernplan',k:'sight',p:2,s:'plaza',t:'Renamed twice since the war began. Older people still say Kungsplan.',d:[]},
 newsroom:{n:'Information Office',k:'sight',p:2,s:'newsroom',t:'Varnholm Today is written here, some of it before it happens.',d:[]},
 broadcast:{n:'Broadcast centre',k:'sight',p:2,s:'broadcast',t:'The mast can be seen from the ice.',d:[]},
 court:{n:'Court',k:'sight',p:2,s:'court',t:'Sentences are read out on Thursdays.',d:[]},
 bank:{n:'Riksbank',k:'sight',p:2,s:'bank',t:'',d:[]},
 metro_c:{n:'Central metro',k:'sight',i:'metro',p:2,s:'metro_c',t:'Closed since the strike. The tunnels are not empty.',d:[]},
 metro_n:{n:'Northgate metro',k:'sight',i:'metro',p:1,t:'Closed since the strike.',d:[]},
 market:{n:'Market hall',k:'sight',p:1,t:'Fish, potatoes, gossip.',d:['Step inside'],h:'Open all day'},
 estate:{n:'Northgate estate',k:'sight',p:1,s:'estate',t:'Two blocks, four hundred flats, one working lift.',d:[]},
 school:{n:'School 14',k:'sight',p:1,s:'school',t:'',d:[]},
 gym:{n:'Boxing hall',k:'sight',p:1,s:'gym',t:'',d:[]},
 park:{n:'Northgate park',k:'sight',p:1,t:'',d:[]},
 foundry:{n:'Varn Foundry',k:'sight',p:2,s:'foundry',t:'Three stacks, two shifts, one union.',d:[]},
 garage:{n:"Tomas's garage",k:'sight',i:'car',p:2,s:'garage',t:'Tomas 2208 keeps cars that belong to nobody.',d:[]},
 railyard:{n:'Rail yard',k:'sight',i:'tram',p:1,t:'',d:[]},
 fishmarket:{n:'Fish market',k:'sight',p:1,s:'fishmarket',t:'',d:[]},cannery:{n:'Cannery',k:'sight',p:1,s:'cannery',t:'',d:[]},customs:{n:'Customs house',k:'sight',p:2,s:'customs',t:'Everything that lands in Varnholm is stamped here.',d:[]},
 shed_safe:{n:'Net shed',k:'sight',p:1,t:"Jonas's shed, behind the fish quay.",d:[]},drain_out:{n:'Fish market hatch',k:'sight',p:0,t:'The other end of the storm drain.',d:[]},dam:{n:'Reservoir dam',k:'sight',p:1,t:'The town drinks from here. A path runs along the top.',d:[]},res_ice:{n:'Reservoir',k:'sight',p:0,t:'Ice, thick enough to walk on.',d:[]},drain:{n:'Storm drain',k:'sight',p:0,t:'A grate at the foot of the fish quay.',d:[]},
 ferry:{n:'Island ferry',k:'sight',p:1,s:'ferry',t:'Has not sailed since October.',d:[]},ship:{n:'Deep-water berth',k:'sight',p:1,s:'ship',t:'The one berth in the port that takes big ships. The army unloads here.',d:[]},
 pumping_station:{n:'Pumping station',k:'sight',p:1,s:'pumping_station',t:'',d:[]},greenhouse:{n:'Greenhouses',k:'sight',p:1,s:'greenhouse',t:'',d:[]},dome:{n:'Test dome',k:'sight',p:1,s:'dome',t:'Nothing grows in it.',d:[]},
 bridge_n:{n:'Norrbron',k:'sight',p:1,s:'bridge_n',t:'',d:[]},bridge_s:{n:'Söderbron',k:'sight',p:1,s:'bridge_s',t:'',d:[]},viaduct:{n:'Viaduct',k:'sight',p:1,t:'',d:[]},
 rooftop1:{n:'Roof, Northgate',k:'sight',i:'roof',p:0,t:'A ladder at the back.',d:['Climb to the roof']},rooftop2:{n:'Roof, east',k:'sight',i:'roof',p:0,t:'A ladder at the back.',d:['Climb to the roof']},rooftop3:{n:'Roof, west',k:'sight',i:'roof',p:0,t:'A ladder at the back.',d:['Climb to the roof']},
 farm:{n:'Old farm',k:'sight',p:2,s:'farm',t:'',d:[]},cabin:{n:'Forest cabin',k:'sight',p:2,s:'cabin',t:'',d:[]},refuge:{n:'The refuge',k:'sight',p:2,s:'refuge',t:'',d:[]},quarry:{n:'Quarry',k:'sight',p:2,s:'quarry',t:'',d:[]},
 radio1:{n:'Mast, north',k:'sight',i:'radio',p:1,s:'radio1',t:'',d:[]},radio2:{n:'Mast, east',k:'sight',i:'radio',p:1,s:'radio1',t:'',d:[]},radio3:{n:'Mast, west',k:'sight',i:'radio',p:1,s:'radio1',t:'',d:[]},
 // held by the administration
 hq:{n:'J.A.Y. Headquarters',k:'jay',p:3,s:'hq',t:'Twenty floors. On the top one the lamps are never out.',d:[],w:'J.A.Y. uniform'},
 embassy:{n:'Political Embassy',k:'jay',p:3,s:'embassy',t:'',d:[],w:'J.A.Y. uniform or a pass'},
 police_hq:{n:'Police headquarters',k:'jay',p:3,s:'police_hq',t:'',d:[],w:'J.A.Y. uniform'},
 barracks:{n:'Barracks',k:'jay',p:2,s:'barracks',t:'',d:[],w:'J.A.Y. uniform'},lab:{n:'Ekman Laboratory',k:'jay',p:3,s:'lab',t:'',d:[],w:'J.A.Y. uniform or laboratory coat'},plant:{n:'Neutraliser plant',k:'jay',p:2,s:'plant',t:'',d:[],w:'J.A.Y. uniform or laboratory coat'},
 depot:{n:'Vehicle depot',k:'jay',p:2,s:'depot',t:'',d:[],w:'J.A.Y. uniform'},helipad:{n:'Helipad',k:'jay',p:1,s:'helipad',t:'',d:[],w:'J.A.Y. uniform'},container_yard:{n:'Container yard',k:'jay',p:2,s:'container_yard',t:'',d:[],w:'J.A.Y. uniform or dock coat'},crane_dock:{n:'Crane dock',k:'jay',p:2,s:'crane_dock',t:'',d:[],w:'J.A.Y. uniform or dock coat'},
 fuel1:{n:'Fuel depot A',k:'jay',p:1,s:'fuel1',t:'',d:[],w:'J.A.Y. uniform'},fuel2:{n:'Fuel depot B',k:'jay',p:1,s:'fuel1',t:'',d:[],w:'J.A.Y. uniform'},fuel3:{n:'Fuel depot C',k:'jay',p:1,s:'fuel1',t:'',d:[],w:'J.A.Y. uniform'},
 prison:{n:'Prison',k:'jay',p:3,s:'prison',t:'Apparatus 9 stands in the east wing.',d:[],w:'J.A.Y. uniform'},airfield:{n:'Airfield',k:'jay',p:2,s:'airfield',t:'',d:[],w:'J.A.Y. uniform'},crash_site:{n:'The wreck in the woods',k:'jay',p:2,s:'crash_site',t:'An aircraft came down here in January and burned. Fenced off since.',d:[],w:'J.A.Y. uniform'},checkpoint_n:{n:'North checkpoint',k:'jay',i:'halt',p:2,t:'Papers and a look at your face.',d:[]},dock_gate:{n:'Dock gate',k:'jay',i:'halt',p:1,t:'',d:[]},
 substation1:{n:'Substation 1',k:'sight',p:0,s:'substation1',t:'',d:[]},substation2:{n:'Substation 2',k:'sight',p:0,s:'substation1',t:'',d:[]},substation3:{n:'Substation 3',k:'sight',p:0,s:'substation1',t:'',d:[]},substation4:{n:'Substation 4',k:'sight',p:0,s:'substation1',t:'',d:[]}
};
// pencilled by hand: [x, z, text, turn, smallest scale it shows at]
export const PENCIL=[[-150,112,'home. lift the door',-.05,1.1],[84,-104,'two at the door, always',-.06,1],[28,190,'back stairs, not watched?',.05,1.5],[-62,-402,'they check hands here',-.07,.8],[230,-262,'lights every 40 s',.04,1.2],[-300,408,'cold, but it floats',-.04,1.2],[-120,-118,'under the bridge: dry',.05,1.4],[232,20,'smells of rust, stay out',.04,1.6],[-236,-20,'bread at four',-.05,1.5],[560,-228,'nobody comes out',-.08,.6],[-600,-140,'tracks last a day here',.06,.6],[-300,-722,'where it started',-.05,.5]];
// ink drawings, in the order they stand on the sheet
export const SHEET={n:['church','hq','embassy','casino','theatre','hotel','plaza','newsroom','broadcast','court','bank','police_hq','foundry','garage','scrapyard','fuel1','substation1','lab','greenhouse','dome','plant','pumping_station','barracks','helipad','depot','school','estate','gym','customs','cannery','fishmarket','crane_dock','container_yard','metro_c','ship','ferry','bridge_n','bridge_s','radio1','farm','cabin','prison','refuge','airfield','quarry','crash_site'],size:176,cols:10,src:'assets/ui/places.webp'};
export const WSHEET=['pistol','pistol_s','revolver','smg','rifle','carbine','shotgun','autoshotgun','sniper','lmg','launcher','foamgun','knife','axe','crowbar','grenade','molotov','smoke'],VSHEET=['sedan','sedan2','suv','van','pickup','truck','bus','patrol','apc','tank','boat','heli'];
export const picStyle=k=>{const i=SHEET.n.indexOf(k);return i<0?'':`background-image:url(${SHEET.src});background-size:${SHEET.cols*100}% auto;background-position:${(i%SHEET.cols)*100/(SHEET.cols-1)}% ${Math.floor(i/SHEET.cols)*100/(Math.ceil(SHEET.n.length/SHEET.cols)-1)}%`};
// a weapon or vehicle as a stencil in the current text colour
export const stencil=(k,cls='')=>{let i=WSHEET.indexOf(k),f='weapons',r=6;if(i<0){i=VSHEET.indexOf(k);f='vehicles';r=4}if(i<0)return'';return`<span class="sten ${cls}" style="--m:url(${new URL('assets/ui/'+f+'.webp',document.baseURI)});--x:${(i%3)*50}%;--y:${Math.floor(i/3)*100/(r-1)}%;--r:${r*100}%" aria-hidden="true"></span>`};
