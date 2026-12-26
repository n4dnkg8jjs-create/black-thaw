// Everything said in the directed scenes. [speaker, text]. Plain strings, so voices can be recorded from this file.
export const PRESS = {
  wake: [["Clerk", "He's awake. Put it down as six fourteen."]],
  read: [["Officer", "Vall, Henrik. Not his name. Bheem, field service."], ["Officer", "Carrying a false face in time of war. Sentence, Apparatus Nine."]],
  ask: [["Officer", "Anything to say? No. They never do, with the strap on."]],
  line: [["Technician", "Pressure's good. Two millimetres down. Clear."]],
  after: [["Clerk", "Six fifteen."], ["Technician", "Can somebody hose the lamp this time."]],
  home: 'The next transport was stopped on the viaduct road before it reached the prison. Anton had been listening.',
};
export const BOOKED = {
  desk: [["Sergeant", "Gloves off for the prints."], ["Elias", "It's a skin complaint. It weeps. The last clerk caught it."]],
  desk2: [["Sergeant", "Then keep them on. God. Write 'refused, medical'."], ["Sergeant", "Fine's four hundred. Whatever was in your pockets is ours. You can have the bench till morning."]],
  cell: [["Elias", "Nine hours. Nobody looked at my hands."]],
  out: 'Released at seven.',
};
// ---------------------------------------------------------------------------------------------------------------
// SCENE: shot lists with lines. SCENES stages them, the runner plays them with {t:'film',id}. `see` is direction and is never spoken.
// Shape of a line: ['Speaker','text']. A third entry {flag,is} means: only if that decision was made that way.
export const SCENE = {
  // ---- the opening: 50 to 70 seconds. Nobody explains anything. It ends in the shelter, without a cut, with the player in control ----
  // The opening of the game: 1918, then the mirror. Elias speaks over it, quietly, to nobody in particular.
  opening: { title: 'Opening', shots: [
    { id: 'dark', caption: ['Orenburg steppe, southern Russia', 'November 1918'], see: 'Before sunrise. Dead grass, wind. A light comes down through the cloud, then more of them.', lines: [['Elias', 'We came down in 1918.']] },
    { id: 'near', see: 'One comes in low over the camera and hits the ground.', lines: [] },
    { id: 'field', see: 'Morning, low sun. Pods half in the ground, steam, a thin green haze lying in the grass.', lines: [['Elias', 'A hundred and four of us, in eleven pods.']] },
    { id: 'hatch', see: 'A long grey-green hand takes hold of the rim. The frost under it smokes.', lines: [] },
    { id: 'rise', see: 'He climbs out and stands up, too tall, bent, against the light.', lines: [['Elias', 'Nobody asked us to come.']] },
    { id: 'grass', see: 'The grass round his feet turns black. He sees it and does not understand it. His breath hangs in the air, green.', lines: [] },
    { id: 'crew', see: 'A rise, a White Army machine gun crew. The officer looks through his glasses at the haze coming over the grass.', lines: [] },
    { id: 'fire', see: 'The order. The gun.', lines: [['Officer', 'Ogon!']] },
    { id: 'hit', see: 'They go down in the haze. One holds both hands up, open. The snow burns where the blood falls.', lines: [['Elias', 'Our breath killed people before we knew it could. So they shot at us.']] },
    { id: 'gas', see: 'The haze reaches the gun. The rifleman, then the loader, then the gunner. The gun stops.', lines: [['Elias', 'And we shot back.']] },
    { id: 'oath', caption: ['Vladivostok', '1 May 1919'], see: 'The haze thins and there is another face in the same place, young, clean, in another uniform. The camera draws back and goes along the line: steel helmets, packs, one new uniform, and faces from eleven countries.', lines: [['Elias', 'By spring there was an army for it. Eleven countries that had just been killing each other.']] },
    { id: 'parade', see: 'A barrack square of trodden earth in spring, long lines of men, rifles at the foot, an officer in front of them. An order, and every head turns a little to the right. Then back to the first face, closer, until there is only the eye.', lines: [['Parade officer', 'Eyes, right!'], ['Elias', 'It didn\'t have a name yet.']] },
    { id: 'eye', caption: ['Varnholm', 'February 2022'], see: 'An eye, amber, very close. The camera draws back from it: Elias, green, at the glass over the basin.', lines: [] },
    { id: 'wash', see: 'A tap in a cellar. Two green hands under the water.', lines: [] },
    { id: 'face', see: 'He looks up into the glass, and the human face goes on.', lines: [['Elias', 'My name is Elias.'], ['Elias', 'I go where the rest of us can\'t.']] },
    { id: 'job', see: 'The table with the map. He pulls his gloves on. A finger on the substation. The camera comes to rest behind him and the player has him.', lines: [['Anton', 'The harbours north of you are frozen until April. Until then the whole coast eats out of Varnholm.'], ['Anton', 'Tonight you turn the lights off.']] },
  ] },
  // m20. The needle room, and the one time somebody gets out of it. Runs into the next step without a pause: two soldiers and his bare hands
  strapped20: { title: 'Count to three', shots: [
    { id: 'wake', see: 'The lamp. He is strapped into the chair. The sergeant and Reyes stand in front of him.', lines: [['Soldier', "It's been moved forward. Two minutes."], ['Reyes', 'By whom, sergeant? Nobody has told me.']] },
    { id: 'pulse', see: 'Dr. Weiss at his left wrist. Her hand lies over the buckle and opens it by two holes.', lines: [['Hanna', 'The law says there has to be a doctor. I have to listen to him first.'], ['Hanna', "Don't look at me. Your pulse is terrible, both of them."], ['Elias', "You shouldn't be here."], ['Hanna', "It's the wrong hole. It only looks tight. Count to three, I'm going to drop a tray."]] },
    { id: 'clamp', see: 'The clamp takes his head. The needle comes in from the side and stops a hand\'s breadth from the temple.', lines: [['Technician', "Pressure's good. Two millimetres down."]] },
    { id: 'count', see: 'His face, the point beside it. She counts so quietly that only he can hear it. Then the tray falls on the foot of the sergeant.', lines: [['Hanna', 'One.'], ['Hanna', 'Two.'], ['Hanna', 'Three.']] },
    { id: 'steel', see: 'His left hand is out and closes round the needle. The steel smokes. The technician lets go of the lever. Then the strap on the right.', lines: [['Technician', "He's got hold of it! He's burning through it!"], ['Soldier', "Hey! He's loose! He's got his hands free!"]] },
  ] },
  checkpoint: { title: 'The checkpoint', shots: [
    { id: 'line', caption: ['Varnholm', 'February 2022'], see: 'Dusk, light snow, a tram stop with a J.A.Y. checkpoint: a trestle table, a bucket of water, one lamp. Fifteen people in line, breath, collars up, nobody talks. A loudspeaker on the lamp post.', lines: [['Loudspeaker', 'Have your papers open and your face up. It only takes a moment.']] },
    { id: 'cloth', see: 'The officer takes a wet cloth out of the bucket and wipes the cheek of an ordinary man of about fifty. The paint comes off. Green under it. The cloth begins to smoke in his glove. Nobody shouts. Two men take him by the arms and lead him out of the light. His hat stays in the snow.', lines: [['Officer', 'Face up.'], ['Woman in the line', 'That\'s Arne. He carries my coal up.'], ['Officer', 'Then wash the bucket.']] },
    { id: 'next', see: 'The next one steps up to the table, seen from behind. Then his eyes: Elias in his human face. Gloved hands at his sides, still. The officer looks for a clean corner of the cloth. A clerk with a folder under his arm passes behind the table: a back, a hat, no face.', lines: [['Officer', 'Name.'], ['Elias', 'Henrik Vall.'], ['Officer', 'Work?'], ['Elias', 'Tally clerk, at the port.'], ['Clerk', 'Nine for tomorrow, Lieutenant. Six o\'clock.'], ['Officer', 'Six? In this weather?'], ['Clerk', 'I only type them.'], ['Officer', 'This cloth\'s had it. Get me a clean one. ...Go on, Vall. Next.']] },
    { id: 'hat', see: 'He walks on. He passes the hat and does not turn his head. Behind him the line moves up one place. Klockgränd, narrow and dark, an iron door behind the bins, stairs down.', lines: [] },
    { id: 'mirror', see: 'The shelter: stove light. At the mirror he takes the human face off with both hands (seen from behind, hands low or out of frame) and there is the green one, tired. He looks at it for a moment. Behind him, small and out of focus, the red light on the radio begins to blink. He turns his head to it. The camera settles behind his shoulder and the player has him.', lines: [] },
  ] },

  // ---- act 1 ----
  shed: { title: 'Two cups (m01, short, 12 s)', shots: [
    { id: 'cups', see: 'Inside the shed (room in_net_shed, marker cups). The small table by the bunk, two enamel cups, both frozen. One has a spoon laid across the top of it. Slow push in on the spoon. Then Elias takes in the rest of the room: the coat on its hook, the cold stove, and the back door, open a hand, with snow blown in over the step. No body in this scene: he digs it out himself afterwards.', lines: [['Elias', 'He made coffee for two.'], ['Anton', 'Then he knew who was at the door.']] },
  ] },

  // ---- the middle of the game, part two. The most important scene in the game ----

  // ---- act 3 and 4 ----
  anton: { title: 'The man on the radio (m35)', shots: [
    { id: 'room', see: 'A signal room under the metro. Old relays, one lamp, a camp bed made with hospital corners, tins stacked by date. Anton (57, thin, cardigan, headset round his neck) sits against the wall holding his shoulder. There is blood on the floor, nearly black. On the wall six weeks of notes in small writing, all about Elias.', lines: [['Anton', 'You are thinner than you sound.'], ['Elias', 'A calm man, he said.'], ['Anton', 'Yes.']] },
    { id: 'twice', see: 'Elias does not come closer. Anton does not ask him to.', lines: [['Anton', 'I asked them twice. The man says there are people on it. Proceed. I said, repeat, there are people. Proceed.'], ['Anton', 'I did not ask a third time. That is the one I think about.'], ['Elias', 'Who was giving it to you?'], ['Anton', 'Valery. He sounded as if he was ordering lunch.']] },
    { id: 'knew', see: 'Close on Anton. This is the thing he has rehearsed.', lines: [['Elias', 'You knew who he was to me.'], ['Anton', 'There were two numbers on the sheet. Yours was crossed out. Valery did that himself. He said, one man asks. Two men refuse.'], ['Anton', 'And then they put you on my frequency. Every night I thought, tonight I will tell him.'], ['Elias', 'Why didn\'t you?'], ['Anton', 'You would have stopped answering. I wanted to get one of you home.']] },
    { id: 'up', see: 'A long moment. Then Elias holds out his gloved hand. It is not forgiveness. It is that the man cannot get up by himself.', lines: [['Elias', 'Can you walk?']] },
  ] },
  sergei: { title: 'Coffee for two (m37)', shots: [
    { id: 'table', see: 'The dining room of the Hotel Varn after closing. Chairs on tables, one lamp, snow against the tall windows. Sergei (66, waistcoat, white cloth over his arm, beautiful hands in white gloves) has laid a table for two and is pouring.', lines: [['Sergei', 'I hoped it would be you. Sit. It is fresh.'], ['Elias', 'You made some for Jonas.']] },
    { id: 'jonas', see: 'He finishes pouring. Not a drop on the cloth.', lines: [['Sergei', 'He took three sugars. Eleven years, and I never cured him of it.'], ['Sergei', 'He had worked out that it was one of us. He came to ask me what we should do about it. He said we.'], ['Elias', 'And Kirill?'], ['Sergei', 'Kirill wanted me to say that it was a mistake. He was holding his cap.']] },
    { id: 'photo', see: 'From his waistcoat he takes a photograph in a small frame and stands it beside the cup, as he must have done every evening. A young man against a white wall, collar open, one shirt button missing.', lines: [['Sergei', 'Nikolai. They bring me one every January. He is thirty-one. I think he is losing his hair.'], ['Sergei', 'They have your son and they say, a small thing, only a small thing. You went to the bridge for your friend, and you asked nobody. What would you have given them for him, Elias? If they had only asked for something small?']] },
    { id: 'spoon', see: 'Sergei drinks, and lays the spoon across the cup. Elias looks at it. He has the other ten photographs inside his coat, from the Embassy archive. End on his hand, not yet moving. The decision follows.', lines: [] },
  ] },
  reyes: { title: 'The school on Alder Street (m39)', shots: [
    { id: 'pegs', see: 'Dawn, snow, an empty school yard. Behind a window a row of coat pegs with paper names. Reyes in a civilian coat, no hat, his service rifle slung with the muzzle down. A carrier bag at his feet.', lines: [['Reyes', 'That was hers. Third from the left. They have never taken the name down.'], ['Reyes', 'I told her to wait for me on the bridge. It had a good view of the train, and she liked trains.']] },
    { id: 'coat', see: 'He takes a soldier\'s winter coat out of the bag. Council issue, washed, folded by somebody who is not used to folding. He turns the collar to show the number.', lines: [['Reyes', 'Somebody had put this over her and tucked it in at the sides. I hunted that number for two years. I thought, what sort of man does that, after?'], ['Reyes', 'And then he sits down in my office, and he knows her name.']] },
    { id: 'ask', see: 'His hands shake. He looks at them as if they were somebody else\'s.', lines: [['Reyes', 'I know who cut it. I want to know who said go. You know. I can hear that you know.']] },
  ] },
  onair: { title: 'Live (m40)', shots: [
    { id: 'red', see: 'The studio on the twenty-second floor. White light, a curved desk, a painted map of the province. Claire Novak (51, immaculate, reading glasses she takes off when the light goes red) sees him walk out of the dark beside camera two, in a press coat, and then take off his face. She does not get up.', lines: [['Novak', 'We are live. Are you going to kill me in front of the children?'], ['Elias', 'No. I want to ask you about seven men in socks.']] },
    { id: 'quiet', see: 'She looks at the lens, then at him, and decides to talk to him.', lines: [['Novak', 'Do you know what this city was before I had the news? They were burning houses. I gave them one story, so that they would stop making up their own.'], ['Elias', 'It isn\'t true.'], ['Novak', 'It was quiet.']] },
  ] },

  // ---- act 5 ----
  blackthaw: { title: 'Forty drums (m44)', shots: [
    { id: 'table', see: 'Tomas\'s garage at night, everybody round a workbench: Anton with his arm in a sling, Ilya, Matvei, Hanna, Misha in a borrowed jersey. Under the lamp: Sergei\'s code pad, Ilya\'s carbon copies of forty dairy passes, and the photograph of the reservoir that Elias took weeks ago. Anton writes the last word and puts the pencil down.', lines: [['Anton', 'It is Valery\'s own key. Forty, in the ice, below the intake. It says, will release with the thaw. It says, no further action needed.'], ['Hanna', 'That is the drinking water. That is three hundred thousand people.'], ['Ilya', 'I made the passes. I thought it was a great deal of milk.']] },
    { id: 'name', see: 'Elias looks at his own photograph, the pencilled depths, his own handwriting on the back.', lines: [['Elias', 'He asked me for the depths. I sent them.', { flag: 'survey', is: 'sent' }], ['Elias', 'He asked me for the depths. I would not say yes. He had them anyway.', { flag: 'survey', is: 'asked' }], ['Anton', 'I asked you. He asked me.'], ['Misha', 'What do they call it?'], ['Anton', 'Black Thaw.']] },
    { id: 'after', see: 'Nobody speaks. A kettle. Tomas turns it off. Someone has to say it and it is Pavel\'s empty chair they look at.', lines: [['Hanna', 'It\'s the poster. The one in the tram, with the glass of water. That\'s all they\'ve ever said about you. And he\'s gone and done it.'], ['Tomas', 'They\'re going to do it to four little towns at midnight. Somebody\'ll say that makes it even.'], ['Elias', 'We can burn this one lot. They\'ll make more. But they\'ll have to make it.'], ['Elias', 'And in the morning somebody goes up there with a saw.']] },
  ] },
  ice: { title: 'On the ice (m50, before the last decision)', shots: [
    { id: 'dam', see: 'First grey light. The reservoir, flat white, ringed with black forest. On the dam to the left, at one end, about fifteen cold J.A.Y. soldiers, a picket nobody has relieved since the lights went out. On the near shore one forestry lorry and five Council men in snow smocks. A few people from the city by a parked van (Sofie, Hanna; Reyes and Dahl if alive; all of them keep a good three metres from the Bheems). About two dozen people in all, no vehicles in columns, no flags. Out on the ice, forty dark rings where drums have been let in and frozen over.', lines: [['Valery', 'Come off the ice, Elias. It is done. You need only stand still, and you have never had an easier order.'], ['Josef', 'You were the best I ever taught, Valery. Come and tell them what is under there.']] },
    { id: 'valery', see: 'Valery on the shore in a long coat, a file under his arm, snow on his hair. He is not angry. He is explaining.', lines: [['Valery', 'They would have emptied four towns last night. You burned one batch, and I am grateful. In May they will fly the next one from somewhere else.'], ['Valery', 'We spoil every place we stand on. You have seen the gardens. I am only doing it once on purpose.'], ['Valery', 'This is worth four kilometres to me. I have two sons in the ground for less. I am asking you to do nothing, Elias. That is all. Do nothing until the spring.']] },
    { id: 'misha', see: 'Misha beside Elias with a saw over his shoulder. He says it quietly, so that only Elias hears.', lines: [['Misha', 'He sounds very calm.']] },
  ] },

  // ---- the endings. Each about 90 to 120 seconds, slow, few words ----
  end_water: { title: 'First Water', shots: [
    { id: 'hands', see: 'Dawn. Elias walks out alone, takes off both gloves and drops them, and holds his bare hands up so that everybody can see them. Wide, from behind the picket on the dam. It is a small group of people on a very large lake.', lines: [['Elias', 'There are forty drums under this ice. They are ours. When it melts, it goes into your taps.'], ['Elias', 'I need saws, and rope, and anyone who can stand the cold.']] },
    { id: 'rifle', see: 'Nobody moves. A long time. Then Reyes sets his rifle down on the concrete, carefully, as one puts down something asleep, and walks out onto the ice. After a few seconds Dahl. Then from the other shore a Council private who cannot be twenty.', lines: [['Reyes', 'Where do you want me?']] },
    { id: 'work', see: 'Montage without words. Saws. Steam from mouths. One rope with green hands at the front and white hands at the back, and a gap of a metre and a half between them that nobody mentions. Somebody pours coffee into the lid of a flask for one of the Bheems and afterwards does not take the lid back. A drum comes up black out of the water. Josef on a chair somebody has brought, with the 1921 letter on his knee. Valery on the shore; two of his own soldiers stand next to him, not holding him, only standing there.', lines: [] },
    { id: 'coat', see: 'The last drum. The ice gives and Misha goes in. Four people drag him out by the coat and the belt, not by the hands. They know what he is. One of them, a woman, goes to the edge and scrubs her palms with snow for a long time. Reyes kneels, takes the coat out of the carrier bag, puts it round him and does up the top button. The number is in the collar.', lines: [['Reyes', 'This is yours.'], ['Misha', 'She was still warm. I wanted you to know that. I stayed until she wasn\'t.'], ['Reyes', '...Thank you.']] },
    { id: 'river', caption: ['Varnholm', 'April'], see: 'Daylight, thin sun, the old bridge. The river runs under it, clear, with small ice. People on the bank with buckets, as if it were ordinary. Elias in a plain coat, his human face on. He kneels at the edge, takes off one glove. Two J.A.Y. soldiers lean on the parapet above. A new commander\'s poster is on the bridge pillar, the paste still wet. Very far away, guns, like somebody moving furniture. Nobody looks up. Then he takes hold of the face at the jaw and lifts it away. A woman screams. Most of the bank picks up its buckets and moves upstream of him, quickly, without running. One of the soldiers takes the strap of his rifle off his shoulder and the other one shakes his head and looks at the other side of the river. An old woman stays where she is, three metres off, and goes on filling hers.', lines: [] },
    { id: 'water', see: 'He closes the hand first, as he was taught, and waits until it is dry. Then it goes into the water to the wrist. We wait for smoke. There is none. The water goes round it. A small boy with a bucket has been watching.', lines: [['Boy', 'Is it cold?'], ['Elias', 'Yes.'], ['Boy', 'My mum says you get used to it.']] },
    { id: 'end', see: 'Wide: the river, the people well upstream, one man with a green face, one old woman, one boy. Hold. Title: FIRST WATER.', lines: [] },
  ] },
  end_thaw: { title: 'Black Thaw', shots: [
    { id: 'told', see: 'Only if he told them. Elias on the ice with bare hands up. Everybody looks at him. One soldier shouts that it is a trick, another that he is the one from the bridge. A shot into the ice in front of his feet. They stay where they are. Nobody comes.', needs: 'told', lines: [['Elias', 'There are forty drums under this ice. Please.']] },
    { id: 'quiet', see: 'Only if he let it stand. Elias walks off the ice. Valery nods to him, as one nods to a waiter. Behind them Misha has not moved.', needs: 'stand', lines: [['Misha', 'You told me in the church you would have gone with me. It isn\'t complicated, you said.'], ['Misha', 'Well. I am going out there.']] },
    { id: 'saw', see: 'Night, snow, one small lamp far out on the reservoir. Misha alone, sawing. A row of drums beside him, eleven of them. Then the lamp by itself on the ice, burning, and a saw, and a square of black water.', lines: [] },
    { id: 'spring', caption: ['Varnholm', 'March'], see: 'Rain. Icicles running. The canal comes down black with an olive edge and takes the snow off the steps. A tram stands on its rails with its lights on and the doors open. A tap in a kitchen, dripping. A queue at a standpipe that no one is standing in any more.', lines: [] },
    { id: 'radio', see: 'The cellar under the Old Town, the stove lit. Elias at the table in his good face, clean shirt, gloves on. A radio.', lines: [['Valery', 'Four four one seven. We have moved four kilometres at Kessel. It is the first time in nine years. You can come home. There is something to be pinned on you.'], ['Valery', '...Elias? You did as you were told. It is no small thing.']] },
    { id: 'cups', see: 'He switches it off. There are two cups on the table, and a roll broken in two. The bigger half lies on the other plate. He drinks a little from one cup. Then he takes the spoon and lays it across the other, which is full.', lines: [] },
    { id: 'end', see: 'From the lane, in the rain, down the iron stair and through the open door: a man at a table with a face that shows nothing at all. Title: BLACK THAW.', lines: [] },
  ] },
};
