// Side quests: small stories about people of the city. Several of them come back in later missions, in the news and in the street.
export default [
{ id: "s01", act: 0, title: "Wednesday Wash", start: "launderette", from: "nils", time: "day", weather: "snow", needs: { flag: "done_m01" }, line: "Agnes has three bundles of clean sheets and nobody to take them round.",
  brief: [["Nils", "Agnes at the launderette is seventy-four and her delivery boy's been lifted. She's got a cart of clean sheets and nobody to push it."], ["Nils", "I said I knew a man who counts things. Don't make me regret it."]],
  rules: {},
  steps: [
    { t: "enter", interior: "in_launderette", at: "launderette", obj: "Go into the launderette" },
    { t: "talk", at: "in_launderette:counter", npc: "Agnes Moe", char: "civ_f3", obj: "Talk to the woman behind the counter", lines: [["Agnes", "You're the one who counts. Good. There's three bundles. Count them."], ["Elias", "Three."], ["Agnes", "He was fifteen minutes late, that boy, every Wednesday of his life. On Tuesday they took him out of the queue, because his hands were cold and he had them in his sleeves."], ["Elias", "Did he come back?"], ["Agnes", "He came back. He doesn't deliver now. He sits in his mother's kitchen and he won't have anybody behind him."], ["Agnes", "Clinic, church, theatre. In that order. And don't put them down in the wet."]] },
    { t: "collect", items: [{ at: "in_launderette:back", label: "Three bundles of sheets", what: "bundle" }], obj: "Take the bundles from the back" },
    { t: "exit", at: "launderette", obj: "Take the wash out" },
    { t: "enter", interior: "in_clinic", at: "clinic", obj: "Clinic first. Go in" },
    { t: "use", do: "place", at: "in_clinic:linen", label: "Put the first bundle on the shelf", time: 2, prop: "bundle", obj: "Put the first bundle on the linen shelf", say: [["Elias", "There's a hole burnt in this one. The size of a palm. Somebody's darned it."]] },
    { t: "exit", at: "clinic", obj: "On to the church" },
    { t: "enter", interior: "in_church", at: "church", obj: "Go into the church" },
    { t: "use", do: "place", at: "in_church:vestry", label: "Leave the second bundle by the vestry", time: 2, prop: "bundle", obj: "Leave the second bundle by the vestry door", say: [["Elias", "Another one. Same stitches."]] },
    { t: "exit", at: "church", obj: "The last one is for the theatre" },
    { t: "enter", interior: "theatre_int", at: "theatre", obj: "Go in by the stage door" },
    { t: "use", do: "place", at: "theatre_int:b", label: "Leave the last bundle in the dressing room", time: 2, prop: "bundle", obj: "Put the last bundle in the dressing room" },
    { t: "exit", at: "theatre", obj: "Leave" }
  ],
  outro: [["Elias", "Your sheets have holes in them, Mrs. Moe. Burn holes."], ["Agnes", "Moths."], ["Elias", "Moths."], ["Agnes", "We get a lot of moths. Come on Wednesday. Be late, if you like."]],
  reward: { cash: 240, rep: 6, unlock: ["safehouse:launderette"], text: "There is a cot behind the dryers. It is warm. Agnes charges for it." } },

{ id: "s02", act: 0, title: "Bread Queue", start: "bakery", from: "tomas", time: 6.8, weather: "snow", needs: { flag: "done_m01" }, line: "The bakery is shut as a punishment. Tomas wants the bread to reach the queue after all.",
  brief: [["Tomas", "They've shut the bakery on Klockgatan. Somebody in the queue wouldn't show his hands, so nobody in the queue gets bread. That's the rule now."], ["Tomas", "The bread's still baked, mind you. It goes to the depot canteen in a van. Two men and a van."]],
  rules: {},
  steps: [
    { t: "talk", at: "bakery", npc: "Johan", char: "civ_m1", obj: "Talk to the baker outside his shop", lines: [["Johan", "I'm not open. I'm baked, but I'm not open."], ["Elias", "Who was it? In the queue."], ["Johan", "An old boy with arthritis. He couldn't get his gloves off. He was trying to, that's what I can't get out of my head. He was biting at them."], ["Johan", "Four hundred loaves. It goes past my window at seven every morning, to people who've had breakfast."]] },
    { t: "chase", vehicle: "van", path: ["market", "square", "bank", "foundry", "depot"], hp: 130, obj: "The canteen van leaves from the market. Stop it" },
    { t: "steal", vehicle: "van", at: { poi: "bank", dx: 10, dz: 8 }, obj: "There is a second van behind it, and the driver has run. Take it" },
    { t: "choice", flag: "bread", text: "Four hundred loaves, still warm. The black market behind the scrapyard pays three crowns each.", obj: "Choose where the bread goes", options: [{ id: "queue", label: "Back to the queue", say: [["Elias", "They'll still be standing there. Nobody leaves a queue in this town."]] }, { id: "sold", label: "Sell it", say: [["Elias", "Twelve hundred crowns. That's a week of petrol and two sets of papers."]] }] },
    { t: "drive", to: "bakery", vehicle: "van", minHp: 20, heat: 1, needs: { flag: "bread", is: "queue" }, obj: "Take the bread back to Klockgatan" },
    { t: "drive", to: "scrapyard", vehicle: "van", minHp: 20, heat: 1, needs: { flag: "bread", is: "sold" }, obj: "Take the bread to the scrapyard" }
  ],
  outro: [["Johan", "He came back, the old boy. He took one loaf and he paid for it. I couldn't stop him.", { flag: "bread", is: "queue" }], ["Tomas", "I heard about the bread. I'm not saying anything. We needed the papers.", { flag: "bread", is: "sold" }], ["Tomas", "I'm just saying I heard.", { flag: "bread", is: "sold" }]],
  reward: { cash: 300, rep: 8, unlock: ["item:cash:1"], text: "Nobody on Klockgatan has seen anything." } },

{ id: "s03", act: 0, title: "Bycatch", start: "fishmarket", from: "nils", time: "dawn", weather: "fog", needs: { flag: "done_m02" }, line: "Gunnar has something in his net that he will not name on the telephone.", giver: "Gunnar",
  brief: [["Nils", "Gunnar's got something in his net and he won't say what on the telephone. He asked for you. He doesn't ask for people."]],
  rules: {},
  steps: [
    { t: "talk", at: "pier", npc: "Gunnar", char: "civ_m5", obj: "Meet Gunnar on the pier", lines: [["Gunnar", "He's under the sail. I've covered his face. I didn't know if you people do that."], ["Elias", "We do."], ["Gunnar", "Third one since Christmas. They come off the prison road, at the bend. The current brings them to me."], ["Gunnar", "The first two I rang the police. They came and thanked me, and they weighed him. In front of me. Like cod."]] },
    { t: "work", order: true, items: [{ do: "lift", at: { poi: "pier", dx: 3, dz: 2 }, what: "sail", label: "Lift the sail" }, { do: "search", at: { poi: "pier", dx: 3, dz: 2 }, what: "body", label: "Look for his number", say: [["Elias", "Two thousand and ninety-three. Three digits off somebody I trained with."], ["Elias", "His pockets are sewn shut. He did that himself. So that nobody could put anything in them."]], look: "bheem_m" }, { do: "wrap", at: { poi: "pier", dx: 3, dz: 2 }, what: "sail", label: "Wrap him in the sail" }], obj: "Find out who he was" },
    { t: "steal", vehicle: "boat", at: "pier", aboard: { npc: "Gunnar", char: "civ_m5" }, cargo: true, obj: "Get into the boat. Gunnar has him aboard" },
    { t: "goto", at: { poi: "ferry", dx: 10, dz: 60 }, r: 30, vehicle: "boat", obj: "Take him out past the ferry, where the current goes the other way" },
    { t: "still", say: [["Gunnar", "Is there something you say?"], ["Elias", "The number. And then 'you can stand down now.'"], ["Gunnar", "Go on, then."], ["Elias", "Two thousand and ninety-three. You can stand down now."]], obj: "Stop the engine and give him to the water" },
    { t: "goto", at: "pier", r: 40, vehicle: "boat", obj: "Take Gunnar home" }
  ],
  outro: [["Gunnar", "I'll do it the same way with the next one. If I've got it right."], ["Elias", "You've got it right."], ["Gunnar", "I hope I don't get good at it."]],
  reward: { cash: 200, rep: 8, unlock: ["perk:heel2"], text: "Gunnar gave you his spare boots, two sizes up. You can get out of them fast." } },

{ id: "s04", act: 0, title: "Off Duty", start: "bar", from: "sergei", time: "night", weather: "clear", needs: { flag: "done_m02" }, line: "A constable drinks alone in the wrong bar and talks too much. Sit down with him.",
  brief: [["Sergei", "There is a constable who has been drinking in the wrong bar for three evenings. He talks, and nobody sits near him."], ["Sergei", "He is our size. One could do worse than to be kind to him."]],
  rules: { noKill: true },
  steps: [
    { t: "enter", interior: "in_bar", at: "bar", obj: "Go into the bar" },
    { t: "talk", at: "in_bar:counter", npc: "Constable Rolf Lie", char: "civ_m4", obj: "Sit down next to the constable", lines: [["Rolf", "You don't want to sit there. I'm police."], ["Elias", "I'm off duty too."], ["Rolf", "We had a man in on Monday. A roofer. Somebody rang and said he was one of them. They had him four hours, to find out."], ["Elias", "And was he?"], ["Rolf", "He was a roofer."], ["Rolf", "I held his arm. He kept telling me about a leak he'd been meaning to do on our station. He said it like that would help."]] },
    { t: "choice", flag: "rolf", text: "He turns his glass round by the rim. \"What would you do?\" he says. \"If it was you.\"", obj: "Answer him", options: [{ id: "home", label: "\"Go home. Don't go back on Monday.\"", say: [["Rolf", "They'd come and ask why."], ["Elias", "Yes. And you'd tell them you had a leak."], ["Rolf", "...Ha."]] }, { id: "stay", label: "\"Stay. Be the one who writes it down.\"", say: [["Rolf", "Write it down for who?"], ["Elias", "There'll be a day when somebody asks for it. There's a sergeant called Dahl who might show you how."]] }] },
    { t: "exit", at: "bar", obj: "Walk him out" },
    { t: "escort", char: "civ_m4", npc: "Rolf", n: 1, to: "tram_stop", hp: 100, obj: "Walk Rolf to his tram" },
    { t: "collect", items: [{ at: "tram_stop", label: "His uniform, in a paper bag", what: "coat" }], obj: "He has left a paper bag on the bench. Pick it up" }
  ],
  outro: [["Rolf", "I've got a spare. They gave us two. As if you'd need to change."], ["Sergei", "A constable's tunic, and it is even pressed. You have a gift, Mr. Vall."]],
  reward: { cash: 200, rep: 8, unlock: ["disguise:police"], text: "A police uniform. It still has a tram ticket in the pocket." } },

{ id: "s05", act: 0, title: "Sanctuary", start: "church", from: "pavel", time: "night", weather: "blizzard", needs: { flag: "done_m04" }, line: "A boy with a rifle is asleep under the church organ, and somebody is coming for him.",
  brief: [["Pavel", "I sweep a church, as you know. This evening there was somebody asleep under the organ."], ["Pavel", "He is nineteen and he has a rifle. I've put the kettle on and I'm standing between him and the door."]],
  rules: {},
  steps: [
    { t: "enter", interior: "in_church", at: "church", obj: "Go into St. Birgitta's" },
    { t: "talk", at: "in_church:gallery", npc: "Emil", char: "trooper", obj: "Go up to the boy under the organ. Keep your hands in sight", lines: [["Emil", "Don't. I've got it loaded. I think I have."], ["Elias", "The catch is on. You're all right. So am I."], ["Emil", "They gave us a street to do. I had the end house. There was a man in the bath with his clothes on, with the water running, so we wouldn't smell him."], ["Emil", "He looked at me and he put his finger up, like that. Sh. And I shut the door. And then the sergeant opened it."], ["Elias", "What do you want to do, Emil?"], ["Emil", "I want to go to my gran's. She's on the ferry road. She thinks I'm in the signals."]] },
    { t: "exit", at: "church", obj: "Get him out of the church" },
    { t: "evade", at: "church", squad: [["trooper", 3]], time: 45, obj: "His section is out looking for him. Keep out of their way until they move on" },
    { t: "escort", char: "trooper", npc: "Emil", n: 1, to: "fishmarket", hp: 110, heat: 1, obj: "Walk Emil to the fish market" },
    { t: "use", at: "fishmarket", label: "Put the rifle in the harbour", time: 2, prop: "rifle", quiet: true, obj: "He can't take the rifle to his grandmother's. Get rid of it", do: "throw" }
  ],
  outro: [["Emil", "What do I tell her?"], ["Elias", "Tell her you were in the signals."], ["Emil", "You didn't ask me if I'd told them about you. In the church. Your hand was smoking on the rail."], ["Elias", "Did you?"], ["Emil", "I shut the door."]],
  reward: { cash: 200, rep: 10, unlock: ["ally:emil"], text: "Emil will warn you when his old section is about." } },

{ id: "s06", act: 0, title: "Five Faces", start: "theatre", from: "lena", time: "dusk", weather: "snow", needs: { flag: "done_m08" }, line: "Lena has five faces ready, and five people wait for them behind a checkpoint.",
  brief: [["Lena", "I've got five faces drying and five people waiting for them, and there's a checkpoint between the two."], ["Lena", "They'll search a van. They won't mind a theatre van. Nobody's ever been afraid of a wig."]],
  rules: {},
  steps: [
    { t: "enter", interior: "theatre_int", at: "theatre", obj: "Go in by the stage door" },
    { t: "talk", at: "theatre_int:c", npc: "Lena Brandt", char: "civ_f1", obj: "Talk to Lena in the workshop", lines: [["Lena", "This one's a schoolteacher. This one drives a crane. I never meet them, I just get a photograph and a hat size."], ["Elias", "Whose was mine?"], ["Lena", "Nobody's. I made you up. I was trying to do someone you'd forget."], ["Lena", "Four hundred a face, and I open the window after. My brother's in the police. He brought one home in a bag once, to show me, because I do noses. It was still warm."], ["Lena", "It was better than mine. That's when I started. The ears are my father's, I hope you don't mind."]] },
    { t: "collect", items: [{ at: "theatre_int:c", label: "A hat box, five faces in tissue paper", what: "box" }], obj: "Take the hat box" },
    { t: "exit", at: "theatre", obj: "Take it out to the van" },
    { t: "steal", vehicle: "van", at: "theatre", obj: "Get into the theatre's van" },
    { t: "drive", to: "bridge_n", vehicle: "van", rules: { noAlarm: true }, obj: "Drive to the checkpoint on the north bridge. Slowly" },
    { t: "talk", at: "bridge_n", npc: "Corporal", char: "police", obj: "Get out and talk to the corporal", lines: [["Corporal", "What's in the box?"], ["Elias", "Faces."], ["Corporal", "...Is that a joke?"], ["Elias", "It's 'The Merry Widow'."], ["Corporal", "Christ, they're good. Look at this one. Lars! Lars, look, it's your wife!"], ["Corporal", "It's gone soft. Why's it warm?"], ["Elias", "It was next to the heater. Please don't, you'll get fingerprints on her."]] },
    { t: "drive", to: "school", vehicle: "van", obj: "Take the box to the school caretaker" }
  ],
  outro: [["Lena", "He put one ON? ...Which one?"], ["Elias", "The schoolteacher."], ["Lena", "Then she'll have to be careful whom she smiles at on the north bridge. He may think he knows her."]],
  reward: { cash: 400, rep: 8, unlock: ["disguise:civilian"], text: "Lena has made you an ordinary coat for an ordinary man." } },

{ id: "s07", act: 0, title: "Ice Road", start: "scrapyard", from: "tomas", time: "night", weather: "clear", needs: { flag: "done_m01" }, line: "Beat Kaja in the Saturday race round the scrapyard. The prize is fuel cards.",
  brief: [["Tomas", "There's a race, Saturdays, round the scrapyard. The prize is fuel cards. I need fuel cards."], ["Tomas", "The one to beat is called Kaja. She's twenty-two and she drives like she's got a train to catch."]],
  rules: {},
  steps: [
    { t: "race", points: ["scrapyard", "depot", "foundry", "railyard", "scrapyard"], time: 150, rivals: 2, obj: "Win the first heat" },
    { t: "talk", at: "scrapyard", npc: "Kaja", char: "civ_f4", obj: "Kaja wants a word", lines: [["Kaja", "You brake too late and you don't swear. Who are you?"], ["Elias", "I count crates."], ["Kaja", "I need this one. The final. There's a man in the permit office who'll sign my dad out for forty fuel cards, and I've got thirty."], ["Elias", "So do I. Need it."], ["Kaja", "Yeah. Everybody says that. I just thought I'd tell you before I put you in a wall."]] },
    { t: "race", points: ["scrapyard", "viaduct", "railyard", "foundry", "bridge_s", "scrapyard"], time: 190, rivals: 3, obj: "Run the final" },
    { t: "choice", flag: "kaja", text: "You have the ten cards in your hand. Kaja is sitting on her bonnet, not looking at you.", obj: "Choose", options: [{ id: "gave", label: "Give her the cards", say: [["Kaja", "...What do you want for them?"], ["Elias", "What's your father like?"], ["Kaja", "He's awful. He sings in the car. I'll tell him you said hello."]] }, { id: "kept", label: "Keep them", say: [["Kaja", "No, that's fair. You won. That's what winning is."]] }] }
  ],
  outro: [["Tomas", "You won ten fuel cards and you haven't got any fuel cards.", { flag: "kaja", is: "gave" }], ["Elias", "No.", { flag: "kaja", is: "gave" }], ["Tomas", "There's a car outside with your name on it. Well. Somebody's name. She said you'd brake better in hers.", { flag: "kaja", is: "gave" }], ["Tomas", "Ten cards. That's the van till March. She sold her car this morning, that girl. I bought it. I didn't know what else to do.", { flag: "kaja", is: "kept" }]],
  reward: { cash: 500, rep: 6, unlock: ["vehicle:sedan2"], text: "Kaja's car is in the garage." } },

{ id: "s08", act: 0, title: "Retired Dog", start: "park", from: "nils", time: "day", weather: "fog", needs: { flag: "done_m03" }, line: "An old dog handler walks a lead without a dog. He knows where the dog is.",
  brief: [["Nils", "There's an old boy walks round the park every day with a dog lead and no dog. Used to be a handler for J.A.Y. He asked my sister if she knew anybody who can open doors."]],
  rules: {},
  steps: [
    { t: "talk", at: "park", npc: "Einar", char: "civ_m5", obj: "Talk to the man with the lead", lines: [["Einar", "I know. There's no dog on it. I'm not mad, I just can't walk without it now."], ["Einar", "Six years we did the trains, Birk and me. She'd sit down next to one of them. That's all she did. She'd sit, and look up at me, dead pleased."], ["Einar", "I don't care for you people. I've seen a field after. But last winter she sat down next to a lad of about nine, and I wrote 'no find.'"], ["Einar", "They checked. They shot her in the yard, because she was faulty. She wasn't faulty."], ["Elias", "What do you want fetched?"], ["Einar", "Her collar. It's on a nail in the kennel office. It's got her name on it and I paid for that myself."]] },
    { t: "pick", at: "kennels", label: "Pick the lock of the kennel office", level: 2, rules: { noAlarm: true }, obj: "The kennels are behind the barracks. Pick the lock of the office" },
    { t: "enter", interior: "in_kennels", at: "kennels", rules: { noAlarm: true }, obj: "Go into the kennel office" },
    { t: "collect", items: [{ at: "in_kennels:hook", label: "Birk's collar", what: "collar" }, { at: "in_kennels:desk", label: "The kennel book", what: "book" }], rules: { noAlarm: true }, obj: "Find the collar" },
    { t: "exit", at: "kennels", rules: { noAlarm: true }, obj: "Leave the kennels" },
    { t: "talk", at: "park", npc: "Einar", char: "civ_m5", obj: "Give him the collar", lines: [["Elias", "I read the kennel book. 'No find.' You wrote it nineteen times that winter."], ["Einar", "Well. My eyes aren't good."], ["Einar", "She'd have sat down next to you, you know. She'd have been that pleased."], ["Elias", "Yes. I think she would."], ["Einar", "...Walk round with me once. You needn't say anything."]] }
  ],
  outro: [["Einar", "You put your heel down too hard. She used to hear people by it. Roll it. Like that. Like that, now nobody'd know you were there."]],
  reward: { cash: 150, rep: 8, unlock: ["perk:quiet"], text: "Einar taught you to walk so that a dog would not lift its head." } },

{ id: "s09", act: 0, title: "Room Six", start: "hotel", from: "sergei", time: 20.2, weather: "snow", needs: { flag: "done_m04" }, line: "The guest in room six sells names, five hundred crowns each. Get the list.",
  brief: [["Sergei", "Colonel Sandvik's aide has given up room six. The gentleman who has it now is in cloth. He has no samples. He has a list, and he sells it by the name. Five hundred crowns each."], ["Sergei", "Fourteen names. He dines from eight until half past nine. I shall see to it that he orders the duck."]],
  rules: { noAlarm: true },
  steps: [
    { t: "enter", interior: "hotel_floor", at: "hotel", obj: "Go up the service stair to the guest floor" },
    { t: "photo", at: "hotel_floor:6", label: "Photograph his list", obj: "Find the list in room six and photograph it" },
    { t: "choice", flag: "broker", text: "Fourteen names in a neat hand. Next to them, a blank sheet of the same paper and his pen.", obj: "Decide what he sells tomorrow", options: [{ id: "names", label: "Write him a new list. J.A.Y. officers, fourteen of them", say: [["Elias", "Major Lind. Captain Foss. The man who runs the canteen."], ["Elias", "I should think they'll find that very interesting, in the morning."]] }, { id: "ash", label: "Burn it, and leave the ash on his pillow", say: [["Elias", "He'll know somebody stood here. I'd like him to go on knowing it."]] }] },
    { t: "swap", at: "hotel_floor:6", label: "Leave it as you found it", with: "papers", obj: "Leave the room as he expects it" },
    { t: "exit", at: "hotel", obj: "Leave the hotel. J.A.Y. will come for him tonight" },
    { t: "goto", at: "tram_stop", r: 7, needs: { flag: "broker", is: "names" }, rules: { noAlarm: true }, obj: "J.A.Y. are already at the front door. Walk to the tram stop, and do not run", say: [["Sergei", "They are taking Mr. Krag out by the kitchen. He is explaining that it was a different list. He hasn't finished his duck."]] }
  ],
  outro: [["Sergei", "He has left for the south, without his hat. Fourteen families will never know they were for sale.", { flag: "broker", is: "ash" }], ["Sergei", "Major Lind was asked to take off his gloves at breakfast. In front of the whole dining room. I dropped a tray.", { flag: "broker", is: "names" }], ["Sergei", "Room six is free, then. I shall forget to let it."]],
  reward: { cash: 700, rep: 10, unlock: ["safehouse:hotel"], text: "Room six at the Hotel Varn is yours. The bill goes to a Mr. Krag, who has left." } },

{ id: "s10", act: 0, title: "Back Pay", start: "bank", from: "tomas", time: "night", weather: "snow", needs: { flag: "done_m06" }, line: "Astrid is quiet with doors. She wants the foundry's stolen wages back out of the bank.",
  brief: [["Tomas", "J.A.Y. docks four crowns a week from everyone at the foundry. 'Security contribution.' It goes into the bank and sits there."], ["Tomas", "There's a woman called Astrid who's very quiet with doors. She wants somebody who's quiet with steel."]],
  rules: {},
  steps: [
    { t: "talk", at: "bank", npc: "Astrid", char: "civ_f4", obj: "Meet Astrid by the bank", lines: [["Astrid", "I do the lock, you do the box. I don't want to know how you do the box."], ["Elias", "You don't look like a thief."], ["Astrid", "I'm a bookkeeper. I kept these books. Eighteen thousand, four hundred and ten crowns, and I know every name it came off."], ["Astrid", "I'm not robbing a bank. I'm correcting an entry."]] },
    { t: "pick", at: "bank", label: "Work the lower lock", level: 1, rules: { noAlarm: true }, obj: "Astrid has the upper key. Pick the lower lock of the side door" },
    { t: "enter", interior: "vault", at: "bank", obj: "Go down to the vault" },
    { t: "melt", at: "vault:c", what: "deposit box lock", n: 2, obj: "Open the two J.A.Y. boxes. Leave everybody else's" },
    { t: "collect", items: [{ at: "vault:c", label: "The security contributions, in bundles", what: "suitcase" }], obj: "Take the money" },
    { t: "exit", at: "bank", obj: "Leave" },
    { t: "choice", flag: "payday", text: "Eighteen thousand, four hundred and ten crowns. Astrid has a list of names. She holds it out to you, and waits to see what you do.", obj: "Choose", options: [{ id: "paid", label: "Pay it back, name by name", say: [["Astrid", "It'll take me all night. I've brought envelopes."], ["Astrid", "You haven't asked for a share."], ["Elias", "I'd take one of the envelopes. I'm out."]] }, { id: "kept", label: "It buys guns. Keep half", say: [["Astrid", "Half. ...All right. Then I'll have to choose who gets a letter and who doesn't. Do you want to do that part?"]] }] },
    { t: "drive", to: "garage", heat: 2, minHp: 15, obj: "Get clear of the Centre" }
  ],
  outro: [["Tomas", "Every man on the night shift had an envelope in his locker. Four of them handed it in. Astrid's taken those four off her Christmas list.", { flag: "payday", is: "paid" }], ["Tomas", "Half of them got an envelope and half of them didn't. They're not talking to each other now. J.A.Y. couldn't have done it better.", { flag: "payday", is: "kept" }]],
  reward: { cash: 900, rep: 10, unlock: ["ally:astrid"], text: "Astrid will look at any lock you like. She keeps receipts." } },

{ id: "s11", act: 0, title: "Undelivered", start: "metro_c", from: "kirill", time: "day", weather: "snow", needs: { flag: "done_m07" }, line: "The post for certain streets lies in sacks at the metro. Three letters should arrive.",
  brief: [["Kirill", "The post office has stopped delivering to certain streets. They keep it in sacks at the metro. I walk past it every day and it's driving me mad."], ["Kirill", "There are three with proper stamps on. Somebody paid for those."]],
  rules: {},
  steps: [
    { t: "enter", interior: "metro", at: "metro_c", obj: "Go down to the platform. The held-back post is kept there" },
    { t: "collect", items: [{ at: "metro:c", label: "Three letters, held back in January", what: "postsack" }], obj: "Take the three letters out of the sack", rules: { noAlarm: true } },
    { t: "exit", at: "metro_c", rules: { noAlarm: true }, obj: "Take them up to the street" },
    { t: "enter", interior: "in_gym", at: "gym", obj: "The first is for Mr. Ekeberg, over the boxing gym. Go in and ask" },
    { t: "talk", at: "in_gym:lockers", npc: "Man with a towel", char: "civ_m4", obj: "Ask the man with the towel", lines: [["Man with a towel", "Ekeberg? They took him in December. I've got his cat."], ["Man with a towel", "You can leave it with me. I'll read it to the cat. It's more than anyone's done for either of them."]] },
    { t: "exit", at: "gym", obj: "Go on to the estate" },
    { t: "talk", at: "estate", npc: "Mrs. Holm", char: "civ_f3", obj: "The second is for the estate", lines: [["Mrs. Holm", "Is it from the army?"], ["Elias", "It's from a Private Holm. The stamp's from January."], ["Mrs. Holm", "They told me in January. ...So he wrote it before. No. Don't you open it. I'll have it, but I won't have it today."]] },
    { t: "enter", interior: "in_school", at: "school", obj: "The third is addressed to the school. Go in" },
    { t: "talk", at: "in_school:class", npc: "Teacher", char: "civ_f2", obj: "Give it to the teacher", lines: [["Teacher", "It's from the Lunds. All four of them. They went in the night, and I thought... You know what I thought."], ["Teacher", "'We are in a place with a river. It snows. The teacher here is not as strict as you.' ...Oh, that's cheek. That's Mari."], ["Elias", "Is it good news?"], ["Teacher", "I scrubbed their desks with soda every Friday. The others' mothers insisted. I'd give a lot to have to do it again."], ["Teacher", "Do you want a biscuit? I've got three. We're having one each."]] },
    { t: "exit", at: "school", obj: "Leave the school" }
  ],
  outro: [["Kirill", "One for a cat, one for a drawer, and one with a biscuit. I've known worse Mondays."], ["Kirill", "There's a whole sack left. Someone in a postal coat could walk anywhere with it."]],
  reward: { cash: 200, rep: 9, unlock: ["disguise:postal"], text: "A postman's coat. People look at the bag and never at the man." } },

{ id: "s12", act: 0, title: "Tallow Street", start: "clinic", from: "matvei", time: "night", weather: "snow", needs: { flag: "done_m05" }, line: "Eleven people drank from the wrong tap. J.A.Y. keeps the salve for its own staff.",
  brief: [["Matvei", "I have eleven people in a cellar on Tallow Street who drank from the wrong tap. Their hands are peeling."], ["Matvei", "There is a salve. J.A.Y. issues it to its own trial staff, naturally. I'd like some. I would like all of it."]],
  rules: {},
  steps: [
    { t: "enter", interior: "in_clinic", at: "clinic", obj: "Go into the clinic" },
    { t: "talk", at: "in_clinic:desk", npc: "Matvei 3150", char: "civ_m1", obj: "Talk to Matvei", lines: [["Matvei", "Blue tins. Not the green ones, the green ones are floor polish, and I'll thank you not to ask how I know."], ["Elias", "Where?"], ["Matvei", "They keep it in a field ambulance behind the plant. It has a red cross on the side, so one may assume they are ashamed of something."]] },
    { t: "exit", at: "clinic", obj: "Go and get it" },
    { t: "goto", at: "plant", r: 14, squad: [["trooper", 2]], rules: { noAlarm: true }, obj: "Find the ambulance behind the plant" },
    { t: "steal", vehicle: "van", at: "plant", obj: "Take the ambulance" },
    { t: "drive", to: "clinic", vehicle: "van", heat: 2, minHp: 35, obj: "Bring it to the clinic. The tins break" },
    { t: "enter", interior: "in_clinic", at: "clinic", obj: "Carry the tins in" },
    { t: "talk", at: "in_clinic:desk", npc: "Matvei 3150", char: "civ_m1", obj: "Give Matvei the tins", lines: [["Matvei", "Forty-one tins. One has a boot mark on it. We'll use that one on you."], ["Matvei", "There's a boy down there of six who has been very brave, and I've told him a man is bringing blue tins. So go down and be the man."], ["Elias", "I'm not good with that."], ["Matvei", "Nobody asked if you were good. Hold his hand. With the gloves on, idiot."]] },
    { t: "work", items: [{ do: "hold", at: "in_clinic:ward", what: "person", label: "Hold the boy's hand", char: "civ_m2", who: "Boy" }], obj: "A boy of six is waiting downstairs" },
    { t: "exit", at: "clinic", obj: "Leave quietly" }
  ],
  outro: [["Elias", "He wanted to know if it hurts. When it's you that burns things."], ["Matvei", "What did you say?"], ["Elias", "I said only when I'm not looking where I put my hands."]],
  reward: { cash: 300, rep: 10, unlock: ["perk:solvent2"], text: "Matvei mixed you a better solvent out of what was left." } },

{ id: "s13", act: 0, title: "Private Collection", start: "court", from: "josef", time: "dusk", weather: "snow", needs: { flag: "done_m12" }, line: "A judge keeps our numbers on velvet, in order. Josef wants them back.",
  brief: [["Josef", "A judge of the custody court invites friends on Fridays to see his cabinet. He showed it to me once, when I was a guest of the state."], ["Josef", "It is numbers. Our numbers, on their chains. He has them on velvet, in order. I counted thirty-one."]],
  rules: {},
  steps: [
    { t: "disguise", as: "waiter", at: "court", obj: "The waiter's jacket from the Embassy is in the boot of your car. Put it on", boot: true },
    { t: "enter", interior: "in_court", at: "court", rules: { keepDisguise: true }, obj: "Go in with the caterers" },
    { t: "talk", at: "in_court:desk", npc: "Judge Wessel", char: "suit_m", rules: { keepDisguise: true }, obj: "The judge is showing somebody his cabinet. Take him a glass", lines: [["Judge Wessel", "This one is under two hundred. You don't see those. The low numbers fetch a great deal."], ["Judge Wessel", "Is that sherry? I asked for sherry. Do you know, people say it's morbid. I say it is history."], ["Elias", "What happened to this one, sir?"], ["Judge Wessel", "Who? ...Oh. I couldn't tell you. It doesn't say."]] },
    { t: "collect", items: [{ at: "in_court:files", label: "Thirty-one numbers, off the velvet", what: "tag" }], rules: { noAlarm: true }, obj: "Take them. All of them" },
    { t: "exit", at: "court", obj: "Leave before he looks at his cabinet again" },
    { t: "survive", time: 40, heat: 2, obj: "He has looked. Stay ahead of them" },
    { t: "enter", interior: "in_refuge", at: "refuge", obj: "Take them to Josef at the refuge" },
    { t: "use", do: "place", at: "in_refuge:stove", label: "Lay them out on the table", time: 3, prop: "tags", obj: "Lay the thirty-one tags on the long table" }
  ],
  outro: [["Josef", "Eighteen hundred and six. That was Danil. He snored. Twenty-two-forty, I don't know. Does anybody know twenty-two-forty?"], ["Josef", "We'll hang them where the aircraft came down. It was a long way to come, and there's a wall there that's still standing."]],
  reward: { cash: 600, rep: 12, unlock: ["safehouse:crash_site"], text: "Thirty-one numbers hang in the wreck in the woods. Somebody has started to write the names beside them." } },

{ id: "s14", act: 0, title: "Cold Case", start: "police_hq", from: "ilya", time: 12.6, weather: "fog", needs: { flag: "done_m11" }, line: "A police file is never found. Ilya knows which drawer it is in.",
  brief: [["Ilya", "There's a constable who's asked my court for the same file eleven times. A boy who fell off a school roof in October. Eleven times it's come back 'not found'. I'm the one who has to stamp it."], ["Ilya", "I know where it is. It's at the police station, in a drawer. I just can't be the person who says so."]],
  rules: {},
  steps: [
    { t: "talk", at: "police_hq", npc: "Constable Frida Ek", char: "civ_f4", obj: "Meet the constable behind headquarters", lines: [["Frida", "I'm on my lunch. I've got twenty minutes and I'm not here."], ["Frida", "Jens Aas, fourteen. They wrote that he jumped. I was first there. He had a glove in his hand, and it wasn't his."], ["Elias", "Whose was it?"], ["Frida", "It had a lieutenant's braid on it. It isn't in evidence any more. Nor am I, nearly."]] },
    { t: "pick", at: "records", label: "Pick the lock of the records office", level: 2, rules: { noAlarm: true }, obj: "Get into the records office" },
    { t: "enter", interior: "in_records", at: "records", rules: { noAlarm: true }, obj: "Go into the records office" },
    { t: "photo", at: "in_records:shelf", label: "Photograph the Aas file", prop: "folder", rules: { noAlarm: true }, obj: "Find the file and photograph it", say: [["Elias", "Lieutenant Krogh. He asked the boy where his father was. It says 'the subject became distressed near the edge.'"]] },
    { t: "exit", at: "records", rules: { noAlarm: true }, obj: "Leave the way you came" },
    { t: "tail", char: "officer", path: ["police_hq", "plaza", "monument", "bank"], min: 7, max: 34, rules: { noAlarm: true }, obj: "Krogh walks to the bank at one. Stay behind him" },
    { t: "subdue", at: "bank", char: "officer", name: "Lt. Krogh", rules: { noAlarm: true }, obj: "Take him, and leave him alive. Frida wants him in a room with a clock and two witnesses" }
  ],
  outro: [["Frida", "I've got him downstairs. He's asked for his gloves. I said, which ones?"], ["Frida", "It won't come to anything. But it's typed. In four copies, and one of them's with the boy's mother."]],
  reward: { cash: 500, rep: 12, unlock: ["ally:frida"], text: "Constable Ek will lose a report for you now and then." } },

{ id: "s15", act: 0, title: "Ten Rounds", start: "gym", from: "tomas", time: "night", weather: "clear", needs: { flag: "done_m01" }, line: "Magnus boxes with his hands wrapped and answers nobody. Find out if he is still one of us.",
  brief: [["Tomas", "There's one of ours who doesn't answer. Magnus. He boxes, with his hands wrapped to the elbow, and he's never lost. Anton wants to know if he's still with us."], ["Tomas", "He won't talk to anybody who hasn't been hit."]],
  rules: { noToxin: true, unarmed: true, noKill: true },
  steps: [
    { t: "enter", interior: "in_gym", at: "gym", obj: "Go into the gym" },
    { t: "talk", at: "in_gym:lockers", npc: "Magnus Dahl", char: "worker", obj: "Talk to the champion", lines: [["Magnus", "I know who sent you. You've got the shoes."], ["Magnus", "You want to talk, there's two before me on the card. Get past them."], ["Elias", "With gloves on."], ["Magnus", "With gloves on. That's the whole trick of it. Keeping them on."], ["Magnus", "Not in the ring. The ring's for members. You go on the floor, by the bags."]] },
    { t: "clear", at: "in_gym:ring", squad: [["worker", 1]], fists: true, rules: { unarmed: true, noToxin: true, noKill: true }, obj: "First bout, on the floor by the bags: a docker with a good left" },
    { t: "clear", at: "in_gym:ring", squad: [["worker", 1]], fists: true, rules: { unarmed: true, noToxin: true, noKill: true }, obj: "Second bout, same place: the J.A.Y. garrison champion", say: [["Magnus", "He drops his right when he's pleased with himself. He's nearly always pleased with himself."]] },
    { t: "talk", at: "in_gym:lockers", npc: "Magnus Dahl", char: "worker", obj: "Magnus is taking his wraps off", lines: [["Magnus", "I lose on Friday. To that one. I've got it all worked out, I go down in the seventh."], ["Elias", "You've never lost."], ["Magnus", "Forty-one and nothing. Somebody in an office has started to wonder about that. A man with forty-one and one is just a boxer."], ["Magnus", "I've got a wife. She knows. She does the wraps for me, every morning, with oven gloves on. We laugh about it."], ["Magnus", "So tell Anton I'm not coming back. Tell him I'm sorry about the radio. I put it in the canal."]] },
    { t: "exit", at: "gym", obj: "Leave him to it" }
  ],
  outro: [["Anton", "What did he say?"], ["Elias", "He's lapsed. He's got oven gloves."], ["Anton", "...I will write 'no contact'."]],
  reward: { cash: 500, rep: 8, unlock: ["perk:tough"], text: "Magnus showed you how to be hit." } },

{ id: "s16", act: 0, title: "Night Fares", start: "tram_stop", from: "kirill", time: 22.2, weather: "snow", needs: { flag: "done_m02" }, line: "One cab for the whole of Old Town, and its driver has flu. Drive it for an hour.",
  brief: [["Kirill", "The trams stop at ten now, and there's one cab for the whole of Old Town. Its driver's got flu. He's got real flu, I checked."], ["Kirill", "Take it out for an hour. People tell a cab driver everything. They think you're part of the car."]],
  rules: {},
  steps: [
    { t: "steal", vehicle: "sedan", at: "tram_stop", obj: "Take the cab" },
    { t: "drive", to: "clinic", vehicle: "sedan", obj: "First fare: a nurse to the clinic", say: [["Nurse Tove", "Clinic, please. I'm not talking, I'm asleep."], ["Nurse Tove", "...We had one today who asked if he could keep his gloves on for the injection. And I said yes. Then I scrubbed the chair, and my hands, and I thought about the chair all day. But I didn't write it down. I just wanted to say that to somebody."]] },
    { t: "drive", to: "casino", vehicle: "sedan", obj: "Second fare: a clerk to the casino", say: [["Clerk", "Casino! Quick, before I'm sensible. I do the lists, you know. For the trucks. It's only typing."], ["Clerk", "You'd be surprised how many are called Berg. You'd think they'd check which Berg."]] },
    { t: "drive", to: "bridge_s", vehicle: "sedan", obj: "Third fare: a couple, to the south bridge", say: [["Man", "Could you put the light off? In the back."], ["Woman", "He's cold, that's all. He's got bad circulation. He's always had it."], ["Elias", "There's a blanket under the seat."]] },
    { t: "choice", flag: "cab", text: "There is a patrol on the bridge and it is stopping cars. In the mirror the woman has taken hold of her husband's sleeve. The seat under his hand has begun to smoke.", obj: "Decide", options: [{ id: "help", label: "\"Hold on to something.\"", say: [["Elias", "Is it far, where you're going?"], ["Man", "The fish market. There's a boat."], ["Elias", "I know the boat."]] }, { id: "drive", label: "\"You'll have to get out here.\"", say: [["Woman", "But it's... Yes. No, I see. How much is it?"], ["Elias", "Nothing. It's nothing."]] }] },
    { t: "drive", to: "fishmarket", vehicle: "sedan", heat: 2, minHp: 15, needs: { flag: "cab", is: "help" }, obj: "Get them past the patrol and to the fish market" },
    { t: "drive", to: "tram_stop", vehicle: "sedan", needs: { flag: "cab", is: "drive" }, obj: "Take the cab back" }
  ],
  outro: [["Kirill", "He's paid in full, that driver, for a night he was in bed. And there's a hand burnt into his back seat.", { flag: "cab", is: "help" }], ["Kirill", "Tell him it was a cigar.", { flag: "cab", is: "help" }], ["Kirill", "You're quiet. Bad tips?", { flag: "cab", is: "drive" }], ["Elias", "They paid. She left it on the seat. Exact money.", { flag: "cab", is: "drive" }]],
  reward: { cash: 380, rep: 8, unlock: ["vehicle:sedan"], text: "The cab is yours when you want it." } },

{ id: "s17", act: 0, title: "Someone Else's Face", start: "market", from: "ida", time: "day", weather: "clear", needs: { flag: "done_m15" }, line: "Somebody is going round the market with your face, and he hits people.",
  brief: [["Ida", "I've got a photograph of J.A.Y. beating you up outside the market. This morning."], ["Elias", "I was at home this morning."], ["Ida", "I know. So who is he?"]],
  rules: {},
  steps: [
    { t: "goto", at: "market", r: 8, squad: [["police", 2]], rules: { noAlarm: true }, obj: "Find the man on the photograph" },
    { t: "clear", at: "market", squad: [["police", 3]], obj: "They have him again. Get them off him" },
    { t: "talk", at: "market", npc: "Oskar Vik", char: "civ_m1", obj: "Help him up", lines: [["Oskar", "Third time this week. I sell buttons. I've got the wrong jaw, apparently."], ["Oskar", "Let me look at you. ...No. You're nothing like me, are you? But you're that fellow on the wall. God. You've got my face, and you wear it like a coat."], ["Elias", "I didn't choose it."], ["Oskar", "No. Nor me. My mum did, more or less."], ["Oskar", "I had to put my hands on a hot stove for them. To prove it. I've got a wife who does the buttons now."]] },
    { t: "choice", flag: "double", text: "A man with your face can be in two places. Anton would call it an opportunity. Oskar is trying to pick his hat up with his wrists.", obj: "Decide", options: [{ id: "boat", label: "Get him and his wife on Gunnar's boat", say: [["Oskar", "What about the shop?"], ["Elias", "I'll lock up."], ["Oskar", "There's a trick to the key."]] }, { id: "hire", label: "Pay him to be seen", say: [["Oskar", "Seen where?"], ["Elias", "Wherever I'm not."], ["Oskar", "...How much is that, then? For a hiding? Is there a rate?"]] }] },
    { t: "drive", to: "pier", needs: { flag: "double", is: "boat" }, minHp: 20, heat: 1, obj: "Drive to the pier and tell Gunnar he has two passengers" },
    { t: "goto", at: "square", r: 8, needs: { flag: "double", is: "hire" }, obj: "Show him where to stand" }
  ],
  outro: [["Ida", "I burned the picture. The one of him. It was good, too.", { flag: "double", is: "boat" }], ["Ida", "I've got another picture of you being beaten up. This one was in Foundry. You were in Harbour. I'm not going to print it. I just thought you should see it.", { flag: "double", is: "hire" }]],
  reward: { cash: 300, rep: 8, unlock: ["item:papers:1"], text: "A set of honest papers in the name of Oskar Vik, seller of buttons." } },

{ id: "s18", act: 0, title: "Winter Garden", start: "rooftop3", from: "matvei", time: "day", weather: "clear", needs: { flag: "done_m05" }, line: "Vegetables are dying on a roof, and it is our fault. Go up and put it right.",
  brief: [["Matvei", "A patient of mine grows vegetables on a roof, in February. I told her it was impossible, and she sent me a radish."], ["Matvei", "Now they're dying, and I know what is in her water. It's us. Two of ours slept up there in January and washed in the tank. She has a bad hip. Go up and carry things."]],
  rules: {},
  steps: [
    { t: "talk", at: "rooftop3", npc: "Hedda", char: "civ_f3", obj: "Talk to Hedda on the roof", lines: [["Hedda", "Wipe your feet. I know it's a roof."], ["Hedda", "Tomatoes, there, against the chimney. It's warm, the chimney. My husband worked that out. He couldn't boil an egg, but he worked that out."], ["Hedda", "They were fine till I filled the tank on Thursday. Now look. It's as if somebody's told them something."]] },
    { t: "use", at: "spot.roof_tank", label: "Open the drain cock", time: 5, prop: "room", obj: "The water in Hedda's tank has our toxin in it. Drain it", do: "turn" },
    { t: "use", at: "spot.roof_stovepipe", label: "Fill the bucket with clean snow and set it by the flue", time: 4, prop: "bucket", obj: "Melt clean snow for her beans", say: [["Hedda", "You're not cold, are you? Everyone who comes up here complains. You haven't said a word."], ["Elias", "I've got good gloves."], ["Hedda", "You have. You haven't taken them off, either."]], do: "fill" },
    { t: "work", order: true, items: [{ do: "pour", at: "spot.bean_beds/0", what: "room", label: "Water the beans", say: [["Hedda", "There were two of your lot up here last month. I heard them. They washed in my tank and then they weeded the chimney side, to make up for it, I suppose."]] }, { do: "push", at: { poi: "rooftop3", dx: -2, dz: 2 }, what: "chair", label: "Move the chair, so you can reach the chimney side", say: [["Hedda", "Nothing's come up there since. I've put a chair on it."], ["Elias", "What happened to them?"], ["Hedda", "One morning it wasn't weeded."]] }, { do: "dig", at: "spot.bean_beds/2", what: "room", label: "Dig the dead soil out" }], obj: "Water the beds with it" },
    { t: "talk", at: "rooftop3", npc: "Hedda", char: "civ_f3", obj: "Hedda has something for you", lines: [["Hedda", "Here. It's the only one that's ripe. Don't squash it."], ["Elias", "I'd better not. I'd... It wouldn't last."], ["Hedda", "Then open your mouth. And don't lean on the beans."]] }
  ],
  outro: [["Matvei", "Well? Did she give you a radish?"], ["Elias", "A tomato."], ["Matvei", "...I have been treating that woman for two years."], ["Elias", "I didn't tell her it was us in the tank."], ["Matvei", "She knows. Why do you think she had you carry it?"]],
  reward: { cash: 120, rep: 9, unlock: ["safehouse:rooftop3"], text: "Hedda leaves the hatch open for you. You are expected to weed." } },

{ id: "s19", act: 0, title: "Station Six", start: "rooftop1", from: "ida", time: "night", weather: "clear", needs: { flag: "done_m16" }, line: "Station Six is a man in a cupboard, and somebody keeps cutting his aerials.",
  brief: [["Ida", "You know the station that comes on after Novak? The one that reads out what she left out? It's called Six. There's no staff. It's a man in a cupboard with a bad chest."], ["Ida", "His aerials keep getting cut down. He's asked if I know anybody who likes roofs."]],
  rules: {},
  steps: [
    { t: "use", at: "rooftop1", label: "Raise the first aerial", time: 4, prop: "aerial", rules: { noAlarm: true }, obj: "Put up the first aerial", do: "clamp" },
    { t: "use", at: "rooftop2", label: "Raise the second aerial", time: 4, prop: "aerial", rules: { noAlarm: true }, obj: "The second goes on Ida's roof", do: "clamp" },
    { t: "use", at: "rooftop3", label: "Raise the third aerial", time: 4, prop: "aerial", rules: { noAlarm: true }, obj: "The third, in Old Town", do: "clamp" },
    { t: "tune", at: "rooftop3", freq: 106.6, obj: "Find Six on the receiver" },
    { t: "work", order: true, items: [{ do: "turnsign", at: "rooftop3", what: "aerial", label: "Turn the aerial", say: [["Station Six", "Is this... Hello? It's gone clear. I can hear myself. That's awful."]] }, { do: "tie", at: "rooftop3", what: "cable", label: "Tie the cable down against the wind", say: [["Station Six", "Right. Good evening. This is Six. I'm going to read the names of the people taken in Northgate on Monday. If you know one of them, ring the family. If you don't, listen anyway. It takes four minutes."]] }], obj: "Turn the last aerial until Six comes in clear, and tie it down" }
  ],
  outro: [["Ida", "He read them all. It took six minutes, not four. He had to stop and cough."], ["Ida", "People had their windows open. In this cold. You could hear it all the way down the street."]],
  reward: { cash: 260, rep: 10, unlock: ["safehouse:rooftop1"], text: "Station Six is on the air. You can hear it on any radio." } },

{ id: "s20", act: 0, title: "Practice Street", start: "barracks", from: "anton", time: "night", weather: "blizzard", needs: { flag: "done_m10" }, line: "J.A.Y. recruits practise on a street indoors. This week there are real people in the beds.",
  brief: [["Anton", "J.A.Y. has built a street indoors, at the barracks, so that recruits can learn to clear a house. There are beds in it. There is a table laid for supper."], ["Anton", "For the last week they have been putting people in it. Real ones. It makes the lads take it seriously."]],
  rules: {},
  steps: [
    { t: "plan", at: { poi: "barracks", dx: -38, dz: 24 }, flag: "plan_street", quiet: "lights", crew: [{ who: "Stepan 1977", role: "rifle" }, { who: "Oleg 2214", role: "breach" }], text: "An exercise hall with one door for people and one for lorries.", obj: "Two of the northern group have heard about it, and they have come without being asked. Meet them", lines: [["Oleg", "I did this once. In one of ours. We had a street too. I was very good at the hall."], ["Stepan", "He doesn't sleep since Anton told him what they've built in there. So here we are."], ["Stepan", "Five in there, and the lads will run. The barracks proper is three minutes, when somebody tells them it isn't part of the exercise."]], options: [{ id: "lights", label: "Put the hall lights out first", say: [["Stepan", "Dark, then. They've practised it with the lamps on."]] }, { id: "door", label: "Knock, and go in", say: [["Oleg", "I'll knock."]] }] },
    { t: "use", at: { poi: "barracks", dx: -8, dz: 6 }, label: "Pull the main fuse", time: 4, prop: "fusebox", needs: { flag: "plan_street", is: "lights" }, obj: "Pull the fuse on the outside wall", do: "pull" },
    { t: "enter", interior: "barracks_int", at: "barracks", obj: "Go in" },
    { t: "photo", at: "barracks_int:@", prop: "clipboard", label: "Photograph the exercise sheet", obj: "They train on a family from the cells. Photograph the exercise sheet by the door, as proof", say: [["Officer", "Again. You were four seconds in the hall. The old man should be on the floor by then."], ["Prisoner", "Which side would you like me to fall, sir? I've done my left."]] },
    { t: "assault", at: "barracks_int:@", squad: [["trooper", 3], ["officer", 1]], time: 180, n: 4, mode: "quiet", needs: { flag: "plan_street", is: "lights" }, obj: "End the exercise" },
    { t: "assault", at: "barracks_int:@", squad: [["trooper", 5], ["officer", 1]], time: 180, n: 4, needs: { flag: "plan_street", is: "door" }, obj: "End the exercise" },
    { t: "rescue", at: "barracks_int:@", char: "civ_m5", n: 2, guards: [["trooper", 1]], obj: "Get the family out of the house" },
    { t: "exit", at: "barracks", obj: "Take them out" },
    { t: "extract", to: { poi: "barracks", dx: -40, dz: 26 }, obj: "Everybody back to the ditch" },
    { t: "escape", obj: "Get them clear" }
  ],
  outro: [["Prisoner", "There was soup in the pot. Did you see? Painted. My wife went to stir it. Every time, she went to stir it."], ["Oleg", "I ate the bread on the table. It was plaster. I don't know why I did that."], ["Anton", "Oleg is dead. He went into the hall first. He said he was good at the hall.", { flag: "lost_oleg", is: "s20" }], ["Anton", "Stepan is dead, and I had not even sent him there. He heard it from me.", { flag: "lost_stepan", is: "s20" }], ["Anton", "They have closed the exercise hall. 'For repairs to the set.' I give it three weeks."]],
  reward: { cash: 700, rep: 12, unlock: ["safehouse:barracks"], text: "Nobody goes near the practice street now. There is a bed in it." } },

{ id: "s21", act: 0, title: "Next of Kin", start: "monument", from: "nils", time: "day", weather: "snow", needs: { flag: "done_m12" }, line: "Mrs. Aune asks everybody at the monument the same question. You know the answer.",
  brief: [["Nils", "Mrs. Aune stands at the monument every day from ten till one. Her husband was on the bridge at Kessel. She asks everybody the same question."], ["Nils", "I can't look at her any more. I thought perhaps you could."]],
  rules: {},
  steps: [
    { t: "talk", at: "monument", npc: "Mrs. Aune", char: "civ_f3", obj: "Talk to the woman at the monument", lines: [["Mrs. Aune", "They've spelled him wrong. Aune with an E. They've put an A. I've written to them."], ["Mrs. Aune", "He was a fitter. He'd been out mending pumps on the farms, and he was walking home. He wanted to be back for my birthday."], ["Mrs. Aune", "I've seen the one who did it. They gave me a chair, behind a glass. They said it would help. He only looked tired."], ["Mrs. Aune", "You're from the port. Do people talk, at the port? He didn't look like a man who thinks of a thing like that by himself. I want to know what happened up there."], ["Elias", "What would you do, if you knew?"], ["Mrs. Aune", "I've got his service revolver in my bag. I don't know. I'd just like it to make sense."]] },
    { t: "choice", flag: "aune", text: "Misha is forty kilometres away, asleep, with a scarf round his neck. You were on the other bank, with your coat already on.", obj: "Answer her", options: [{ id: "truth", label: "\"I knew him. We served together.\"", say: [["Mrs. Aune", "...Say that again."], ["Elias", "They told him it was ammunition. Then he saw there were people, and he said so, twice. And they said go on. And he went on. He went into the water afterwards and he got four out."], ["Mrs. Aune", "Not mine."], ["Elias", "No. Not yours."], ["Mrs. Aune", "Four. ...Did he say if any of them was singing? Mine sings, when he's frightened."], ["Elias", "I can ask him."]] }, { id: "leave", label: "\"I'm sorry. I don't know.\"", say: [["Mrs. Aune", "No. Nobody does."], ["Mrs. Aune", "You've got kind eyes. You want to be careful with those."]] }] },
    { t: "use", at: "monument", label: "Correct the letter with one finger", time: 3, prop: "names", rules: { noAlarm: true }, quiet: true, obj: "Her husband's name is spelled wrong. You could do something about that", do: "burn" }
  ],
  outro: [["Misha", "Somebody was singing. Under the second span. I thought I'd made that up. Tell her yes.", { flag: "aune", is: "truth" }], ["Nils", "She's gone home. First time before one o'clock. She left this for you. She said she'd seen what he looks like.", { flag: "aune", is: "truth" }], ["Nils", "She left you this. She says a man shouldn't walk about unarmed in weather like this.", { flag: "aune", is: "leave" }]],
  reward: { cash: 0, rep: 12, unlock: ["weapon:revolver"], text: "A fitter's service revolver, cleaned every Sunday." } },

{ id: "s22", act: 0, title: "Toll", start: "bridge_s", from: "nils", time: "dusk", weather: "fog", needs: { flag: "done_m06" }, line: "Three J.A.Y. soldiers on the south bridge take money that nobody told them to take.",
  brief: [["Nils", "There are three J.A.Y. on the south bridge who charge to cross it. Five crowns a cart. It's not official. The official one's further on."], ["Nils", "They took the wheel off a fishwife's cart because she was short."]],
  rules: {},
  steps: [
    { t: "goto", at: "spot.toll_table", r: 24, obj: "Three policemen are charging people five crowns to cross the south bridge. Go there, and do not let them see your hands" },
    { t: "clear", at: "spot.toll_table", squad: [["police", 3]], obj: "Send them away from the bridge, whichever way you like", say: [["Officer", "Five crowns."], ["Woman in the line", "It was four yesterday."], ["Officer", "It's gone up. It's the war."]] },
    { t: "collect", items: [{ at: "spot.toll_table", label: "A biscuit tin, full of coins", what: "box" }, { at: "spot.toll_cart", label: "One cart wheel", what: "wheel" }], obj: "Take the tin, and the wheel" },
    { t: "talk", at: "fishmarket", npc: "Fishwife", char: "civ_f3", obj: "Give the wheel back", lines: [["Fishwife", "That's my wheel. Where'd you... No. Don't tell me."], ["Elias", "There's a tin as well. I don't know whose any of it is."], ["Fishwife", "I do. That's Lise's, she only ever has twos. That's the coal man's. That's mine, it's got fish on it."], ["Fishwife", "Leave it with me. It'll be home by tonight."]] }
  ],
  outro: [["Nils", "Twenty-six people got their money back out of a biscuit tin. She even kept the biscuits separate."], ["Nils", "There's a keeper's hut under that bridge, by the way. It seems to be free."]],
  reward: { cash: 200, rep: 10, unlock: ["safehouse:bridge_s"], text: "The bridge keeper's hut has a stove and two ways out." } },

{ id: "s23", act: 0, title: "The 03:00", start: "metro_n", from: "anton", time: 2.75, weather: "snow", needs: { flag: "done_m14" }, line: "A train runs at three in the morning, where there is no train. Go and look.",
  brief: [["Anton", "When I lived under Northgate I used to hear a train at three in the morning. There is no train at three in the morning."], ["Anton", "I never went to look. I was very frightened of it, if you want to know. Would you go and look?"]],
  rules: {},
  steps: [
    { t: "enter", interior: "metro", at: "metro_n", obj: "Go down to the platform before three" },
    { t: "work", order: true, items: [{ do: "light", at: "metro:c", what: "lamp", label: "Light the first lamp" }, { do: "light", at: "metro:a", what: "lamp", label: "Light the second lamp", say: [["Elias", "There's a light in the tunnel. It's moving at about the speed of a man pushing something."]] }], obj: "Light the platform lamps, so that whoever comes at three can see the edge" },
    { t: "talk", at: "metro:c", npc: "Olaf", char: "worker", obj: "Somebody is coming along the track", lines: [["Olaf", "Mind the edge! ...Oh. You're not one of the regulars."], ["Olaf", "It's a handcar. I take the ones who can't use the stairs any more. Three o'clock, there and back, as far as the river. Been doing it since the first winter."], ["Elias", "Who for?"], ["Olaf", "Whoever's stood on the platform. I don't look at their hands. Thirty years I sent trains where they told me to, and I knew what was in some of them. I'd like to have one that goes the other way."], ["Olaf", "I hose the car down after. I'm not a saint."], ["Olaf", "There was one used to breathe behind the wall in the signal room. Two years. I left him soup, but he never took it in."], ["Elias", "He's all right. He thought you were a ghost."], ["Olaf", "Did he! ...I thought he was."]] },
    { t: "use", at: "metro:k", label: "Throw the points for him", time: 4, prop: "lever", obj: "The points are frozen. Throw them for him", do: "pull" },
    { t: "clear", at: "metro:d", squad: [["trooper", 4]], obj: "A patrol has seen the light. Stop them before they reach the handcar" },
    { t: "exit", at: "metro_n", obj: "Go up" }
  ],
  outro: [["Anton", "Soup."], ["Elias", "Every night. For two years. Outside your door."], ["Anton", "I heard someone put something down. I sat there and I held the pistol. ...What kind of soup?"]],
  reward: { cash: 500, rep: 11, unlock: ["safehouse:metro_n"], text: "The signal room is warm again. There is a bowl outside the door." } },

{ id: "s24", act: 0, title: "The Mittens", start: "refuge", from: "matvei", time: "dawn", weather: "clear", needs: { flag: "done_m03" }, line: "The oldest of us would like to see some water before he dies.",
  brief: [["Matvei", "I have a patient at the refuge who is a hundred and nine. His number is three. He came off the ice at Orsk with the first of them, holding his father's belt."], ["Matvei", "He has perhaps a day. He'd like to see some water, and I'm not allowed to drive."]],
  rules: {},
  steps: [
    { t: "enter", interior: "in_refuge", at: "refuge", obj: "Go into the refuge" },
    { t: "talk", at: "in_refuge:bunks", npc: "Arvid 0003", char: "bheem_m", obj: "Talk to Arvid", lines: [["Arvid", "You're number what?"], ["Elias", "Four thousand four hundred and seventeen."], ["Arvid", "Of what?"], ["Elias", "Of my year. The whole number is as long as your arm."], ["Arvid", "Good God. We only had the one sheet of paper."], ["Arvid", "I want to see it when it isn't frozen. I've only got the one picture of water in my head, and people are dying in it."]] },
    { t: "exit", at: "refuge", obj: "Take him out to the car" },
    { t: "steal", vehicle: "sedan", at: "refuge", obj: "Get the car" },
    { t: "drive", to: "pier", vehicle: "sedan", minHp: 60, rules: { noAlarm: true }, obj: "Drive him to the sea. Gently", say: [["Arvid", "They tell you about the mittens, I expect. The herder on the bank who gave the first of us his mittens."], ["Elias", "Every child gets told that."], ["Arvid", "He didn't give them. My father took them. The man was standing there, holding them out to his boy, and my father was cold, and he took them, and they burned right through."], ["Arvid", "The man looked at his hands. And then he went in his tent and he came out with another pair. And that pair he gave."], ["Arvid", "I always thought that was better. But they'd carved it by then."]] },
    { t: "work", order: true, items: [{ do: "sit", at: "pier", what: "ground", label: "Sit down beside him", say: [["Arvid", "It moves. All of it. Nobody said."], ["Arvid", "Take my glove off, would you? No, it's all right, there's nobody to mind."]] }, { do: "hold", at: "pier", what: "person", label: "Take his glove off, and hold his hand", say: [["Elias", "What was his name? The herder."], ["Arvid", "Serik. He had a camel that bit. You write that down. Everybody forgets the camel."], ["Elias", "...Arvid?"]], char: "bheem_m", who: "Arvid 0003" }, { do: "close", at: "pier", what: "person", label: "Close his eyes", say: [["Elias", "Number three. You can stand down now."]], char: "bheem_m", who: "Arvid 0003" }], obj: "Sit with him by the water" }
  ],
  outro: [["Matvei", "Did he get his water?"], ["Elias", "He got the whole sea. He said it moved."], ["Matvei", "Then I've had worse nights. Come in. I'll make tea, and you'll tell me about the camel."]],
  reward: { cash: 0, rep: 14, unlock: ["perk:palm3"], text: "Before he slept Arvid showed you how the first ones used their hands. You rest the wrist. That's all it is." } },

{ id: "s25", act: 0, title: "Closing Down", start: "gunsmith", from: "tomas", time: "night", weather: "snow", needs: { flag: "done_m09" }, line: "Holger is closing the gun shop, and the police want his customer book.",
  brief: [["Tomas", "Holger at the gun shop's packing it in. Forty years. J.A.Y. want his customer book and he's told them it's in the post."], ["Tomas", "Half the names in that book are farmers with a shotgun and a fox. The other half are us."]],
  rules: {},
  steps: [
    { t: "enter", interior: "in_gunsmith", at: "gunsmith", obj: "Go into Holger's shop" },
    { t: "talk", at: "in_gunsmith:counter", npc: "Holger", char: "civ_m5", obj: "Talk to Holger", lines: [["Holger", "Everything must go. That's what I've put on the sign. It's meant to be funny."], ["Holger", "I've sold guns to everybody. J.A.Y., a vicar, your lot. Not because I like your lot. You paid. I used to say it was none of my business what they did with them, I had that on a card."], ["Elias", "And now?"], ["Holger", "My grandson was at the bridge. A Bheem rifle, they said. I looked up the number, in the book. It was one of mine."], ["Holger", "I'd like that book not to exist. And I'd like it to take a while, because I want to read it once more first."]] },
    { t: "use", at: "in_gunsmith:stove", label: "Light the stove", time: 3, prop: "room", obj: "Light the stove. He wants the book to burn when he has finished it", do: "light" },
    { t: "exit", at: "gunsmith", obj: "Meet the two in the street" },
    { t: "plan", at: "gunsmith", flag: "plan_shop", quiet: "blind", crew: [{ who: "Oleg 2214", role: "breach" }, { who: "Timur 3380", role: "medic" }], text: "A shop window, a shutter that sticks, and a back door on the yard.", obj: "Tomas has sent two men with a van for the stock. Decide how to keep the shop", lines: [["Timur", "We came for the crates. Nobody mentioned an old man with a book."], ["Oleg", "How long does he want?"], ["Holger", "I'm at nineteen eighty-four. I'm a slow reader."]], options: [{ id: "blind", label: "Shutter down, lamp out. They will knock first", say: [["Oleg", "It sticks. ...It doesn't stick now."]] }, { id: "street", label: "Meet them in the street, away from the glass", say: [["Timur", "In the street. Of course. In the street."]] }] },
    { t: "hold", at: "gunsmith", r: 14, time: 90, waves: [[["police", 3]], [["trooper", 3]], [["trooper", 3], ["officer", 1]]], obj: "They have come for the book. Give him time to read", say: [["Holger", "Nineteen eighty-four. A twelve-bore to a Mr. Lie. He shot his own foot. He came in to complain."]] },
    { t: "enter", interior: "in_gunsmith", at: "gunsmith", obj: "He has finished reading. Go back in" },
    { t: "footage", at: "gunsmith", obj: "The camera over the counter has every customer since New Year. Take the disk, so that it can go in the stove as well", say: [["Holger", "There's that, too. The insurance made me put it in. It's got everybody's face since New Year, and not one of them bought a picture frame."]] },
    { t: "use", at: "in_gunsmith:stove", label: "Burn the book", time: 4, prop: "room", obj: "Put the book and the disk into the stove", do: "burnpapers" },
    { t: "exit", at: "gunsmith", obj: "Leave him to it" },
    { t: "extract", to: { poi: "gunsmith", dx: 34, dz: 20 }, obj: "Get your two back to the van" },
    { t: "escape", obj: "Get away from the shop" }
  ],
  outro: [["Holger", "Forty years, and it burns in a minute and a half. It was good paper, too."], ["Tomas", "Oleg's in the van. I mean, he's in the back. He's under the blanket, Elias. I'm sorry.", { flag: "lost_oleg", is: "s25" }], ["Tomas", "The young one, Timur. He told me what it was and where it was, very clearly, and then he died.", { flag: "lost_timur", is: "s25" }], ["Holger", "I kept one page. Yours isn't on it. It's the one with my grandson's christening on the back."]],
  reward: { cash: 600, rep: 10, unlock: ["perk:steady"], text: "Holger's last job was your grip. He would not take any money for it." } },
];
