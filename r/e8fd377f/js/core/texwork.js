// Background worker of texgpu.js.
import {job} from './texpack.js';
onmessage=async e=>{const id=e.data.id;try{const L=await job(e.data);postMessage({id,L},L.map(l=>l.data.buffer))}catch(x){postMessage({id,err:String(x&&x.message||x)})}};
postMessage({up:1});
