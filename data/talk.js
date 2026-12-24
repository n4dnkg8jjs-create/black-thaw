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
  { id: 'from', stage: 'stop', ask: [[['Officer', 'Evening. Where are you coming from?']], [['Officer', 'Hold on a second. Where have you been?']], [['Officer', 'One moment, please. Where are you coming from?']]],
    a: [
      { id: 'work', l: 'From work.', skill: 'deceit', d: 4, fact: { hour: 'work' }, say: [['Elias', 'From work.']], ok: [['Officer', 'Long day. All right, get home safe.']], no: [['Officer', 'Where do you work, then?']] },
      { id: 'shop', l: 'From the shop.', skill: 'charisma', d: 4, fact: { hour: 'queue' }, say: [['Elias', 'From the shop. They were out of everything.']], ok: [['Officer', 'Yeah, same everywhere. Go on.']], no: [['Officer', 'You were at the shop, and you\'ve got no bags.']] },
      { id: 'home', l: 'From home. I needed some air.', skill: 'nerve', d: 4, fact: { hour: 'home' }, say: [['Elias', 'From home. I needed some air.']], ok: [['Officer', 'Don\'t stay out too long. It\'s cold.']], no: [['Officer', 'In this weather?']] },
      { id: 'shift', l: 'From the foundry. The two o\'clock shift.', skill: 'deceit', d: 2, if: { know: 'shift' }, m: .12, fact: { hour: 'work' }, say: [['Elias', 'The foundry. We change at two.']], ok: [['Officer', 'Right, I saw the others come out. Go on.']], no: [['Officer', 'The two o\'clock shift left an hour ago.']] } ] },
  { id: 'to', stage: 'stop', ask: [[['Officer', 'Where are you going?']], [['Officer', 'Hello. Where are you headed?']]],
    a: [
      { id: 'home', l: 'Home.', skill: 'deceit', d: 3, fact: { to: 'home' }, say: [['Elias', 'Home. It\'s two streets from here.']], ok: [['Officer', 'All right. Good night.']], no: [['Officer', 'Which street?']] },
      { id: 'friend', l: 'To see a friend.', skill: 'charisma', d: 4, fact: { to: 'friend' }, say: [['Elias', 'I\'m seeing a friend.']], ok: [['Officer', 'Okay. Remember the curfew.']], no: [['Officer', 'What\'s your friend\'s name?']] },
      { id: 'doctor', l: 'To the clinic.', skill: 'charisma', d: 4, fact: { to: 'clinic' }, say: [['Elias', 'The clinic. My stomach\'s been bad all week.']], ok: [['Officer', 'Go on, then. Hope it gets better.']], no: [['Officer', 'The clinic is the other way.']] },
      { id: 'why', l: 'Is something wrong?', skill: 'nerve', d: 5, say: [['Elias', 'Is something wrong?']], ok: [['Officer', 'No. Routine check. You can go.']], no: [['Officer', 'I asked you a question.']] } ] },
  { id: 'looking', stage: 'stop', ask: [[['Officer', 'Stop there, please. We\'re looking for somebody.'], ['Officer', 'You look a bit like him.']], [['Officer', 'Stay where you are. We had a call about a man in a coat like that.']]],
    a: [
      { id: 'lots', l: 'Everybody has a coat like this.', skill: 'nerve', d: 4, say: [['Elias', 'Everybody has a coat like this.']], ok: [['Officer', 'That\'s what I told them. Go on.']], no: [['Officer', 'Not everybody was seen there.']] },
      { id: 'who', l: 'I haven\'t seen anyone.', skill: 'deceit', d: 4, say: [['Elias', 'I haven\'t seen anyone. I just came round the corner.']], ok: [['Officer', 'If you do, call us.']], no: [['Officer', 'You just came round the corner. From where?']] },
      { id: 'saw', l: 'He ran the other way.', skill: 'deceit', d: 5, fact: { saw: 'man' }, say: [['Elias', 'Somebody ran past me. That way.']], ok: [['Officer', 'That way? Thanks. Come on, move!']], no: [['Officer', 'Nobody came past us.']] },
      { id: 'wait', l: 'Check me, if you want.', skill: 'nerve', d: 5, say: [['Elias', 'Check me if you want. I\'ve got time.']], ok: [['Officer', 'No, it\'s fine. Off you go.']], no: [['Officer', 'I think I will.']] } ] },
  { id: 'night', stage: 'stop', if: { night: 1 }, ask: [[['Officer', 'Bit late to be out, isn\'t it?']], [['Officer', 'It\'s after curfew. Why are you outside?']]],
    a: [
      { id: 'shift', l: 'I\'m on nights.', skill: 'deceit', d: 4, fact: { hour: 'work' }, say: [['Elias', 'I\'m on nights this week.']], ok: [['Officer', 'Okay. Watch the ice.']], no: [['Officer', 'Got anything that says so?']] },
      { id: 'sick', l: 'My neighbour is ill.', skill: 'charisma', d: 4, fact: { to: 'clinic' }, say: [['Elias', 'My neighbour is ill. I\'m getting her medicine.']], ok: [['Officer', 'Be quick, then. Go.']], no: [['Officer', 'The pharmacy closed hours ago.']] },
      { id: 'sorry', l: 'Sorry. I lost track of time.', skill: 'charisma', d: 5, say: [['Elias', 'Sorry. I lost track of time.']], ok: [['Officer', 'Straight home. Next time it\'s a fine.']], no: [['Officer', 'That\'s what everybody says.']] },
      { id: 'car', l: 'My car broke down.', skill: 'deceit', d: 4, fact: { way: 'walk' }, say: [['Elias', 'My car won\'t start. I\'m walking home.']], ok: [['Officer', 'Bad night for it. Go on.']], no: [['Officer', 'Where\'s the car?']] } ] },
  { id: 'burnt', stage: 'stop', if: { burnt: 1 }, ask: [[['Officer', 'What\'s that smell? Is that you?']], [['Officer', 'Something\'s burning. Is that your sleeve?']]],
    a: [
      { id: 'battery', l: 'Battery acid. I fix cars.', skill: 'deceit', d: 4, fact: { burn: 'cigarette', job: 'garage' }, say: [['Elias', 'Battery acid. I was fixing a car.']], ok: [['Officer', 'Wash that off before it eats your skin.']], no: [['Officer', 'Which garage?']] },
      { id: 'stove', l: 'I burned my sleeve on the stove.', skill: 'charisma', d: 4, fact: { burn: 'cigarette' }, say: [['Elias', 'I burned my sleeve on the stove. I know, it stinks.']], ok: [['Officer', 'It does. Go home and change.']], no: [['Officer', 'That doesn\'t smell like cloth.']] },
      { id: 'bleach', l: 'It\'s bleach. I\'m a cleaner.', skill: 'deceit', d: 5, fact: { burn: 'cigarette', job: 'cleaner' }, say: [['Elias', 'It\'s bleach. I clean offices.']], ok: [['Officer', 'My eyes are watering. Go on, go.']], no: [['Officer', 'Bleach doesn\'t smoke.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'blood', stage: 'stop', if: { blood: 1 }, ask: [[['Officer', 'Stop. Is that blood?']], [['Officer', 'Hey. You\'ve got blood on you. What happened?']]],
    a: [
      { id: 'nose', l: 'I slipped. My nose bled.', skill: 'charisma', d: 4, fact: { blood: 'mine' }, say: [['Elias', 'I slipped on the ice. My nose bled everywhere.']], ok: [['Officer', 'Ouch. Get it looked at. Go on.']], no: [['Officer', 'Your nose looks fine.']] },
      { id: 'help', l: 'I helped someone who was hurt.', skill: 'charisma', d: 4, fact: { blood: 'other' }, say: [['Elias', 'Somebody got hit by a car. I held his head until the ambulance came.']], ok: [['Officer', 'You did well. Go home and wash.']], no: [['Officer', 'We didn\'t hear about any accident.']] },
      { id: 'butcher', l: 'I work at the fish market.', skill: 'deceit', d: 4, fact: { blood: 'fish', job: 'dock' }, say: [['Elias', 'I work at the fish market. It\'s fish.']], ok: [['Officer', 'Yeah, I can smell it. Go.']], no: [['Officer', 'That\'s a lot of blood for a fish.']] },
      { id: 'hit', l: '(Hit him)', end: 'attack' } ] },
  { id: 'papers', stage: 'papers', ask: [[['Officer', 'Can I see your papers?']], [['Officer', 'Papers, please.']], [['Officer', 'Your card, please.']]],
    a: [
      { id: 'here', l: 'Here.', skill: 'nerve', d: 3, say: [['Elias', 'Here you go.']], ok: [['Officer', 'Thanks. That\'s all. Have a good evening.']], no: [['Officer', 'This photo is old. Is this you?']] },
      { id: 'cold', l: 'Sure. My hands are frozen, one second.', skill: 'charisma', d: 3, say: [['Elias', 'Sure. One second, my hands are frozen.']], ok: [['Officer', 'Take your time. Looks fine. Go on.']], no: [['Officer', 'Any time today.']] },
      { id: 'again', l: 'I showed them ten minutes ago.', skill: 'nerve', d: 5, say: [['Elias', 'Your colleague looked at them ten minutes ago.']], ok: [['Officer', 'All right, then. Go.']], no: [['Officer', 'And now I\'m looking at them.']] },
      { id: 'bribe', l: 'Maybe we can sort this out here.', skill: 'charisma', d: 3, cost: 120, w: 1.6, say: [['Elias', 'Maybe we can sort this out right here.']], ok: [['Officer', 'I never saw you. Go.']], no: [['Officer', 'Put that away. Now.']] } ] },
  { id: 'name', stage: 'papers', ask: [[['Officer', 'What\'s your name?']], [['Officer', 'Name and address, please.']]],
    a: [
      { id: 'calm', l: 'It\'s on the card. Vall.', skill: 'nerve', d: 4, say: [['Elias', 'Vall. Henrik Vall. It\'s on the card.']], ok: [['Officer', 'Henrik Vall. Okay. Thanks.']], no: [['Officer', 'I know what\'s on the card. I asked you.']] },
      { id: 'street', l: 'Vall. Tallow Street.', skill: 'deceit', d: 4, fact: { street: 'tallow' }, say: [['Elias', 'Vall. I live on Tallow Street.']], ok: [['Officer', 'Tallow Street. Fine. Go home.']], no: [['Officer', 'What number on Tallow Street?']] },
      { id: 'slow', l: 'You first.', skill: 'nerve', d: 7, w: 1.3, say: [['Elias', 'What\'s yours?']], ok: [['Officer', 'Funny. Go on, get out of here.']], no: [['Officer', 'You think this is a joke?']] },
      { id: 'trouble', l: 'Am I in trouble?', skill: 'charisma', d: 4, say: [['Elias', 'Vall. Am I in trouble?']], ok: [['Officer', 'No. Just checking. You can go.']], no: [['Officer', 'I don\'t know yet. Are you?']] } ] },
  { id: 'job', stage: 'papers', ask: [[['Officer', 'What do you do for work?']], [['Officer', 'It says clerk here. Clerk where?']]],
    a: [
      { id: 'port', l: 'I count crates at the port.', skill: 'deceit', d: 3, fact: { job: 'dock' }, say: [['Elias', 'At the port. I count crates.']], ok: [['Officer', 'Somebody has to. All right, thanks.']], no: [['Officer', 'Who\'s your boss there?']] },
      { id: 'office', l: 'Office work. It\'s boring.', skill: 'charisma', d: 4, fact: { job: 'clerk' }, say: [['Elias', 'Office work. Honestly, it\'s boring.']], ok: [['Officer', 'I believe you. Go on.']], no: [['Officer', 'Which office?']] },
      { id: 'none', l: 'Nothing right now.', skill: 'charisma', d: 4, fact: { job: 'none' }, say: [['Elias', 'Nothing right now. They let us go in autumn.']], ok: [['Officer', 'Sorry to hear that. Good luck.']], no: [['Officer', 'So what are you living on?']] },
      { id: 'brandt', l: 'The cannery. Ask Brandt.', skill: 'deceit', d: 2, if: { know: 'brandt' }, m: .12, fact: { job: 'cannery' }, say: [['Elias', 'The cannery. Ask Brandt, he signs the sheets.']], ok: [['Officer', 'I know Brandt. That\'s fine. Go on.']], no: [['Officer', 'I\'ll do that. Wait here.']] } ] },
  { id: 'far', stage: 'papers', ask: [[['Officer', 'You live on the other side of the river. What are you doing here?']]],
    a: [
      { id: 'walk', l: 'I walked. The tram isn\'t running.', skill: 'deceit', d: 1, if: { know: 'tram' }, m: .12, fact: { way: 'walk' }, say: [['Elias', 'I was at work and the number six isn\'t running. I\'m walking home.']], ok: [['Officer', 'Right, it broke down at noon. Long walk. Go on.']], no: [['Officer', 'You could have taken the bus.']] },
      { id: 'sister', l: 'Visiting my sister.', skill: 'charisma', d: 4, fact: { to: 'friend' }, say: [['Elias', 'I was visiting my sister.']], ok: [['Officer', 'Okay. Check the time, the bridge closes.']], no: [['Officer', 'Where does she live?']] },
      { id: 'work', l: 'I work over here.', skill: 'deceit', d: 4, fact: { hour: 'work' }, say: [['Elias', 'I work over here.']], ok: [['Officer', 'Then you know the way home. Go on.']], no: [['Officer', 'It doesn\'t say that on your card.']] },
      { id: 'shop', l: 'Shopping. It\'s cheaper here.', skill: 'charisma', d: 4, fact: { hour: 'queue' }, say: [['Elias', 'Shopping. It\'s cheaper on this side.']], ok: [['Officer', 'True. All right, go.']], no: [['Officer', 'So where\'s your shopping?']] } ] },
  { id: 'face', stage: 'face', ask: [[['Officer', 'Look at me, please.'], ['Officer', 'What happened to your face?']]],
    a: [
      { id: 'burn', l: 'I was in a fire.', skill: 'nerve', d: 4, fact: { face: 'scar' }, say: [['Elias', 'I was in a fire.']], ok: [['Officer', 'I\'m sorry. That\'s all, you can go.']], no: [['Officer', 'When was that?']] },
      { id: 'skin', l: 'It\'s a skin condition.', skill: 'charisma', d: 4, fact: { face: 'cream' }, say: [['Elias', 'It\'s a skin condition. It gets worse in the cold.']], ok: [['Officer', 'Okay. Sorry I asked. Go on.']], no: [['Officer', 'What\'s it called?']] },
      { id: 'cold', l: 'It\'s the cold.', skill: 'deceit', d: 5, fact: { face: 'cold' }, say: [['Elias', 'It\'s minus fourteen. I can\'t feel my face.']], ok: [['Officer', 'Me neither. Go inside somewhere.']], no: [['Officer', 'I\'m cold too. I don\'t look like that.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'sweat', stage: 'face', ask: [[['Officer', 'Are you all right? You\'re sweating.']], [['Officer', 'You look nervous. Why are you nervous?']]],
    a: [
      { id: 'fever', l: 'I have a fever.', skill: 'charisma', d: 4, fact: { face: 'fever' }, say: [['Elias', 'I have a fever. I should be in bed.']], ok: [['Officer', 'Then go to bed. Don\'t come any closer.']], no: [['Officer', 'Let me see your forehead.']] },
      { id: 'gun', l: 'You have a rifle.', skill: 'nerve', d: 4, say: [['Elias', 'You have a rifle.']], ok: [['Officer', 'Fair enough. Go on.']], no: [['Officer', 'And that worries you?']] },
      { id: 'ran', l: 'I ran for the tram.', skill: 'deceit', d: 4, fact: { way: 'tram' }, say: [['Elias', 'I ran for the tram. I missed it.']], ok: [['Officer', 'Bad luck. Next one\'s in ten minutes.']], no: [['Officer', 'There hasn\'t been a tram.']] },
      { id: 'hit', l: '(Hit him)', end: 'attack' } ] },
  { id: 'mouth', stage: 'face', ask: [[['Officer', 'Can you say that again?'], ['Officer', 'Your mouth moves strangely.']]],
    a: [
      { id: 'tooth', l: 'I was at the dentist. It\'s numb.', skill: 'deceit', d: 4, fact: { face: 'tooth' }, say: [['Elias', 'I was at the dentist. This side is numb.']], ok: [['Officer', 'Ah. Hate that. Go on.']], no: [['Officer', 'Which dentist?']] },
      { id: 'stroke', l: 'I had a stroke last year.', skill: 'charisma', d: 4, fact: { face: 'scar' }, say: [['Elias', 'I had a stroke last year.']], ok: [['Officer', 'I\'m sorry. Take care of yourself. You can go.']], no: [['Officer', 'You\'re young for that.']] },
      { id: 'cold', l: 'I can\'t feel my lips.', skill: 'nerve', d: 5, fact: { face: 'cold' }, say: [['Elias', 'I can\'t feel my lips. Can I go in somewhere?']], ok: [['Officer', 'Yes. Go and warm up.']], no: [['Officer', 'In a minute. Say it again.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'wound', stage: 'face', if: { torn: 1 }, ask: [[['Officer', 'Your face is torn. There, by the ear.'], ['Officer', 'Why isn\'t it bleeding?']]],
    a: [
      { id: 'bandage', l: 'That\'s a dressing. It came loose.', skill: 'deceit', d: 5, fact: { face: 'scar' }, say: [['Elias', 'That\'s a dressing. It came loose.']], ok: [['Officer', 'Get it changed. It looks bad. Go.']], no: [['Officer', 'Take it off, then.']] },
      { id: 'frozen', l: 'It froze.', skill: 'nerve', d: 5, say: [['Elias', 'It bled. It\'s frozen now.']], ok: [['Officer', 'God. Go to the clinic. Now.']], no: [['Officer', 'Come over to the light.']] },
      { id: 'pay', l: 'I\'ll pay you to forget it.', skill: 'charisma', d: 4, cost: 200, w: 1.5, say: [['Elias', 'Two hundred, and you didn\'t see it.']], ok: [['Officer', 'See what?']], no: [['Officer', 'What are you hiding?']] },
      { id: 'hit', l: '(Hit him)', end: 'attack' } ] },
  { id: 'gloves', stage: 'gloves', ask: [[['Officer', 'Take your gloves off, please.']], [['Officer', 'Gloves off. I need to see your hands.']]],
    a: [
      { id: 'form', l: 'I have a Form Twelve.', skill: 'nerve', d: 2, if: { know: 'form' }, m: .12, fact: { hands: 'solvent' }, say: [['Elias', 'I have a Form Twelve. Solvent burns. I have to keep them on.']], ok: [['Officer', 'Form Twelve. Okay, keep them on. You can go.']], no: [['Officer', 'Where\'s the form?']] },
      { id: 'frost', l: 'I have frostbite.', skill: 'deceit', d: 5, fact: { hands: 'frost' }, say: [['Elias', 'I have frostbite. The skin comes off with them.']], ok: [['Officer', 'All right, all right. Leave them on. Go.']], no: [['Officer', 'Let me see it anyway.']] },
      { id: 'rash', l: 'I have a rash. It\'s contagious.', skill: 'charisma', d: 5, fact: { hands: 'rash' }, say: [['Elias', 'I have a rash. It\'s contagious.']], ok: [['Officer', 'Then don\'t touch anything. Go.']], no: [['Officer', 'I\'ve got gloves too. Off.']] },
      { id: 'show', l: '(Take the gloves off)', end: 'show' } ] },
  { id: 'gloves2', stage: 'gloves', ask: [[['Officer', 'Why don\'t you want to take them off?']], [['Officer', 'Is there a problem with your hands?']]],
    a: [
      { id: 'burn', l: 'They\'re burned. It isn\'t nice to look at.', skill: 'charisma', d: 4, fact: { hands: 'burn' }, say: [['Elias', 'They\'re burned. It isn\'t nice to look at.']], ok: [['Officer', 'Okay. You don\'t have to. Go on.']], no: [['Officer', 'I\'ve seen burns before.']] },
      { id: 'cold', l: 'It\'s fourteen below.', skill: 'nerve', d: 6, say: [['Elias', 'It\'s fourteen below.']], ok: [['Officer', 'Yeah. Never mind. Go on.']], no: [['Officer', 'It\'ll take five seconds.']] },
      { id: 'pay', l: 'Can I pay a fine instead?', skill: 'charisma', d: 4, cost: 150, w: 1.5, say: [['Elias', 'Can\'t I just pay a fine?']], ok: [['Officer', 'A hundred and fifty. Go.']], no: [['Officer', 'You want to pay to keep your gloves on?']] },
      { id: 'show', l: '(Take the gloves off)', end: 'show' } ] },
  { id: 'strip', stage: 'swab', ask: [[['Officer', 'Hold out your hand. This is a test strip.'], ['Officer', 'If it turns green, you stay here.']]],
    a: [
      { id: 'bleach', l: 'It\'ll turn. I work with bleach.', skill: 'nerve', d: 3, if: { know: 'strip' }, m: .1, fact: { hands: 'bleach', job: 'cleaner' }, say: [['Elias', 'It\'ll turn. I work with bleach all day.']], ok: [['Officer', 'They warned us about that. Forget it. Go.']], no: [['Officer', 'Then we\'ll wash your hand first.']] },
      { id: 'wrist', l: 'Use the wrist. My palm is burned.', skill: 'deceit', d: 5, fact: { hands: 'burn' }, say: [['Elias', 'Use the wrist, please. My palm is burned.']], ok: [['Officer', 'Fine. Nothing. You can go.']], no: [['Officer', 'It has to be the palm.']] },
      { id: 'used', l: 'You used that one already.', skill: 'charisma', d: 6, say: [['Elias', 'You used that one on the last man.']], ok: [['Officer', 'Did I? That was my last one. Go on.']], no: [['Officer', 'It\'s new. Hand, please.']] },
      { id: 'hit', l: '(Hit him)', end: 'attack' } ] },
  { id: 'arm', stage: 'swab', ask: [[['Officer', 'Give me your hand, or my colleague holds your arm.']]],
    a: [
      { id: 'calm', l: 'No need. Here.', skill: 'nerve', d: 6, w: 1.3, say: [['Elias', 'No need for that. Here.']], ok: [['Officer', 'It\'s fine. You\'re not him. Go.']], no: [['Officer', 'Palm up.']] },
      { id: 'lawyer', l: 'I want your name first.', skill: 'charisma', d: 6, w: 1.3, say: [['Elias', 'I want your name and number first.']], ok: [['Officer', 'You know what, forget it. Go home.']], no: [['Officer', 'Hold his arm.']] },
      { id: 'reyes', l: 'Call Captain Reyes.', skill: 'deceit', d: 4, if: { done: 'm15' }, m: .05, say: [['Elias', 'Call Captain Reyes. He knows who I am.']], ok: [['Officer', 'Reyes? You could have said so. Go.']], no: [['Officer', 'I\'ve never heard him mention you.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'pointed', stage: 'witness', ask: [[['Citizen', 'That\'s him. I\'m sure that\'s him.'], ['Officer', 'Is that right? Was that you?']]],
    a: [
      { id: 'no', l: 'No. I just got here.', skill: 'nerve', d: 4, say: [['Elias', 'No. I just got here.']], ok: [['Officer', 'All right. Sorry about that. Go on.']], no: [['Officer', 'She seems pretty sure.']] },
      { id: 'mistake', l: 'You\'ve got the wrong person.', skill: 'charisma', d: 4, say: [['Elias', 'I think you\'ve got the wrong person.']], ok: [['Citizen', 'Maybe. It was dark. I don\'t know.'], ['Officer', 'Okay. You can go.']], no: [['Citizen', 'No. It was him.']] },
      { id: 'other', l: 'He ran that way.', skill: 'deceit', d: 5, fact: { saw: 'man' }, say: [['Elias', 'The man you want ran that way.']], ok: [['Officer', 'That way? You two, come with me. Go!']], no: [['Citizen', 'He\'s lying. Nobody else was there.']] },
      { id: 'run', l: '(Run)', end: 'run' } ] },
  { id: 'coat', stage: 'witness', ask: [[['Citizen', 'It was that coat. I remember the coat.'], ['Officer', 'You heard that. What do you say?']]],
    a: [
      { id: 'common', l: 'Half the city has this coat.', skill: 'nerve', d: 4, say: [['Elias', 'Half the city has this coat.']], ok: [['Officer', 'She\'s seen three of them today. Go on.']], no: [['Officer', 'Half the city wasn\'t there.']] },
      { id: 'told', l: 'I already told your colleague where I was.', skill: 'nerve', d: 3, if: { fact: 'hour' }, m: .1, say: [['Elias', 'I already told your colleague where I was.']], ok: [['Officer', 'So you did. All right, you can go.']], no: [['Officer', 'Tell me again.']] },
      { id: 'bought', l: 'I bought it this week.', skill: 'deceit', d: 5, say: [['Elias', 'I bought it this week. Secondhand.']], ok: [['Officer', 'Okay. Then it isn\'t you. Go on.']], no: [['Officer', 'Where?']] },
      { id: 'run', l: '(Run)', end: 'run' } ] }
];

// answers that fit almost anywhere, used when a thread has fewer than four that apply
export const COMMON = [
  { id: 'c_bribe', l: 'Offer him something for his trouble.', cost: 100, skill: 'charisma', d: 4, w: 1.5, not: 'witness', say: [['Elias', 'Here. Buy yourself something warm.']], ok: [['Officer', 'All right. Go on.']], no: [['Officer', 'Are you trying to bribe me?']] },
  { id: 'c_beg', l: 'I just want to go home.', skill: 'charisma', d: 5, say: [['Elias', 'I just want to go home.']], ok: [['Officer', 'So do I. Go on.']], no: [['Officer', 'Then answer the question.']] },
  { id: 'c_run', l: '(Run)', end: 'run' },
];

// nothing said in time
export const SILENCE = [
  [['Officer', 'Hello? I asked you something.']],
  [['Officer', 'Did you hear me?']],
  [['Officer', 'Why aren\'t you answering?']],
];
// told two different stories
export const CONTRA = {
  hour: [['Officer', 'That\'s not what you said before.']],
  to: [['Officer', 'You said you were going somewhere else.']],
  job: [['Officer', 'You told us you had a different job.']],
  hands: [['Officer', 'Before, it was something else with your hands.']],
  face: [['Officer', 'That\'s not what you said about your face.']],
  burn: [['Officer', 'You gave us another reason for that smell.']],
  blood: [['Officer', 'Before, you said it was someone else\'s blood.']],
  way: [['Officer', 'You said you came another way.']],
  street: [['Officer', 'You said you lived somewhere else.']],
  home: [['Officer', 'That\'s not what you said about home.']],
  any: [['Officer', 'That\'s not what you said before.']],
};
// how it ends
export const VERDICT = {
  pass: [ [['Officer', 'All right. You can go.']], [['Officer', 'Okay, thank you. Go home.']], [['Officer', 'That\'s all. Watch the ice.']], [['Officer', 'Fine. Off you go.']] ],
  doubt: [ [['Officer', 'Hm. Wait a moment.']], [['Officer', 'I\'m not sure about you. Stay there.']], [['Officer', 'One more thing.']] ],
  caught: [ [['Officer', 'Okay, that\'s enough. Turn around. Hands behind your back.']], [['Officer', 'You\'re coming with us.']], [['Officer', 'Hands where I can see them. Now.']] ],
  run: [ [['Officer', 'Hey! Stop! Stop there!']], [['Officer', 'He\'s running! Stop him!']] ],
  attack: [ [['Officer', 'Get your hands off!']], [['Officer', 'What are you.']] ],
  comply: [ [['Elias', 'All right. I\'m taking them off.']], [['Elias', 'If you insist.']] ],
};

// ---------------- people in the street ----------------
// Openers by what they think (side) and where. Options: ask (rumour), way (where the patrols are), job, leave.
export const STREET = {
  greet: {
    neutral: [ [['Citizen', "Yes?"]], [['Citizen', "Hi. Can I help you?"]], [['Citizen', "Sorry, do I know you?"]], [['Citizen', "I'm in a bit of a hurry. What is it?"]] ],
    sympathetic: [ [['Citizen', "Hey. Not so loud. What do you need?"]], [['Citizen', "Oh, it's you. Quick, before somebody sees us."]], [['Citizen', "Hi. Keep walking with me. What is it?"]] ],
    loyal: [ [['Citizen', "What do you want?"]], [['Citizen', "I don't talk to strangers."]], [['Citizen', "Shouldn't you be at work?"]] ],
  },
  ask: { l: 'What have you heard?', skill: 'charisma', d: 3, say: [ [['Elias', "Have you heard anything?"]], [['Elias', "What's going on around here?"]] ] },
  way: { l: 'Where are the patrols?', say: [ [['Elias', "Have you seen any patrols?"]] ] },
  tip: { l: 'Give them some money.', cost: 40, say: [ [['Elias', "Here. Take it."]] ], ok: [ [['Citizen', "Really? Thank you."]], [['Citizen', "Are you sure? Thanks. That helps a lot."]] ] },
  leave: { l: 'Never mind.', say: [ [['Elias', "Never mind. Take care."]] ] },
  no: [ [['Citizen', "No. Nothing."]], [['Citizen', "I don't know anything. Sorry."]], [['Citizen', "Why are you asking me?"]] ],
  loyalno: [ [['Citizen', "Why do you want to know that? Maybe I should call someone."]] ],
  // each one teaches something that can be used when he is stopped
  rumour: [
    { know: 'brandt', t: [['Citizen', "Sergeant Brandt signs everybody in at the cannery. The police never check his people."]] },
    { know: 'stamp', t: [['Citizen', "There's a new stamp on the papers. The old ones are still good until New Year."]] },
    { know: 'tram', t: [['Citizen', "The number six isn't running. It broke down at noon."]] },
    { know: 'form', t: [['Citizen', "My husband works with solvents. He got a Form Twelve, so he can keep his gloves on."]] },
    { know: 'halvors', t: [['Citizen', "If they stop you, hope it's Halvors. His son is ill. He doesn't make trouble for people."]] },
    { know: 'shift', t: [['Citizen', "The foundry changes shift at two and at ten. The streets are full then. Nobody gets checked."]] },
    { know: 'strip', t: [['Citizen', "They tested my sister and it went green. It was only bleach. She's a cleaner."]] },
    { know: 'quota', t: [['Citizen', "They have to bring in three people a day. Stay away from them in the evening."]] },
  ],
  small: [ [['Citizen', "They searched our building last night. All of it."]], [['Citizen', "They found a Bheem two streets from here. The whole cellar has to be cleaned."]], [['Citizen', "My neighbour reported her own doctor because he wore gloves."]], [['Citizen', "Did you see the queue at the bakery? It goes round the corner."]], [['Citizen', "They closed our well again. The water tastes of metal."]], [['Citizen', "I heard shooting by the harbour last night. Did you hear it?"]], [['Citizen', "My brother lost his job at the port. They only take people with new papers now."]], [['Citizen', "It's supposed to get even colder this weekend."]], [['Citizen', "I don't like J.A.Y. But I don't want one of those things living upstairs either."]], [['Citizen', "The power was out all morning. Nobody tells you anything."]] ],
  dir: {
    n: [['Citizen', "Yes, two of them, north of here."]], s: [['Citizen', "Yes. South. I just walked past them."]],
    e: [['Citizen', "There's a patrol on the east side."]], w: [['Citizen', "West. They're standing on the corner."]],
    close: [['Citizen', "Right behind you. Don't turn around."]], none: [['Citizen', "No, I haven't seen any."]],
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
