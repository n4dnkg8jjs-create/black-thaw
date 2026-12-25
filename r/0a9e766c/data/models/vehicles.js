// VEHICLES lane. The light files (wheels, hinges, seats, middle and far meshes: about 90 KB each) come before the menu,
// the near models (about 400 KB each) in the background afterwards; a car seen before its near model is here is drawn with the middle one.
const ids=['mycar','sedan','sedan2','suv','van','pickup','truck','bus','patrol','taxi','estate','luxury','post','ambulance','prison','garbage','gritter','tow','motorbike','scooter','bicycle','forklift','apc','tank','boat','motorboat','fisher','tug','coast','ferry','freighter','workboat','trawler','coaster','barge','skiff','covered','cabinboat','yacht','heli'];
export default {now:[],later:[],files:[...ids.map(i=>`veh_${i}_lod`),'veh_mycar','veh_sedan','veh_patrol'],filesLater:ids.map(i=>'veh_'+i)};
