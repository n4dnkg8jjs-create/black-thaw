// PEOPLE lane: character files loaded before the menu (files) and in the background afterwards (filesLater). Every person has a near file and a far one.
// Conversation heads (head_hi_<id>), worn faces (mask_<id>) and armour (arm_set) load by themselves the first time they are needed.
const pair=l=>l.flatMap(i=>[i+'_lod',i]); // near file and far file (_lod); without the far one a person is drawn in full at any distance
export default {now:[],later:[],files:pair(['char_player','char_police','char_trooper','char_civ_m1','char_civ_m2','char_civ_m3','char_civ_m4','char_civ_f1','char_civ_f2','char_civ_f3','char_civ_f4','char_worker']),
filesLater:pair(['char_officer','char_suit_m','char_suit_f','char_civ_m5','char_bheem_m','char_heavy'])};
