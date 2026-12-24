// Words for conversations that are not part of a mission: being stopped and questioned, and talking to people in the street.
// Every spoken line is a plain [speaker, text] pair. Speakers here: Officer (any J.A.Y. or police), Citizen (any passer-by), Elias.
//
// A question thread: id, stage, ask (one variant is picked; a variant is a list of lines), if (when it can come up), a (answers).
// An answer: id, l (what the choice says), skill, d (difficulty 1..10), say, ok, no (lines),
//   fact {key:value} what he claims (remembered; saying something else later goes badly), if (needs), cost (kr), m (bonus or malus),
//   w (how much it matters, 1 = normal), end 'run' | 'attack' | 'show' (leave the talk with that result).
// Conditions: know:'key' (heard from people or read), ally:'id', out:'outfit tag', mask:1 (mask worn and good), torn:1, blood:1, burnt:1, night:1, armed:1, done:'m03', glove:1/0.

// what he can learn, and from whom. Shown as "You know:" in the journal line when it is picked up.
export const KNOW = {
  brandt: 'Sergeant Brandt signs the night sheets at the cannery',
  stamp: 'The new papers have a notch cut in the stamp. The old ones stay good until New Year',
  tram: 'The number six tram has not run since noon',
  form: 'Solvent workers carry a Form Twelve: skin burns, gloves allowed',
  halvors: 'Sergeant Halvors has a boy at School 14 with bad lungs',
  shift: 'The foundry changes shift at two and at ten',
  strip: 'Swab strips turn on bleach as well. The police know it and hate it',
  quota: 'Patrols have to bring in three people a day, and they are short',
};

export const THREADS = [
  // ---------------- stopped in the street ----------------
  { id: 'hour', stage: 'stop', ask: [
      [['Officer', 'Stop there. Where were you in the last hour?']],
      [['Officer', 'You. Stand still. Tell me where you\'ve been since the bell went.']] ],
    a: [
      { id: 'work', l: 'At work. I came straight from there.', skill: 'deceit', d: 4, fact: { hour: 'work' }, say: [['Elias', 'At work. I came straight from there. Same road I take every day.']], ok: [['Officer', 'Then you\'ll know it well enough to keep walking. In a moment.']], no: [['Officer', 'Straight from work. With no snow on your boots?']] },
      { id: 'home', l: 'At home, asleep. I\'m on nights.', skill: 'nerve', d: 4, fact: { hour: 'home' }, say: [['Elias', 'Asleep. I\'m on nights this week.']], ok: [['Officer', 'My brother\'s on nights. He looks like you do.']], no: [['Officer', 'Asleep. Fully dressed. In that coat.']] },
      { id: 'queue', l: 'In the bread queue. Forty minutes for one loaf.', skill: 'charisma', d: 4, fact: { hour: 'queue' }, say: [['Elias', 'In the bread queue. Forty minutes for one loaf, and I didn\'t get the loaf.']], ok: [['Officer', 'Nobody did. They sent it to the barracks.']], no: [['Officer', 'Which queue? The one on the corner closed at nine.']] },
      { id: 'foundry', l: 'The foundry. We changed over at two.', if: { know: 'shift' }, skill: 'deceit', d: 2, m: .1, fact: { hour: 'work', job: 'foundry' }, say: [['Elias', 'Foundry. We changed over at two. Ask at the gate, there were ninety of us.']], ok: [['Officer', 'Two o\'clock. That\'s right. I heard the siren.']], no: [['Officer', 'Ninety of you. And I get the one who sweats.']] } ] },
  { id: 'where', stage: 'stop', if: { night: 1 }, ask: [
      [['Officer', 'It\'s late to be out. Where are you going?']],
      [['Officer', 'Nobody walks here at this hour. Where to?']] ],
    a: [
      { id: 'clinic', l: 'The clinic. It\'s my sister.', skill: 'charisma', d: 4, fact: { to: 'clinic' }, say: [['Elias', 'The clinic. My sister\'s been there since Monday. They let me sit with her at night.']], ok: [['Officer', 'Which bed? No. Never mind. Go and sit with her.']], no: [['Officer', 'The clinic is behind you.']] },
      { id: 'shift', l: 'Night shift. I\'m already late.', skill: 'deceit', d: 4, fact: { to: 'work' }, say: [['Elias', 'Night shift. I\'m late already, and every minute is off my wage.']], ok: [['Officer', 'Mine too. Go on, then.']], no: [['Officer', 'Then you\'ll have a night pass. Show me the night pass.']] },
      { id: 'brandt', l: 'The cannery. Sergeant Brandt signs me in.', if: { know: 'brandt' }, skill: 'deceit', d: 2, m: .15, fact: { to: 'work', job: 'cannery' }, say: [['Elias', 'The cannery. Sergeant Brandt signs me in, and he writes the time down himself.']], ok: [['Officer', 'Brandt. God help you. Run, if I were you.']], no: [['Officer', 'Everybody knows Brandt\'s name this week.']] },
      { id: 'air', l: 'Nowhere. I couldn\'t sleep.', skill: 'nerve', d: 6, fact: { to: 'walk' }, say: [['Elias', 'Nowhere. I couldn\'t sleep. Do you sleep?']], ok: [['Officer', 'No. Not since the autumn.']], no: [['Officer', 'I ask the questions. You answer them.']] } ] },
  { id: 'burnt', stage: 'stop', if: { burnt: 1 }, ask: [
      [['Officer', 'What\'s that smell? Something\'s burnt.'], ['Officer', 'It\'s you. It\'s your sleeve.']],
      [['Officer', 'You smell like a chemist\'s fire. Why is that?']] ],
    a: [
      { id: 'stove', l: 'The stove. I leaned over it, that\'s all.', skill: 'deceit', d: 5, fact: { burn: 'stove' }, say: [['Elias', 'The stove. I leaned over it. It\'s the only coat I\'ve got.']], ok: [['Officer', 'My mother\'s house smells like that. Get it mended.']], no: [['Officer', 'Coal doesn\'t eat holes with clean edges.']] },
      { id: 'solvent', l: 'Solvent, from work. It\'s on my form.', if: { know: 'form' }, skill: 'deceit', d: 2, m: .12, fact: { burn: 'solvent', hands: 'solvent' }, say: [['Elias', 'Solvent. A drum split on Tuesday. It\'s on my Form Twelve, burns and gloves both.']], ok: [['Officer', 'Form Twelve. Another one. They should burn that place down.']], no: [['Officer', 'Then you\'ll have the form on you.']] },
      { id: 'joke', l: 'You should smell the other coat.', skill: 'charisma', d: 6, say: [['Elias', 'You should smell the other coat.']], ok: [['Officer', 'All right. All right, I\'ve worn this one since Sunday.']], no: [['Officer', 'I wasn\'t laughing. Were you laughing?']] },
      { id: 'fire', l: 'There was a fire on our stairs.', skill: 'nerve', d: 4, fact: { burn: 'fire' }, say: [['Elias', 'There was a fire on our stairs. We carried an old woman down. You can write that in your book.']], ok: [['Officer', 'Is she all right?'], ['Elias', 'She\'s cold. Like everyone.']], no: [['Officer', 'No fire was called in today. I\'d have had to stand outside it.']] } ] },
  { id: 'blood', stage: 'stop', if: { blood: 1 }, ask: [
      [['Officer', 'There\'s blood on you.'], ['Officer', 'Don\'t look at it. Look at me. Whose is it?']] ],
    a: [
      { id: 'mine', l: 'Mine. I went over on the ice.', skill: 'nerve', d: 5, fact: { blood: 'mine' }, say: [['Elias', 'Mine. I went over on the ice by the steps. The nose bleeds more than it hurts.']], ok: [['Officer', 'Third one today. Put snow on it.']], no: [['Officer', 'Your nose is dry.']] },
      { id: 'pig', l: 'A pig\'s. I carry for the butcher.', skill: 'deceit', d: 5, fact: { blood: 'work', job: 'butcher' }, say: [['Elias', 'A pig\'s. I carry for the butcher on market days. It never comes out.']], ok: [['Officer', 'He still gets pigs? Tell him I asked.']], no: [['Officer', 'There hasn\'t been a pig in this city since October.']] },
      { id: 'man', l: 'A man fell in front of the tram. I held him.', skill: 'charisma', d: 5, fact: { blood: 'other' }, say: [['Elias', 'A man went down in front of the tram. I held him until they came. I don\'t know if he lived.']], ok: [['Officer', 'Sit down somewhere. You\'re shaking.']], no: [['Officer', 'Which tram? Which stop? Who came?']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },

  // ---------------- things that have happened since ----------------
  { id: 'crates', stage: 'papers', ask: [
      [['Officer', 'Port authority, it says. Stock clerk.'], ['Officer', 'And what does a stock clerk do on my street?']] ],
    a: [
      { id: 'crates', l: 'I count crates. Badly, it seems.', skill: 'charisma', d: 3, fact: { job: 'clerk' }, plus: { out: 'dock' }, say: [['Elias', 'I count crates. This morning there was one too few. So now I\'m walking, in case it\'s gone out for bread.']], ok: [['Officer', 'It\'ll be in our canteen. Don\'t tell them I said so.']], no: [['Officer', 'Very good. Now say it again without the joke.']] },
      { id: 'nils', l: 'Ask Nils Oren. He signs my hours.', if: { done: 'm02' }, skill: 'deceit', d: 2, m: .12, fact: { job: 'clerk' }, say: [['Elias', 'Ask Nils Oren, pier two. He signs my hours, and he takes one off for walking about.']], ok: [['Officer', 'Oren. He once threw a sergeant in the harbour. Did you know that? By accident.']], no: [['Officer', 'Oren would sign for his cat.']] },
      { id: 'boring', l: 'Tell him about stocktaking. All of it.', skill: 'nerve', d: 4, fact: { job: 'clerk' }, say: [['Elias', 'It\'s the second-quarter carry-over. If the opening count is wrong, then the closing count is also wrong, but by a different amount, and then there\'s a form.']], ok: [['Officer', 'Stop. Stop. Go away.']], no: [['Officer', 'My wife does stocktaking. It\'s the first quarter that\'s carried.']] } ] },
  { id: 'brother', stage: 'stop', if: { done: 'm25' }, ask: [
      [['Officer', 'They\'ve got the Kessel man. Did you see? My brother was on that bridge.'], ['Officer', 'What would you do with him?']] ],
    a: [
      { id: 'ask', l: 'I\'d ask him who told him to.', skill: 'nerve', d: 4, say: [['Elias', 'I\'d ask him who told him to.']], ok: [['Officer', '...Nobody\'s asked that. I haven\'t heard one person ask that.'], ['Officer', 'Go home.']], no: [['Officer', 'I don\'t care who told him to.']] },
      { id: 'name', l: 'What was your brother\'s name?', skill: 'charisma', d: 3, say: [['Elias', 'What was his name? Your brother.']], ok: [['Officer', 'Henrik. He was going to do my gutters. ...All right. Off you go.']], no: [['Officer', 'You don\'t get to have his name.']] },
      { id: 'hang', l: 'What everybody would.', skill: 'deceit', d: 3, say: [['Elias', 'What everybody would.']], ok: [['Officer', 'Yes. Well. It won\'t mend the gutters.']], no: [['Officer', 'You said that very quietly.']] } ] },
  { id: 'poster', stage: 'face', if: { done: 'm31' }, ask: [
      [['Officer', 'Stand next to that. The poster. Now turn your head, like he does.'], ['Officer', 'Hm.']] ],
    a: [
      { id: 'ugly', l: 'He\'s got better hair.', skill: 'charisma', d: 4, say: [['Elias', 'He\'s got better hair. I\'d be flattered, only my wife laughed.']], ok: [['Officer', 'He has, too. Everybody looks like that man if you\'re cold enough.']], no: [['Officer', 'Hair grows. Chin up.']] },
      { id: 'reward', l: 'If it was me I\'d want the reward.', skill: 'nerve', d: 4, say: [['Elias', 'A thousand crowns, it says. For that I\'d hand myself in.']], ok: [['Officer', 'It\'s before tax. Go on.']], no: [['Officer', 'I could do with twenty thousand.']] },
      { id: 'vik', l: 'I\'m the button man. Ask anyone.', if: { done: 's17' }, skill: 'deceit', d: 2, m: .12, fact: { job: 'buttons' }, say: [['Elias', 'I\'m Vik. I sell buttons. Your lot put my hands on a stove. Do you want to see them?']], ok: [['Officer', 'No. No, I heard about that. Sorry. Go on.']], no: [['Officer', 'Vik left town. I read it this morning.']] },
      { id: 'hit', l: '(Hit him)', end: 'attack' } ] },
  { id: 'stove', stage: 'gloves', ask: [
      [['Officer', 'We\'ve got a stove in the guardroom.'], ['Officer', 'You put your hands on it. If you scream, you can go home. That\'s how they want it done now.']] ],
    a: [
      { id: 'who', l: 'How many has it found?', skill: 'nerve', d: 4, say: [['Elias', 'How many has it found? Your stove.']], ok: [['Officer', 'None. It\'s... none. Fourteen people and none.'], ['Officer', 'Keep them on. I didn\'t see you.']], no: [['Officer', 'You could be the first.']] },
      { id: 'you', l: 'Does it have to be you who does it?', skill: 'charisma', d: 4, say: [['Elias', 'Does it have to be you who does it?']], ok: [['Officer', 'I drew it. We draw matches.'], ['Officer', 'I\'ll say I couldn\'t find anybody. Go on. Before I change my mind.']], no: [['Officer', 'It\'s me today and it\'s you today. Gloves.']] },
      { id: 'burnt', l: 'Mine are burnt already. From last week.', skill: 'deceit', d: 5, fact: { hands: 'burn' }, say: [['Elias', 'I\'ve done it. Last week, Foundry district. They told me I\'d only have to do it once.']], ok: [['Officer', 'You should have a slip for that. Never mind. I\'m not doing it twice to anybody.']], no: [['Officer', 'Then there\'s a slip. Everybody gets a slip.']] },
      { id: 'show', l: '(Take the gloves off)', end: 'show' } ] },
  { id: 'water', stage: 'stop', if: { done: 'm17' }, ask: [
      [['Officer', 'What have you got in the bottle?'], ['Officer', 'We\'re to ask everyone with a bottle.']] ],
    a: [
      { id: 'boil', l: 'Water. Boiled. Are you boiling yours?', skill: 'charisma', d: 3, say: [['Elias', 'Water. I boil it first. Aren\'t you boiling yours?']], ok: [['Officer', 'They said we didn\'t have to. ...Should I?'], ['Elias', 'I would.']], no: [['Officer', 'It\'s an offence to say the water\'s bad.']] },
      { id: 'drink', l: '(Drink some, and offer him the rest)', skill: 'nerve', d: 3, say: [['Elias', 'Here. Have some. It\'s only cold.']], ok: [['Officer', 'No. Thanks. No. I believe you.']], no: [['Officer', 'Pour it out. Let me see it run.']] },
      { id: 'gran', l: 'It\'s for my neighbour. She can\'t do the stairs.', skill: 'deceit', d: 3, fact: { street: 'tallow' }, say: [['Elias', 'It\'s for my neighbour. She can\'t do the stairs, and the pipe\'s frozen.']], ok: [['Officer', 'Mind you don\'t slip with it, then.']], no: [['Officer', 'Which neighbour? What floor?']] } ] },

  // ---------------- papers ----------------
  { id: 'stamp', stage: 'papers', ask: [
      [['Officer', 'Papers.'], ['Officer', 'This stamp is from October. They changed it in November.']],
      [['Officer', 'Papers, please.'], ['Officer', 'Hm. This is the old stamp. Why have you got the old stamp?']] ],
    a: [
      { id: 'notch', l: 'The old ones are good until New Year.', if: { know: 'stamp' }, skill: 'nerve', d: 1, m: .15, say: [['Elias', 'The notch is for new cards. The old ones are good until New Year. It\'s on the wall at your own station.']], ok: [['Officer', 'So it is. They tell us nothing, you know.']], no: [['Officer', 'Don\'t tell me what\'s on my wall.']] },
      { id: 'queue', l: 'I queued two mornings. They ran out of ink.', skill: 'charisma', d: 4, say: [['Elias', 'I queued two mornings for the new one. On the second they ran out of ink.']], ok: [['Officer', 'Ink. Last week it was chairs.']], no: [['Officer', 'There\'s ink. I had mine done on Friday.']] },
      { id: 'look', l: 'It\'s the same man in the photograph.', skill: 'nerve', d: 5, say: [['Elias', 'It\'s the same man in the photograph. Isn\'t that what the photograph is for?']], ok: [['Officer', 'It is. More or less.']], no: [['Officer', 'You\'re very calm about a wrong stamp.']] },
      { id: 'bribe', l: 'Perhaps there\'s a fee for the old stamp.', cost: 120, skill: 'charisma', d: 3, w: 1.6, say: [['Elias', 'Perhaps there\'s a fee. For the old stamp. I\'d rather pay it here than stand in that queue.']], ok: [['Officer', 'There is a fee. As it happens.']], no: [['Officer', 'Put that away. My sergeant is standing right there.']] } ] },
  { id: 'number', stage: 'papers', ask: [
      [['Officer', 'Give me the card. Now tell me what it says.'], ['Officer', 'The number. Don\'t look at the card. Look at me.']] ],
    a: [
      { id: 'recite', l: 'Give the number, evenly.', skill: 'nerve', d: 4, say: [['Elias', 'Seven, seven, one. Four, oh, two. Six. I\'ve had to say it often enough.']], ok: [['Officer', 'Six. Good.']], no: [['Officer', 'You slowed down at the end. Why did you slow down?']] },
      { id: 'wrong', l: 'Who knows their own number?', skill: 'charisma', d: 5, say: [['Elias', 'Do you know yours? Without looking?']], ok: [['Officer', 'Four, four, something. No. Fair enough.']], no: [['Officer', 'Yes. Nine, one, one, eight, three, oh, two. Your turn.']] },
      { id: 'birth', l: 'Give the date of birth instead, and the street.', skill: 'deceit', d: 4, fact: { street: 'tallow' }, say: [['Elias', 'I know the birthday and I know the street. Second of March, Tallow Street. The number I\'d have to read.']], ok: [['Officer', 'Tallow Street. My aunt was on Tallow Street.']], no: [['Officer', 'I didn\'t ask for a birthday.']] },
      { id: 'temper', l: 'Three times this week. Write it down for once.', skill: 'nerve', d: 6, w: 1.3, say: [['Elias', 'Three times this week. Three. Write it down for once and tell the next man.']], ok: [['Officer', 'Keep your voice down. Here. Take it.']], no: [['Officer', 'Now I\'m interested in you.']] } ] },
  { id: 'job', stage: 'papers', ask: [
      [['Officer', 'It says clerk here. You don\'t look like a clerk.'], ['Officer', 'What do you do?']],
      [['Officer', 'Occupation. In your own words, please.']] ],
    a: [
      { id: 'dock', l: 'I load ships. The card is years old.', skill: 'deceit', d: 4, fact: { job: 'dock' }, m: 0, plus: { out: 'dock' }, say: [['Elias', 'I load ships. The card\'s from when I had a chair to sit on.']], ok: [['Officer', 'We\'ve all come down in the world.']], no: [['Officer', 'Dockers have hands like shovels. Let\'s see yours.']] },
      { id: 'clerk', l: 'I am a clerk. Water board, second floor.', skill: 'deceit', d: 4, fact: { job: 'clerk' }, plus: { out: 'official' }, say: [['Elias', 'I am a clerk. Water board, second floor. If your pipes freeze, you\'ll get a letter from me.']], ok: [['Officer', 'I did get a letter from you. Go on.']], no: [['Officer', 'The water board\'s been shut since the flood.']] },
      { id: 'none', l: 'Nothing, since the autumn.', skill: 'charisma', d: 3, fact: { job: 'none' }, say: [['Elias', 'Nothing, since the autumn. If you hear of something, I\'m strong and I\'m on time.']], ok: [['Officer', 'They\'re taking men at the salt sheds. Say I sent you.']], no: [['Officer', 'Nothing. And yet you eat.']] },
      { id: 'cannery', l: 'Cannery, nights. Ask Brandt.', if: { know: 'brandt' }, skill: 'deceit', d: 2, m: .15, fact: { job: 'cannery' }, say: [['Elias', 'Cannery, nights. Ask Brandt. He\'ll say something rude, and then he\'ll say yes.']], ok: [['Officer', 'He would, too. Here\'s your card.']], no: [['Officer', 'I will ask him. Stand there while I do.']] } ] },
  { id: 'far', stage: 'papers', ask: [
      [['Officer', 'This address is across the river. How did you get here?']] ],
    a: [
      { id: 'walk', l: 'I walked. The six isn\'t running.', if: { know: 'tram' }, skill: 'deceit', d: 1, m: .15, fact: { way: 'walk' }, say: [['Elias', 'I walked. The six hasn\'t run since noon, or hadn\'t you heard?']], ok: [['Officer', 'I\'ve heard. I\'ve had to walk it too.']], no: [['Officer', 'That\'s a long walk in thin gloves.']] },
      { id: 'six', l: 'I took the six.', skill: 'deceit', d: 5, m: -.1, fact: { way: 'tram' }, say: [['Elias', 'I took the six. It was full, as ever.']], ok: [['Officer', 'As ever.']], no: [['Officer', 'The six has been standing in the depot all day.']] },
      { id: 'lift', l: 'A friend with a van dropped me.', skill: 'charisma', d: 4, fact: { way: 'van' }, say: [['Elias', 'A friend with a bread van dropped me at the corner. He\'d have waited, but he\'s got bread.']], ok: [['Officer', 'If he\'s got bread, introduce us.']], no: [['Officer', 'What\'s his name? This friend with the van.']] },
      { id: 'tomas', l: 'Tomas from the garage. Ring him.', if: { ally: 'tomas' }, skill: 'charisma', d: 2, m: .15, fact: { way: 'van' }, say: [['Elias', 'Tomas, from the garage under the viaduct. He does your sergeant\'s brakes. Ring him.']], ok: [['Officer', 'That Tomas. He owes me a tyre. Go on.']], no: [['Officer', 'I\'ll do that. When I\'m finished with you.']] } ] },

  // ---------------- the face at one metre ----------------
  { id: 'jaw', stage: 'face', ask: [
      [['Officer', 'Chin up. Turn to the light.'], ['Officer', 'There\'s a line under your jaw. What is that?']] ],
    a: [
      { id: 'scar', l: 'Shrapnel. The clinic did what it could.', skill: 'deceit', d: 5, fact: { face: 'scar' }, say: [['Elias', 'Shrapnel. The clinic did what it could with it. Children stare as well.']], ok: [['Officer', 'Sorry. I have to ask.']], no: [['Officer', 'That isn\'t a scar. Scars don\'t lift.']] },
      { id: 'hold', l: 'Hold his eyes and say nothing.', skill: 'nerve', d: 5, say: [['Elias', 'Have a good look.']], ok: [['Officer', 'No. It\'s all right. It\'s the light here.']], no: [['Officer', 'Your eyes move. Nothing round them does.']] },
      { id: 'shave', l: 'A blunt razor and cold water.', skill: 'charisma', d: 5, m: .04, fact: { face: 'razor' }, say: [['Elias', 'A blunt razor and cold water. If you know where to buy blades, I\'ll kiss you.']], ok: [['Officer', 'Please don\'t. Try the barber on Alder Street.']], no: [['Officer', 'Then it would bleed. It isn\'t bleeding.']] },
      { id: 'hit', l: '(Hit him before he touches it)', end: 'attack' } ] },
  { id: 'sweat', stage: 'face', ask: [
      [['Officer', 'Your neck\'s wet. Your forehead\'s dry as paper.'], ['Officer', 'Explain that to me.']] ],
    a: [
      { id: 'fever', l: 'Fever. I wouldn\'t stand that close.', skill: 'charisma', d: 4, fact: { face: 'fever' }, say: [['Elias', 'Fever. Half our staircase has it. I wouldn\'t stand that close.']], ok: [['Officer', 'God. Then go home. Go home and stay there.']], no: [['Officer', 'Fever makes the face shine. Yours doesn\'t.']] },
      { id: 'cream', l: 'Frost cream. The doctor hands it out.', skill: 'deceit', d: 4, fact: { face: 'cream' }, say: [['Elias', 'Frost cream. The doctor hands it out by the tin. It\'s like wearing a plate.']], ok: [['Officer', 'Does it work? My ears are gone.']], no: [['Officer', 'Wipe it off, then.']] },
      { id: 'hanna', l: 'Dr Weiss treats me. She\'s at the laboratory.', if: { ally: 'hanna' }, skill: 'deceit', d: 2, m: .12, fact: { face: 'cream' }, say: [['Elias', 'Dr Weiss treats me for it. Research district, Annex Two. She\'ll be pleased to be rung at this hour.']], ok: [['Officer', 'Annex Two. No, no. I don\'t want to ring Annex Two.']], no: [['Officer', 'Anyone can read a name off a door.']] },
      { id: 'still', l: 'I\'m frightened. You\'ve got a rifle.', skill: 'nerve', d: 5, say: [['Elias', 'I\'m frightened. You\'ve got a rifle, and you\'re looking at my neck.']], ok: [['Officer', 'It isn\'t loaded. Don\'t tell anyone that.']], no: [['Officer', 'You don\'t sound frightened. That\'s what bothers me.']] } ] },
  { id: 'mouth', stage: 'face', ask: [
      [['Officer', 'Say something.'], ['Elias', 'What do you want me to say?'], ['Officer', 'Your mouth is late. It moves after the words.']] ],
    a: [
      { id: 'cold', l: 'It\'s fourteen below. So is my face.', skill: 'charisma', d: 4, fact: { face: 'cold' }, say: [['Elias', 'It\'s fourteen below. My face stopped an hour ago.']], ok: [['Officer', 'Mine too. Look, I can\'t whistle.']], no: [['Officer', 'We\'re both cold. Only one of us looks like that.']] },
      { id: 'tooth', l: 'A tooth out this morning. I can\'t feel it.', skill: 'deceit', d: 4, fact: { face: 'tooth' }, say: [['Elias', 'I had a tooth out this morning. I can\'t feel anything from here to here.']], ok: [['Officer', 'Which dentist? No, don\'t tell me. They\'re all butchers.']], no: [['Officer', 'Open, then. Let me see the hole.']] },
      { id: 'burn', l: 'I was in a fire. This is what they gave me.', skill: 'nerve', d: 5, m: .05, fact: { face: 'scar' }, say: [['Elias', 'I was in a fire. This is what they gave me back. Do you want to see where it stops?']], ok: [['Officer', 'No. No, I\'m sorry. Go on.']], no: [['Officer', 'Yes. I do.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'wound', stage: 'face', if: { torn: 1 }, ask: [
      [['Officer', 'You\'re torn. There, by the ear.'], ['Officer', 'Why isn\'t it bleeding?']] ],
    a: [
      { id: 'dressing', l: 'It\'s the dressing you can see, not me.', skill: 'deceit', d: 5, fact: { face: 'scar' }, say: [['Elias', 'That\'s the dressing you can see, not me. It comes loose in the cold.']], ok: [['Officer', 'Get it changed. It\'s turning my stomach.']], no: [['Officer', 'Dressings don\'t have pores.']] },
      { id: 'cold', l: 'It bled. It froze.', skill: 'nerve', d: 5, say: [['Elias', 'It bled. It froze. Give it a warm room and you\'ll see.']], ok: [['Officer', 'I\'ll take your word for it.']], no: [['Officer', 'We\'ve got a warm room. Come along.']] },
      { id: 'pay', l: 'Two hundred, and you never saw my ear.', cost: 200, skill: 'charisma', d: 4, w: 1.5, say: [['Elias', 'Two hundred, and you never saw my ear.']], ok: [['Officer', 'What ear?']], no: [['Officer', 'Two hundred. What\'s under there that\'s worth two hundred?']] },
      { id: 'hit', l: '(Hit him)', end: 'attack' } ] },

  // ---------------- gloves off ----------------
  { id: 'off', stage: 'gloves', ask: [
      [['Officer', 'Gloves off.']],
      [['Officer', 'Now the gloves. Both of them.']] ],
    a: [
      { id: 'form', l: 'Form Twelve. Solvent burns. Look it up.', if: { know: 'form' }, skill: 'nerve', d: 2, m: .12, fact: { hands: 'solvent' }, say: [['Elias', 'Form Twelve. Solvent burns. They come off in a clinic, or the skin comes with them.']], ok: [['Officer', 'Form Twelve. Keep them on. Please keep them on.']], no: [['Officer', 'Everyone\'s got a Form Twelve and nobody\'s got it with him.']] },
      { id: 'frost', l: 'Frostbite. Two fingers are gone already.', skill: 'deceit', d: 5, fact: { hands: 'frost' }, say: [['Elias', 'Frostbite. Two fingers are gone already. If I take the glove off, a third comes with it.']], ok: [['Officer', 'My cousin lost four. All right. Leave them.']], no: [['Officer', 'I count ten. You\'re moving all of them.']] },
      { id: 'rash', l: 'It\'s catching. The doctor wrote it down.', skill: 'charisma', d: 5, fact: { hands: 'rash' }, say: [['Elias', 'It\'s catching. The doctor wrote it down, and then he washed his hands for a long time.']], ok: [['Officer', 'Step back. No, further. Go.']], no: [['Officer', 'I\'ve had my needle. Off.']] },
      { id: 'show', l: '(Take the gloves off)', end: 'show' } ] },
  { id: 'reason', stage: 'gloves', ask: [
      [['Officer', 'Every man who won\'t take his gloves off has a reason.'], ['Officer', 'I\'d like yours.']] ],
    a: [
      { id: 'cold', l: 'It\'s winter.', skill: 'nerve', d: 6, say: [['Elias', 'It\'s winter.']], ok: [['Officer', 'It is. God help me, it is.']], no: [['Officer', 'That\'s not a reason. That\'s a season.']] },
      { id: 'shame', l: 'My hands aren\'t nice to look at.', skill: 'charisma', d: 4, fact: { hands: 'burn' }, say: [['Elias', 'They aren\'t nice to look at. My wife used to hold them, and then she stopped.']], ok: [['Officer', 'All right. You don\'t have to. All right.']], no: [['Officer', 'I\'ve seen worse. Show me.']] },
      { id: 'oil', l: 'Engine oil. You\'ll have it on your book.', skill: 'deceit', d: 4, fact: { hands: 'oil', job: 'garage' }, say: [['Elias', 'Engine oil, to the elbow. Touch my hand and you\'ll have it all over your nice book.']], ok: [['Officer', 'Keep it off my book.']], no: [['Officer', 'It\'s a cheap book. Go on.']] },
      { id: 'bribe', l: 'A hundred and fifty, and they stay on.', cost: 150, skill: 'charisma', d: 4, w: 1.5, say: [['Elias', 'A hundred and fifty, and they stay on. We\'d both be home sooner.']], ok: [['Officer', 'Put it in the book. In the book, not in my hand.']], no: [['Officer', 'You\'d pay that not to take off a glove?']] } ] },
  { id: 'quota', stage: 'gloves', ask: [
      [['Officer', 'I\'ve two more to bring in before I can go home.'], ['Officer', 'So take them off, or be one of the two.']] ],
    a: [
      { id: 'other', l: 'You want a real one. The bar by the canal.', if: { know: 'quota' }, skill: 'deceit', d: 3, m: .1, say: [['Elias', 'Then you want somebody who counts. There are two men selling stamps in the bar by the canal. They won\'t run, they\'re drunk.']], ok: [['Officer', 'The bar by the canal. If you\'re lying, I\'ll know your coat.']], no: [['Officer', 'Or I take the one I\'ve got.']] },
      { id: 'halvors', l: 'Halvors would let me go. How\'s his boy?', if: { know: 'halvors' }, skill: 'charisma', d: 2, m: .12, say: [['Elias', 'Halvors would let me go. How\'s his boy? Is he breathing any better?']], ok: [['Officer', 'You know Halvors? A bit better. They got him a mask. Go on.']], no: [['Officer', 'Halvors isn\'t here, is he.']] },
      { id: 'paper', l: 'Bring me in and you\'ll write till midnight.', skill: 'nerve', d: 5, say: [['Elias', 'Bring me in and it\'s four forms and a doctor. You\'ll be writing until midnight. I\'ve nowhere to be.']], ok: [['Officer', 'Five forms. They added one. Get lost.']], no: [['Officer', 'I like writing.']] },
      { id: 'beg', l: 'Please. I have children upstairs.', skill: 'charisma', d: 4, fact: { home: 'children' }, say: [['Elias', 'Please. There are two children upstairs, and the stove\'s lit.']], ok: [['Officer', 'Christ. Go. Go on, before he looks round.']], no: [['Officer', 'Everybody has children. Gloves.']] } ] },

  // ---------------- the strip ----------------
  { id: 'strip', stage: 'swab', ask: [
      [['Officer', 'Hold out your palm. It\'s a strip of paper. It doesn\'t hurt.'], ['Officer', 'Unless it goes green.']] ],
    a: [
      { id: 'bleach', l: 'It\'ll turn. I scrub floors with bleach.', if: { know: 'strip' }, skill: 'nerve', d: 3, m: .1, fact: { hands: 'bleach', job: 'cleaner' }, say: [['Elias', 'It\'ll turn. I\'ve scrubbed floors with bleach since four this morning. Then you\'ll shoot a cleaner, and they\'ll ask you why.']], ok: [['Officer', 'Bleach. They warned us about bleach. Put the glove back on.']], no: [['Officer', 'Then we\'ll wash it and wait.']] },
      { id: 'wrist', l: 'Do the wrist. The palm is an open burn.', skill: 'deceit', d: 5, fact: { hands: 'burn' }, say: [['Elias', 'Do the wrist. The palm\'s an open burn, you\'d only get blood on it.']], ok: [['Officer', 'Wrist, then. Hold still. Nothing. There you are.']], no: [['Officer', 'The palm. It says the palm.']] },
      { id: 'clean', l: 'Is that strip clean? You used it on him.', skill: 'charisma', d: 6, say: [['Elias', 'Is that one clean? You had it in your pocket. I saw you use it on the last man.']], ok: [['Officer', 'It\'s the last one I\'ve got. Damn it. Go on, go.']], no: [['Officer', 'Open your hand.']] },
      { id: 'hit', l: '(Take his wrist instead)', end: 'attack' } ] },
  { id: 'count', stage: 'swab', ask: [
      [['Officer', 'I\'m going to count to three, and then he\'s going to hold your arm.'], ['Officer', 'One.']] ],
    a: [
      { id: 'calm', l: 'You won\'t need three. Here.', skill: 'nerve', d: 6, w: 1.3, say: [['Elias', 'You won\'t need three. Here. Take it.']], ok: [['Officer', 'No. If it was you, you\'d have run by now.']], no: [['Officer', 'Two. Hold his arm.']] },
      { id: 'dead', l: 'What happens to you if it turns?', skill: 'charisma', d: 6, w: 1.3, say: [['Elias', 'Think about it. If it turns, you\'re the one holding my hand.']], ok: [['Officer', 'We\'ll say it was clear. It was clear. Go away.']], no: [['Officer', 'That\'s why he\'s holding the rifle.']] },
      { id: 'name', l: 'Ring Captain Reyes first. He knows my file.', if: { done: 'm15' }, skill: 'deceit', d: 4, m: .05, say: [['Elias', 'Ring Captain Reyes first. He\'ll want to know who spoiled three weeks of work.']], ok: [['Officer', 'You\'re one of his? You might have said. Go.']], no: [['Officer', 'Reyes works alone. Everybody knows that.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },

  // ---------------- somebody points ----------------
  { id: 'hand', stage: 'witness', ask: [
      [['Citizen', 'That\'s him. I saw his hand. It was smoking.'], ['Officer', 'Is that right? Show the lady some respect and answer her.']] ],
    a: [
      { id: 'cig', l: 'It was a cigarette.', skill: 'charisma', d: 4, fact: { burn: 'cigarette' }, say: [['Elias', 'It was a cigarette. I\'m sorry if the smoke got in your eyes.']], ok: [['Citizen', 'It was. It might have been. It was dark.']], no: [['Citizen', 'I know what a cigarette looks like. I bury my husband on Friday, I\'m not stupid.']] },
      { id: 'pity', l: 'You\'re tired. We all see them now.', skill: 'charisma', d: 5, say: [['Elias', 'You\'re frightened. So am I. We all see them everywhere now.']], ok: [['Citizen', 'I haven\'t slept. I haven\'t slept since they took next door.'], ['Officer', 'Go home, madam.']], no: [['Citizen', 'Don\'t you talk to me softly. Look at his hands!']] },
      { id: 'turn', l: 'She sells coal without a licence. Ask her.', skill: 'deceit', d: 4, w: 1.2, say: [['Elias', 'Ask her about the coal in her pram. I said I\'d report it, and now I\'m green.']], ok: [['Officer', 'What coal?'], ['Citizen', 'What? There\'s no. I never.']], no: [['Officer', 'There\'s no coal in there. There\'s a baby in there.']] },
      { id: 'hold', l: 'Say nothing. Let the officer decide.', skill: 'nerve', d: 5, say: [['Elias', 'I\'ve nothing to say to that.']], ok: [['Officer', 'That\'s the eleventh this week. Everyone\'s green to someone.']], no: [['Officer', 'I\'d have something to say to it.']] } ] },
  { id: 'coat', stage: 'witness', ask: [
      [['Citizen', 'That coat. That\'s the coat. He came out of the yard, and there was a man on the ground.'], ['Officer', 'You heard. What about it?']] ],
    a: [
      { id: 'issue', l: 'Half the city was given this coat.', skill: 'nerve', d: 4, say: [['Elias', 'Half the city was given this coat. They handed them out at the station in November.']], ok: [['Officer', 'My father\'s got one. She\'s right about the coat and it\'s no use to anyone.']], no: [['Officer', 'Half the city wasn\'t in that yard.']] },
      { id: 'other', l: 'I saw him too. He went the other way.', skill: 'deceit', d: 5, fact: { saw: 'man' }, say: [['Elias', 'I saw him too. Taller. He went down towards the water, and he was running.']], ok: [['Officer', 'Towards the water. You, come with me. You two, stay here.']], no: [['Citizen', 'He\'s lying. There was nobody else.']] },
      { id: 'where', l: 'Where was I an hour ago? I told you.', skill: 'nerve', d: 3, if: { fact: 'hour' }, m: .1, say: [['Elias', 'Your colleague asked me where I was, and I told him. It hasn\'t changed.']], ok: [['Officer', 'So it says. All right. Thank you, sir, we\'ll take it from here.']], no: [['Officer', 'It says that. It says that very neatly.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'vouch', stage: 'witness', ask: [
      [['Citizen', 'I don\'t know this man. He\'s been on our stairs. Nobody knows him.'], ['Officer', 'Does anybody here know him?']] ],
    a: [
      { id: 'friend', l: 'She does. (Look at the woman by the door)', if: { sympathetic: 1 }, skill: 'charisma', d: 2, m: .1, say: [['Elias', 'She does.']], ok: [['Citizen', 'He\'s my cousin. He\'s staying with me. I told the caretaker.'], ['Officer', 'Then keep him off the stairs.']], no: [['Citizen', 'I\'ve never seen him before. I\'m sorry.']] },
      { id: 'agnes', l: 'Ask Agnes at the launderette.', if: { done: 's01' }, skill: 'charisma', d: 2, m: .1, say: [['Elias', 'Ask Agnes at the launderette. She\'s seventy-four, and she does your shirts.']], ok: [['Officer', 'Agnes. She does. All right, that\'s that.']], no: [['Officer', 'Agnes would say she knew the devil.']] },
      { id: 'hedda', l: 'I carry water up for Hedda, on the roof.', if: { done: 's18' }, skill: 'charisma', d: 2, m: .1, fact: { street: 'hedda' }, say: [['Elias', 'I carry water up for Hedda, on the top floor. The old lady with the tomatoes. Go up and ask. She\'ll make you wipe your feet.']], ok: [['Officer', 'Tomatoes. In February. On your way.']], no: [['Officer', 'She\'s eighty-one. She\'d say yes to the coal man.']] },
      { id: 'oskar', l: 'Oskar Vik. I sell buttons.', if: { done: 's17' }, skill: 'deceit', d: 2, m: .1, fact: { job: 'buttons' }, say: [['Elias', 'Oskar Vik. I sell buttons, on the market. You\'ve had me in three times already. My jaw still clicks.']], ok: [['Officer', 'Oh, for... It\'s him again. Let him go, it\'s the button man.']], no: [['Officer', 'Then you\'ll know the way to the car.']] },
      { id: 'new', l: 'I\'m new. I moved in when the last man was taken.', skill: 'nerve', d: 4, fact: { home: 'new' }, say: [['Elias', 'I\'m new. I got the room when the last man was taken out of it. Nobody talks to me, and I don\'t blame them.']], ok: [['Citizen', 'The attic. Yes. He did, he got the attic.'], ['Officer', 'So you do know him.']], no: [['Officer', 'That room was sealed. I sealed it.']] },
      { id: 'mean', l: 'She wants my room. That\'s all this is.', skill: 'deceit', d: 4, fact: { home: 'new' }, say: [['Elias', 'She wants my room for her son. That\'s all this is. Ask her how often she\'s written to you.']], ok: [['Officer', 'Eleven letters. Go back upstairs, madam.']], no: [['Citizen', 'My son is dead. He knows my son is dead.']] } ] },
];

// answers that fit almost anywhere, used when a thread has fewer than four that apply
export const COMMON = [
  { id: 'c_bribe', l: 'Offer him something for his trouble.', cost: 100, skill: 'charisma', d: 4, w: 1.5, not: 'witness', say: [['Elias', 'You\'ve been standing out here a long time. Buy yourself something warm.']], ok: [['Officer', 'I never saw you. Go round by the back.']], no: [['Officer', 'Is that what you think I cost?']] },
  { id: 'c_beg', l: 'I just want to go home.', skill: 'charisma', d: 5, say: [['Elias', 'I just want to go home. That\'s all. I want to sit down and take my boots off.']], ok: [['Officer', 'So do I. Go on.']], no: [['Officer', 'Then help me finish.']] },
  { id: 'c_run', l: '(Run)', end: 'run' },
];

// nothing said in time
export const SILENCE = [
  [['Officer', 'I asked you something.']],
  [['Officer', 'Cat got your tongue? Answer me.']],
  [['Officer', 'You\'re thinking about it. Why do you have to think about it?']],
];
// told two different stories
export const CONTRA = {
  hour: [['Officer', 'That isn\'t where you were when we asked you before.']],
  to: [['Officer', 'You were going somewhere else a minute ago.']],
  job: [['Officer', 'You had a different job last time. I\'ve got it written down.']],
  hands: [['Officer', 'It was something else that was wrong with your hands before.']],
  face: [['Officer', 'That\'s a new story about your face. I liked the old one better.']],
  burn: [['Officer', 'You told us something different about that smell.']],
  blood: [['Officer', 'It was someone else\'s blood last time.']],
  way: [['Officer', 'You came another way the first time you told it.']],
  street: [['Officer', 'You lived on another street an hour ago.']],
  home: [['Officer', 'That\'s not what you said about home.']],
  any: [['Officer', 'That isn\'t what you said before.']],
};
// how it ends
export const VERDICT = {
  pass: [ [['Officer', 'All right. On your way.']], [['Officer', 'Go home. Don\'t stand about.']], [['Officer', 'Fine. Next time, have it ready.']], [['Officer', 'Move along. And mind the ice.']] ],
  doubt: [ [['Officer', 'I don\'t like it. Stay where you are.']], [['Officer', 'We\'re not finished, you and I.']], [['Officer', 'Hm. No. One more thing.']] ],
  caught: [ [['Officer', 'That\'s enough. Turn round. Hands behind you.']], [['Officer', 'You\'re coming with us.']], [['Officer', 'No. No, I don\'t think so. Take him.']] ],
  run: [ [['Officer', 'Hey! Stop! Stop there!']], [['Officer', 'He\'s running! Stop him!']] ],
  attack: [ [['Officer', 'Get your hands off!']], [['Officer', 'What are you.']] ],
  comply: [ [['Elias', 'All right. I\'m taking them off.']], [['Elias', 'If you insist.']] ],
};

// ---------------- people in the street ----------------
// Openers by what they think (side) and where. Options: ask (rumour), way (where the patrols are), job, leave.
export const STREET = {
  greet: {
    neutral: [ [['Citizen', 'Yes? I\'m in a hurry.']], [['Citizen', 'If it\'s about the queue, I was here first.']], [['Citizen', 'Do I know you?']], [['Citizen', 'You\'ll have to speak up. My hat\'s on.']] ],
    sympathetic: [ [['Citizen', 'Don\'t stop walking. All right, stop, but look at the shop.']], [['Citizen', 'I know what you are. Not so close. ...What do you want?']], [['Citizen', 'Quickly. They watch that corner.']] ],
    loyal: [ [['Citizen', 'What do you want?']], [['Citizen', 'I don\'t talk to people in the street.']], [['Citizen', 'Have you got your card on you? You should have your card on you.']] ],
  },
  ask: { l: 'What have you heard?', skill: 'charisma', d: 3, say: [ [['Elias', 'What are people saying?']], [['Elias', 'You hear things. What have you heard?']] ] },
  way: { l: 'Where are the patrols?', say: [ [['Elias', 'Which way are they?']] ] },
  tip: { l: 'Give them something for the stove.', cost: 40, say: [ [['Elias', 'Here. For the stove. No, take it.']] ], ok: [ [['Citizen', 'Why would you do that? Nobody does that.']], [['Citizen', 'I\'ll light a candle for you. I haven\'t got a candle. I\'ll buy one.']] ] },
  leave: { l: 'Never mind.', say: [ [['Elias', 'Never mind. Keep warm.']] ] },
  no: [ [['Citizen', 'Nothing. I\'ve heard nothing, and I didn\'t say it.']], [['Citizen', 'Ask someone with less to lose.']], [['Citizen', 'Why do you want to know?']] ],
  loyalno: [ [['Citizen', 'I think you should ask that at the station. Shall I take you?']] ],
  // each one teaches something that can be used when he is stopped
  rumour: [
    { know: 'brandt', t: [['Citizen', 'My girl packs fish at the cannery. Sergeant Brandt signs the night sheet himself, every name, and spells them all wrong.']] },
    { know: 'stamp', t: [['Citizen', 'They\'ve cut a notch in the new stamp. The old cards are good until New Year, but half the patrols don\'t know it.']] },
    { know: 'tram', t: [['Citizen', 'Don\'t wait for the six. It\'s been in the depot since noon. Something on the line, they say. Something.']] },
    { know: 'form', t: [['Citizen', 'My husband\'s on solvents. They gave him a Form Twelve so he can keep his gloves on. The skin comes off like paper.']] },
    { know: 'halvors', t: [['Citizen', 'If you\'re stopped, hope it\'s Halvors. His boy\'s at School 14 with bad lungs. He looks at the ground a lot.']] },
    { know: 'shift', t: [['Citizen', 'The foundry changes over at two and at ten. That\'s when to walk, if you don\'t want to be the only one walking.']] },
    { know: 'strip', t: [['Citizen', 'They swabbed my sister, and it went green. She cleans at the baths. It was the bleach. Two days she sat there.']] },
    { know: 'quota', t: [['Citizen', 'They have to bring in three a day. By evening they\'ll take anybody. In the morning they\'re almost polite.']] },
  ],
  small: [ [['Citizen', 'They made my lodger put his hands on the stove. He screamed, so they let him go. They wrote down that he screamed.']], [['Citizen', 'My neighbour rang about a man with gloves on. It was her own doctor.']], [['Citizen', 'They took a lad out of the bread queue for sneezing into his sleeve.']], [['Citizen', 'J.A.Y. had my cousin last week, over a glove. And I thought, well, if it had been one. I did think that.']], [['Citizen', 'There was one two floors under us, all last winter. You could smell it on the stairs in the thaw. Like a battery.']], [['Citizen', 'We had one buried behind the allotments. Nineteen sixty-two. You can still see the shape of it from the train.']], [['Citizen', 'My sister washed a cup after one, and then she threw the cup away. I\'d have done the same. It was a nice cup.']], [['Citizen', 'You\'re the first person today who hasn\'t asked me for something.']], [['Citizen', 'More snow by Friday. That\'s all anyone says to me.']], [['Citizen', 'They\'ve closed the pharmacy. They closed it with the pharmacist in it.']], [['Citizen', 'You could rent the flat over mine. The door\'s still open.']], [['Citizen', 'Somebody\'s been scrubbing green off the wall by the gate. All night, they scrubbed.']] ],
  dir: {
    n: [['Citizen', 'North of here. Two of them, stamping their feet.']], s: [['Citizen', 'South. I walked past them. I held my breath, I don\'t know why.']],
    e: [['Citizen', 'East side. They\'ve got the lamp on.']], w: [['Citizen', 'West. By the corner, looking at shoes.']],
    close: [['Citizen', 'Close. Don\'t turn round.']], none: [['Citizen', 'None that I\'ve seen. That\'s worse, isn\'t it?']],
  },
};

// shown under the letterbox when something useful is learned
export const LEARNED = 'You can use that if you are stopped.';

// over a counter
export const COUNTER = {
  prompt: 'The shopkeeper waits.',
  buy: { l: 'Show me what you have.', say: [['Elias', 'What have you got today?']] },
  ask: { l: 'Ask how things are.' },
  leave: { l: 'Nothing today.', say: [['Elias', 'Nothing today. Thank you.']] },
};

// ---------------- people you know ----------------
// Each stands at a place at certain hours once `after` is done. `say` is read from the top: the first set whose conditions fit and that has not
// been heard yet is used, and `else` afterwards. Conditions: done, not (a mission not done yet), flag + is, end ('water' | 'thaw').
export const REGULARS = [
  { id: 'agnes', name: 'Agnes Moe', char: 'civ_f3', at: { poi: 'launderette', dx: 3, dz: 2 }, after: 's01', say: [
    { end: 'thaw', l: [['Agnes', 'I\'ve got forty sheets in there and no water I can use. I sit with them. I know that\'s silly.'], ['Elias', 'It isn\'t silly.']] },
    { end: 'water', l: [['Agnes', 'One of yours came in with his gloves off. Put his money on the counter. Ever so careful.'], ['Agnes', 'I took it with the tongs. Then I gave him his change with my hand. I don\'t know. I just did.']] },
    { done: 'm37', l: [['Agnes', 'The boy on the six. With the ears. He used to bring me his uniform on Sundays, because he said nobody looks at a man in his vest.'], ['Agnes', 'It\'s hanging up. I don\'t know who to give it to.'], ['Elias', 'Keep it.'], ['Agnes', 'Yes. I thought I would.']] },
    { done: 'm26', l: [['Agnes', 'You\'ve got a hole in your coat, there. Something\'s gone right through it.'], ['Elias', 'Almost.'], ['Agnes', 'Hang it there. Not there, there. I\'ll do it now. It\'s two crowns.']] },
    { done: 'm14', l: [['Agnes', 'They had me out in the snow at Northgate with my hands up, the whole staircase. Forty minutes. And I thought, I\'ve washed that lad\'s collar.'], ['Agnes', 'I told his mother about the collar. I didn\'t say it nicely.']] },
    { l: [['Agnes', 'You\'ve lost weight. Have you been eating off a fork? You people never think to buy a fork.']] } ],
    else: [['Agnes', 'Wednesday. Don\'t be early.']] },
  { id: 'gunnar', name: 'Gunnar', char: 'civ_m5', at: { poi: 'pier', dx: 2, dz: 3 }, after: 's03', say: [
    { end: 'thaw', l: [['Gunnar', 'There\'s nothing in the net now. Nothing. It comes up clean and it comes up light.']] },
    { end: 'water', l: [['Gunnar', 'Cod. Eleven of them. I stood and looked at them like an idiot.']] },
    { flag: 'double', is: 'boat', l: [['Gunnar', 'I took your twin over. He was sick the whole way. She sorted buttons.']] },
    { flag: 'holt', is: 'spared', l: [['Gunnar', 'A ship went by me in the fog, the night I fetched you. There was a colonel on the rail, in her slippers. She looked down at me. I lifted my cap.'], ['Gunnar', 'You could have, couldn\'t you? And you didn\'t. I thought about that, going home.']] },
    { l: [['Gunnar', 'Two since you were here. I did it the way you said. One of them I couldn\'t read the number, so I told him he could stand down anyway.'], ['Elias', 'That\'s right. That\'s how you do it.']] } ],
    else: [['Gunnar', 'Ice is thin by the ferry. Keep off it.']] },
  { id: 'johan', name: 'Johan', char: 'civ_m1', at: { poi: 'bakery', dx: 3, dz: 2 }, after: 's02', say: [
    { end: 'water', l: [['Johan', 'White loaves. Look. It\'s only flour, I know it\'s only flour.']] },
    { flag: 'bread', is: 'queue', l: [['Johan', 'The old boy with the hands comes at six now, before the queue. I hand it out by the back. We don\'t talk about it.'], ['Johan', 'He knitted me a scarf. With those hands. Look at it. It\'s the worst scarf in Europe.']] },
    { flag: 'bread', is: 'sold', l: [['Johan', 'You said you\'d stop the van. And you did stop it.'], ['Johan', 'My wife saw one of my loaves on the scrapyard market. Nine crowns. It had my mark on it.']] },
    { l: [['Johan', 'We\'re out. We\'re always out.']] } ],
    else: [['Johan', 'Tomorrow at six. Bring a bag.']] },
  { id: 'aune', name: 'Mrs. Aune', char: 'civ_f3', at: { poi: 'monument', dx: 2, dz: 3 }, after: 's21', say: [
    { flag: 'aune', is: 'truth', done: 'm41', l: [['Mrs. Aune', 'I heard the bridge came down again, and that somebody walked down to the piers first, to look.'], ['Mrs. Aune', 'Tell him I heard that.']] },
    { flag: 'aune', is: 'truth', l: [['Mrs. Aune', 'You asked him. About the singing.'], ['Elias', 'He says yes. Under the second span. He thought he\'d made it up.'], ['Mrs. Aune', 'He was always flat. Did he say if it was flat?']] },
    { flag: 'aune', is: 'leave', done: 'm41', l: [['Mrs. Aune', 'They read it out on the radio, who gave the order, and who did it. There were two of you, it said. One was on the other bank.'], ['Mrs. Aune', 'I gave you his revolver.'], ['Elias', 'Do you want it back?'], ['Mrs. Aune', '...No. I want you to have to carry it.']] },
    { l: [['Mrs. Aune', 'An E. Look. Somebody\'s made it an E. You can put your finger in it.']] } ],
    else: [['Mrs. Aune', 'Ten till one. That\'s when it\'s quiet.']] },
  { id: 'einar', name: 'Einar', char: 'civ_m5', at: { poi: 'park', dx: 4, dz: 4 }, after: 's08', say: [
    { end: 'water', l: [['Einar', 'They\'ve let me have a pup. She\'s useless. She sits down next to everybody.']] },
    { done: 'm39', l: [['Einar', 'That captain walks here now. In the mornings, early. We nod.'], ['Einar', 'He asked me what the lead was for. I said, same as yours.']] },
    { l: [['Einar', 'Heel. Roll it. ...There. I didn\'t hear you till you wanted me to.']] } ],
    else: [['Einar', 'Once round. Then I go in.']] },
  { id: 'hedda', name: 'Hedda', char: 'civ_f3', at: { poi: 'rooftop3', dx: 1, dz: 1 }, after: 's18', say: [
    { end: 'thaw', l: [['Hedda', 'I\'ve got snow in the bath. It\'s from January. When that\'s gone I shall let them go to seed.']] },
    { end: 'water', l: [['Hedda', 'A man came up and asked if he could do the chimney side. He kept his gloves on and stood well back from the beans. I gave him a trowel. I don\'t want it back.']] },
    { l: [['Hedda', 'Well, don\'t stand there. That row wants weeding. And take your gloves off, you can\'t weed in gloves.'], ['Elias', 'If I take them off you won\'t have a row.'], ['Hedda', '...Then hold the bucket.']] } ],
    else: [['Hedda', 'Shut the hatch. You\'re letting the warm out.']] },
  { id: 'kaja', name: 'Kaja', char: 'civ_f4', at: { poi: 'scrapyard', dx: 4, dz: 3 }, after: 's07', say: [
    { flag: 'kaja', is: 'gave', l: [['Kaja', 'He\'s out. He sang the whole way home. The WHOLE way. I nearly took him back.']] },
    { flag: 'kaja', is: 'kept', l: [['Kaja', 'They\'ve moved him. North, they said. The man in the permit office was very sorry.'], ['Kaja', 'It\'s fine. You won.']] } ],
    else: [['Kaja', 'Brake earlier. I\'m serious.']] },
  { id: 'rolf', name: 'Rolf Lie', char: 'civ_m4', at: { poi: 'bar', dx: 3, dz: 2 }, after: 's04', say: [
    { flag: 'rolf', is: 'stay', done: 'm37', l: [['Rolf', 'I\'ve got nine pages. Names and times. I keep it in the oven, my wife never uses the oven.'], ['Rolf', 'Dahl read it. He corrected my spelling, and then he went and stood in the yard for a bit.']] },
    { flag: 'rolf', is: 'home', done: 'm21', l: [['Rolf', 'They did come. I said I had a leak. They went up and looked.'], ['Rolf', 'There was a leak. That roofer was right. I\'ve been round to tell him.']] },
    { l: [['Rolf', 'I\'m on the light stuff. Don\'t look so surprised.']] } ],
    else: [['Rolf', 'I\'m off duty. I\'m quite good at it now.']] },
  { id: 'oskar', name: 'Oskar Vik', char: 'civ_m1', at: { poi: 'square', dx: 5, dz: 4 }, after: 's17', if: { flag: 'double', is: 'hire' }, say: [
    { done: 'm40', l: [['Oskar', 'Five hidings, all told. I kept a tally, for the invoice.'], ['Oskar', 'Then I heard that broadcast, the names of the towns. I\'ll not send the invoice.']] },
    { l: [['Oskar', 'I\'m being you till four. Then I\'ve got the dentist.']] } ],
    else: [['Oskar', 'Walk on. There can\'t be two of us.']] },
];
