// Who plays whom in the films. A person without a body of his own is played by the nearest one we have.
import {A} from '../../core/assets.js';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import * as LD from '../../core/assets.js';
export const CAST={elias:['player'],misha:['misha'],anton:['anton'],valery:['valery'],josef:['worker'],matvei:['matvei'],tomas:['tomas'],jonas:['jonas'],sergei:['sergei'],andrei:['suit_m'],reyes:['reyes'],novak:['novak'],ruth:['civ_f2'],hanna:['hanna'],ekman:['marsh'],marsh:['marsh'],
  gunnar:['worker'],herder:['herder'],clerk:['bheem_m'],dahl:['suit_m'],survivor:['bheem_m'],officer:['officer'],police:['police'],trooper:['trooper'],agnes:['agnes']};
export const idOf=who=>{for(const id of CAST[who]||[who])if(A.models['char_'+id])return id;return CAST[who]?.at(-1)||who};
