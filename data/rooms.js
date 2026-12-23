// What is said, written and heard behind the city's doors. Pure data for js/world/rooms.js.
// Which room a street sign leads to: [template, options, name shown on entering]
export const SIGN_ROOM={Bageri:['bakery',{shop:'rm_food'},'Bakery'],'Café Lind':['bakery',{cafe:1,shop:'rm_food'},'Café Lind'],'Krog 11':['bar',{shop:'rm_bar',name:'Krog 11'},'Krog 11'],'Frisör':['barber',{},'Barber'],'Tandläkare':['clinic',{dentist:1},'Dentist'],
 Apotek:['shop',{kind:'medicine',shop:'rm_med',name:'Pharmacy'},'Pharmacy'],Optik:['shop',{kind:'medicine',name:'Optician'},'Optician'],Livs:['shop',{kind:'food',shop:'rm_food',name:'Corner shop'},'Corner shop'],Kiosk:['shop',{kind:'tobacco',shop:'rm_food',name:'Kiosk'},'Kiosk'],Tobak:['shop',{kind:'tobacco',name:'Tobacconist'},'Tobacconist'],
 'Järnhandel':['shop',{kind:'hardware',name:'Ironmonger'},'Ironmonger'],Cykel:['shop',{kind:'hardware',name:'Bicycle shop'},'Bicycle shop'],Skor:['shop',{kind:'shoes',name:'Shoe shop'},'Shoe shop'],Bokhandel:['shop',{kind:'books',name:'Bookshop'},'Bookshop'],Foto:['shop',{kind:'electro',name:'Photographer'},'Photographer'],Elektro:['shop',{kind:'electro',name:'Electrical shop'},'Electrical shop'],
 'Radio & TV':['shop',{kind:'electro',name:'Radio shop'},'Radio shop'],Blommor:['shop',{kind:'flowers',name:'Florist'},'Florist'],Mode:['shop',{kind:'clothes',name:'Outfitter'},'Outfitter'],Bank:['office',{},'Savings bank']};
// Doors at named places: template, options, name. `open` places never lock.
export const POI_ROOM={gunsmith:['gunsmith',{},'Gunsmith'],clinic:['clinic',{},'Clinic'],launderette:['launderette',{},'Launderette'],bakery:['bakery',{},'Bakery'],bar:['bar',{},'Krog 11'],casino:['casino',{},'Casino Norden'],hotel:['hotel',{},'Hotel Varn'],police_hq:['police',{open:1,prisoner:1},'Police headquarters, front desk'],
 school:['school',{},'School 14'],gym:['gym',{},'Boxing hall'],garage:['garage',{},"Tomas's garage"],bank:['office',{},'Riksbank, counter staff'],newsroom:['office',{},'Information Office, third floor'],court:['office',{},'Court registry'],phone_exchange:['office',{},'Telephone exchange']};
// Extra shops used by rooms, same shape as SHOPS in ui.js
export const ROOM_SHOPS={rm_food:{name:'Shop',kind:'food'},rm_med:{name:'Pharmacy',kind:'heal'},rm_bar:{name:'Krog 11',kind:'rumour'}};
// Letters and papers left lying about. once each per game. at = templates that suit it (none = anywhere)
export const NOTES=[
 {k:'gloves1921',t:'Copy of a letter, 1921',at:['church','flat_rich','office','school'],b:'To the Harbour Board. I have now worked beside them for two winters. Not one of my men has been harmed since the gloves were issued. I ask the Board to consider that the gloves were enough, and that the fence is not needed. — E. Lind, foreman'},
 {k:'winter1918',t:'Page from a parish book',at:['church'],b:'Burials, November 1918 to March 1919. We stopped writing the names in January because the ink froze and because there were too many. The figure sent to the city was nine thousand. It includes those from the ships. It does not include the children.'},
 {k:'bridge',t:'Unsent letter',at:['flat_poor','flat_rich','flat_empty'],b:'Dear Marta, they gave us back his watch. It has stopped at ten past eight, which is wrong, because I heard the bridge go at quarter to. I told the man from the inquiry. He wrote it down, and then he drew a line through it.'},
 {k:'delegation',t:'Hotel laundry list',at:['hotel','launderette'],b:'Seven gentlemen’s shirts, collars soft, for the seventh floor. Returned unclaimed 10 January. The desk says the party was expected and never came. The desk has been told to say there was no booking.'},
 {k:'embassy_linen',t:'Delivery note',at:['launderette','warehouse','hotel'],b:'Political Embassy, basement entrance. Six sets of bedding, six gowns. Was seven. Do not go below the second landing. Leave the trolley and ring.'},
 {k:'school14',t:'Class register, School 14',at:['school'],b:'Present: 19. Absent: 6. Reason for absence: “moved”, in the same handwriting for all six. Under the cover, in pencil: four of them did not move. They are in the room behind the gymnasium and they need shoes.'},
 {k:'aunt',t:'Note under a cup',at:['flat_poor','flat_empty'],b:'If you are reading this we have gone to my sister’s. The people upstairs are quiet and pay on time. If a man with a clipboard asks, there is nobody upstairs.'},
 {k:'medicine',t:'Pharmacist’s order book',at:['shop','clinic'],b:'Burn dressings, 40. Burn dressings, 40. Burn dressings, 60. Nobody in this street has been burned since the tram fire. I have stopped asking and I have stopped charging.'},
 {k:'ration',t:'Letter to a landlord',at:['flat_poor'],b:'Sir, the stove has been cold since the ninth. I have a child of two. I know that the fuel goes to the depots first. I would only like to know whether we are second.'},
 {k:'guard',t:'Letter home',at:['police','barracks','bar'],b:'Mum, it is colder than at home but the soup is all right. We stand by the bridge and look at people’s hands. Most of them have ordinary hands. I have not told anyone this but I now look at my own.'},
 {k:'custody',t:'Custody sheet',at:['police'],b:'Received 23:10. Male, registry number on left cuff cut away. Gloves removed and logged. No interpreter. Transferred 04:00 to Apparatus 9 list. Reason: “space”.'},
 {k:'a9',t:'Carbon copy',at:['office','police'],b:'Re: Apparatus 9. Accounts asks again under which heading this machine is to be entered. It is not plant, it is not medical, and Legal will not have it under Buildings. Suggest “Miscellaneous”.'},
 {k:'renner_stock',t:'Stock card',at:['warehouse','garage'],b:'Tank track pins, winter grade. Delivered 400. Fitted 90. Balance 310. Counted 12. The Major has been informed that rats do not eat steel.'},
 {k:'dock',t:'Note pinned to a crate',at:['warehouse'],b:'Night shift: the third row is not to be moved whatever the paper says. If it coughs, cough back.'},
 {k:'menu',t:'Back of a menu',at:['bar','bakery'],b:'Thursday, after closing. Bring bread, not flags. Come in ones and twos. If the lamp in the window is out, walk on and buy your bread somewhere else.'},
 {k:'odds',t:'Betting slip',at:['casino','bar','gym'],b:'Curfew lifted before Easter: 9 to 1. Before midsummer: 5 to 1. Ever: evens. No bets taken on the trial.'},
 {k:'boxer',t:'Training diary',at:['gym'],b:'Two rounds with the new man. Never saw his face. Kept his gloves on in the shower room. Hits like a door. Paid his subscription for the year in small coins and thanked me for the heating.'},
 {k:'barber',t:'Appointment book',at:['barber'],b:'14:00 Capt. Reyes, shave. Talks to the mirror. Asked me whether a man who runs into a fire to get other people out can be the man who lit it. I said I only do hair.'},
 {k:'choir',t:'Choir list',at:['church'],b:'Altos: two. Tenors: one, and he is seventy. We will sing it anyway. The person who stands behind the pillar on Sundays knows all the words and may come and stand with us.'},
 {k:'grandmother',t:'Recipe card',at:['bakery','flat_poor','flat_rich'],b:'Grandmother’s rye, for eight. In the bad winter she made it for eleven and never said who the other three were. She said they had cold hands and good manners.'},
 {k:'tele',t:'Exchange log',at:['office'],b:'01:14 Embassy to airfield, 40 seconds. 01:15 Airfield to Embassy, 6 seconds. 01:16 all lines to the Council side closed “for ice”. There was no ice on the lines. I walked out and looked.'},
 {k:'flowers',t:'Florist’s order',at:['shop'],b:'For Kessel Bridge, the eleventh of February. 212 white, as every year. And one green, left separately, no card, paid in advance. Sixth year running.'},
 {k:'suitcase',t:'Label tied to a suitcase',at:['hotel','flat_empty'],b:'IRENA 0051. Hold until called for.'},
 {k:'tenants',t:'Caretaker’s list',at:['flat_empty','flat_poor','flat_rich'],b:'2nd floor left: moved. 2nd floor right: moved. 3rd floor left: moved. The post still comes for them. I put it in the stove, and I read it first, and I am sorry about both.'},
 {k:'mechanic',t:'Job sheet',at:['garage'],b:'Patrol car 31. Complaint: heater stuck on, crew sleepy. Cause: found nothing wrong. Crew asked me to write “under repair, one week”. It is snowing. I wrote two.'},
 {k:'child',t:'Child’s drawing',at:['flat_poor','school'],b:'Four people outside a house. Three have pink hands and one has green hands. All four are holding hands. Underneath, in an adult’s writing: do not show this at school.'},
];
// Radio programmes, chosen between headlines. s = speaker in SPEAKERS
export const RADIO=[
 {s:'Novak',t:'This is Varnholm Today. Curfew is at twenty-two hundred. Please carry your papers, and please keep your hands visible in queues.'},
 {s:'Novak',t:'Snow until Thursday. The Office reminds listeners that green stains on ice should be reported and not touched.'},
 {s:'Novak',t:'Fuel coupons for this week are valid until Sunday. Households with a spare room must register it.'},
 {s:'Novak',t:'Friday is the anniversary of Kessel Bridge. There will be one minute of silence at a quarter to eight.'},
 {s:'Station Six',t:'You’re listening to Six. We move every night, so if we stop in the middle, that’s all it is.',six:1},
 {s:'Station Six',t:'A message for the lady on Tannery Row: your brother arrived. That’s the whole message.',six:1},
 {s:'Station Six',t:'Three patrol cars on the ring road tonight. Two of them asleep. Wear a scarf anyway.',six:1}];
// Ruth on the set in the flat. The first whose test passes is used once, then the rest repeat.
export const RUTH=[
 {k:'r0',t:'The lease is paid until June, in the name of a piano tuner. Nobody on that stair owns a piano. Keep it that way.'},
 {k:'r1',t:'Everything on the wall was signed for. Bring back what you can, and don’t tell me what you can’t.'},
 {k:'r2',t:'The cellar comes out two streets west. Use the stairs when you’re clean and the cellar when you aren’t.'},
 {k:'r3',t:'Six of them are alive, Elias. I have that from two people who don’t know each other. Sleep if you can.'},
 {k:'r4',t:'Wash before you sit on the furniture. That isn’t vanity. It dissolves the chair, and they’d find the chair.'},
 {k:'r5',t:'I’m here. Nothing new on the wire. Eat something.'}];
export const LINES={
 keeper:{hi:['Shut the door, you’re letting the street in.','Evening. Coupons or cash?','Take your time. It’s warmer in here than out there.','We’ve got what’s on the shelves. The lorry didn’t come.','Tell me if you want something from the top.'],night:['We’re closed. Oh. You had better come in, then.','Quickly. The curfew van goes past at ten.'],
  rob:['Take it. Take it and go.','All right. All right. It’s open.','There’s a week in there. That’s all there is.','My father had this till. Just take it.'],empty:['There’s nothing left in it.'],armed:['Put that away. Please.','Not in here. There are people in here.'],green:['You’ve no gloves on. Do you know you’ve no gloves on?','I didn’t see your hands. Put them away and I didn’t see them.']},
 barber:['Sit, if you like. I don’t ask men to take off their scarves.','The captain comes in on Tuesdays. Today isn’t Tuesday.','I cut what I can see. The rest isn’t my business.'],
 hotel:['We’ve rooms on the first and second. The seventh floor is closed.','Sign any name you like. Everyone does.','Breakfast is at seven. It’s bread.'],
 gym:['You want to hit something? The bag doesn’t report anyone.','Gloves on in the ring. House rule. Suits everybody.','Thursday’s off. One of the boxers was moved.'],
 customer:['I only came in to get warm.','They want papers for sugar now.','Don’t stare. He’s just got a scarf on. So have I.','My coat’s still wet from yesterday.','Did you hear the siren? No, before that one.','He says it’s fresh. It says January on it.','I don’t talk politics in shops.'],
 drinker:['I drove a tram for thirty years. Now I walk.','Sit down or stand up, but don’t hover.','There’s a man at the end who listens. Talk about football.','I’ll have the one, and then I’ll have the other one.','My round. No? Good.'],
 gambler:['Black. It’s been black all night.','I’m not losing. I’m waiting.','The house buys the drinks. Think about why.'],
 patient:['I’ve been here since nine.','It’s only a cough. It’s everybody’s cough.','The doctor’s good. She doesn’t write everything down.'],
 worker:['Are you the man about the heating?','You’re not on my list. But then the list’s from November.','If anyone asks, I was at my desk.','Mind the floor, it’s wet.','They cut the shift again.'],
 teacher:['Visitors sign the book. I’d rather you didn’t, actually.','Nineteen today. It was twenty-five.','If you’re from the Office, the maps have been changed. If you aren’t, they haven’t.'],
 boxer:['Hands up. Higher. Chin down.','You’re standing like someone who’s been shot at.'],
 cashier:['Chips are twenty. We don’t change them back after eleven.','Behind the line, please.'],
 seller:['Cabbage. Potatoes. Cabbage again.','Last of the herring. Smell it, go on.','Two for thirty. For you, two for thirty.','The eggs are real. I’ve seen the hen.'],
 priest:['The door isn’t locked. It never has been.','Sit where you like. Behind the pillar is popular.','I bury whoever they bring me. I’ve stopped asking for the form.'],
 hider:['Please. They said nobody came down here at night.','I’m not supposed to talk. Have you got any bread?'],
 squatter:['There’s room. Mind the hole by the window.','I was a clerk. I had a stamp of my own.','They cleared this floor in one night. You can still see where the pictures were.'],
 prisoner:['They took my gloves so I can’t touch anything. I’ve been standing for nine hours.','Two on the desk. One of them’s asleep. Please.'],freed:['Which way? No, don’t tell me. If they ask me I shan’t know.'],
 family:['You’re one of us. You are, aren’t you? You don’t shiver.','My mother’s number was in the seven hundreds. She taught in this street.','We go out one at a time. On Sundays it’s my turn.','The boy asks what the sun’s like on your face. I say it’s like a scarf.'],familyGift:['It’s for the stove. Thank you. We’ll say it was a cousin.'],familyScared:['Don’t bring them here. Please. There’s a child.'],
 resident:{wake:['Who’s there? Who is that?','Is someone there? Per?','What are you doing in my house?'],scared:['Take what you want. Please don’t come any closer.','I haven’t seen your face. I’m not looking at your face.','There’s nothing here. There really is nothing here.'],loyal:['I’m ringing them. I’m ringing them now.','You people. Coming in here. I’m calling the police.','Hello? Police? There’s a man in my flat. Yes, now.'],kind:['Oh. It’s you. The one they’re looking for. Close the door.','You’ll freeze. Sit down, the pan’s still warm.','They were on the stairs at six. They’ll be back at eight.'],hide:['Into the back. Lie flat and don’t breathe near the door.','In there, behind the coats. I’ll do the talking.'],hid:['They’ve gone. He even wiped his boots.'],day:['Did you want my husband? He’s at work.','If it’s about the rent, I posted it.','You’ve got the wrong floor.'],saved:['They had my drawers out on the floor. Take this. Take it.'],searched:['There’s nobody here. I’ve told you, there’s nobody here.'],guest:['This is my room. I paid for the week.','Is it housekeeping?']},
 search:['Pull the bed out. All the way out.','Whose coat is this? This is a man’s coat.','Kitchen’s clear. Check behind the stove.'],
 police:['You can’t be back here.','Desk’s that way. Papers in your hand, please.','If it’s about a dog, it’s the other counter.'],
 guard:['Closed. Come back at eight.','Who let you up?'],
 follow:['In here! He went in here!','Clear the door! Go, go!','Check behind the counter!']};
