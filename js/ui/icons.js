// The interface's own pictograms. One grid (24), one line (1.8), butt ends and square turns, like the cut-out signs on the quay.
// 's' entries are stroked, 'f' entries are filled shapes; both take the colour of the text around them.
const I={
 // places
 job:{f:'M12 2.2 21.8 12 12 21.8 2.2 12Z',k:'M12 7v6M12 15.4v1.8'},
 side:{s:'M12 3 21 12 12 21 3 12ZM12 9v6M9 12h6'},
 safe:{s:'M3.5 11 12 4l8.5 7M5.5 10v10h13V10M10 20v-6h4v6'},
 home:{s:'M3.5 11 12 4l8.5 7M5.5 10v10h13V10M9 15h6M12 12v6'},
 gun:{s:'M3 8h17v4h-7l-1 3H9.5L8 20H4.5L6 12H3ZM16 8V6'},
 heal:{s:'M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6Z'},
 wash:{s:'M5 3.5h14v17H5ZM5 8h14M7.5 5.8h3M12 10.5a3.7 3.7 0 1 0 .01 0M9 14.7c2-1.2 4 1.2 6 0'},
 food:{s:'M4 11c-1-4 3-6 8-6s9 2 8 6l-1.5 1v7h-13v-7ZM9 9v3M13 9v3'},
 rumour:{s:'M5 6h10v13H5ZM15 9h4v6h-4M8 10v5M12 10v5M5 6c0-3 10-3 10 0'},
 bet:{s:'M4 4h16v16H4ZM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',d:1},
 faces:{s:'M5 4c4.5-1.5 9.5-1.5 14 0v7c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10ZM8 10.5h3M13 10.5h3M9.5 16c1.5.8 3.5.8 5 0'},
 sight:{s:'M12 3v3M9.5 6h5l1 4h-7ZM7 10h10v10H7ZM4 20h16M12 20v-5'},
 jay:{s:'M12 2.8 20 6v6c0 4.5-3.5 7.5-8 9.3C7.5 19.5 4 16.5 4 12V6ZM8 8h8M12 8v7c0 2-3 2-3.5.5'},
 door:{s:'M6 3h12v18H6ZM3 21h18M14.5 12v1.5'},
 roof:{s:'M3 20V9h11v11M14 13h7v7M6 9V5M6 5h3M2 20h20'},
 metro:{s:'M4 19V6h16v13M4 6l4 13M20 6l-4 13M12 6v13'},
 way:{s:'M12 21.5C8 16.5 5.5 13 5.5 9.5a6.5 6.5 0 0 1 13 0c0 3.5-2.5 7-6.5 12ZM12 7.5a2 2 0 1 0 .01 0'},
 tram:{s:'M6 6h12v11H6ZM6 11h12M9 21l1.5-4M15 21l-1.5-4M12 6V3M8.5 3h7'},
 // the law
 eye:{s:'M2 12c5-7.5 15-7.5 20 0-5 7.5-15 7.5-20 0ZM12 8.8a3.2 3.2 0 1 0 .01 0'},
 phone:{s:'M7 3h10v18H7ZM10 5.5h4M11 18h2'},
 van:{s:'M2 7h12v10H2ZM14 10h4.5L22 13.5V17h-8M6 17v2M18 17v2M8 7V4.5h3V7'},
 look:{s:'M10 4a6 6 0 1 0 .01 0M14.5 14.5 21 21'},
 halt:{s:'M6.5 13V7M9.5 11.5V4.5M12.5 11.5V3.5M15.5 12V5.5M6.5 13c0 5 2 7.5 5.5 7.5 4 0 5-2.5 7-8l-3.5 2.5'},
 aim:{s:'M12 5a7 7 0 1 0 .01 0M12 2v6M12 16v6M2 12h6M16 12h6'},
 ear:{s:'M7 10a5 5 0 0 1 10 0c0 4-4 4.5-4 8a2.7 2.7 0 0 1-5 1.5M9.8 10a2.2 2.2 0 0 1 4.4 0c0 1.5-1.5 2-1.8 3.2'},
 // the body
 heart:{s:'M12 20.5C6 16 3 12.5 3 9c0-4.5 6-6.5 9-2 3-4.5 9-2.5 9 2 0 3.5-3 7-9 11.5Z'},
 boot:{s:'M8 3h7v9l6 4v4H4v-5l4-3ZM8 7h4M4 17h17'},
 lung:{s:'M12 3v8M12 11 8.5 14M12 11l3.5 3M8.5 7C5.5 8 3.5 13 3.5 19c2 1.5 5 1 5.5-1l.5-7M15.5 7c3 1 5 6 5 12-2 1.5-5 1-5.5-1l-.5-7'},
 cold:{s:'M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5'},
 glove:{s:'M7 21v-6l-3-4 1.8-1.5L8 12V5h2.3v5V3.5h2.4V10 4h2.3v6.5V6h2.2v8L16 21ZM7 18h9.5'},
 hand:{f:'M7.6 21v-5.5L3.4 11 5 9.2 7.6 11.6V5.2h2V10h.8V3.2h2.2V10h.8V4h2.1v6.8h.8V6.3h2.1V14L18 21Z'},
 shoe:{s:'M3 8c1 1.5 4 1.5 5 0l5 5c2 1.5 8 1 8 4v2H3ZM3 16h18M10 10.5l-1.5 1.5M12 12.5 10.5 14'},
 foot:{f:'M8.5 9.5C5.5 10 5 14 6.5 16.5c1 1.8.500 5 3.5 5 2.8 0 2.8-3 2.8-5 0-2.6 1.5-7.5-4.3-7ZM7 7.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM10.7 7.2a1.35 1.35 0 1 0 0-2.7 1.35 1.35 0 0 0 0 2.7ZM13.5 8.3a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4ZM15.5 10.3a1.05 1.05 0 1 0 0-2.1 1.05 1.05 0 0 0 0 2.1Z'},
 kick:{s:'M4 4l5 4 1 6 7 2M9 8l5-3 3 2M17 16l4-2M18 18.5l3 .5M3 21h9'},
 stomp:{s:'M9 3v8l-2 3h10l-3-3M4 18h2M18 18h2M12 17v4M7.5 20l1.5-1.5M16.5 20 15 18.5'},
 trail:{s:'M7 21c0-2 2-2 2-4s-3-2-3-4 3-2 3-4M15 18c0-2 2-2 2-4s-3-2-3-4 3-2 3-4'},
 face:{s:'M6 9c0-8 12-8 12 0 0 6-3 11-6 12-3-1-6-6-6-12ZM9 10.5h1.5M13.5 10.5H15M10 16h4'},
 coat:{s:'M9 3 4 6 3 14h3v7h12v-7h3l-1-8-5-3-3 3.5ZM12 6.5V21M6 14V9M18 14V9'},
 blood:{s:'M12 3c4 5.5 6 8.5 6 11.5a6 6 0 0 1-12 0C6 11.5 8 8.5 12 3Z'},
 drop:{f:'M12 2.5c4.5 6 6.7 9 6.7 12.2a6.7 6.7 0 0 1-13.4 0C5.3 11.5 7.5 8.5 12 2.5Z'},
 clean:{s:'M14 3 9.5 13M6 12l8 3.5L12 21H4ZM8 17v4M17 15v4M15 17h4'},
 // skills
 charisma:{s:'M4 4h16v11h-8l-5 5v-5H4ZM8 9.5h8'},
 deceit:{s:'M5 4c4.5-1.5 9.5-1.5 14 0v7c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10ZM12 3v18M7.5 10h2.5M14 8.5l3 3M17 8.5l-3 3'},
 nerve:{s:'M2 12h5l2-6 4 12 2.5-6H22'},
 strength:{s:'M5 11V8h3V6h3v1h3v1h3.5v7L15 18v3H8v-4l-3-3ZM8 8v4M11 7v5M14 8v4'},
 // paper
 clock:{s:'M12 3a9 9 0 1 0 .01 0M12 7v5.5l4 2'},
 lock:{s:'M5 11h14v10H5ZM8 11V7a4 4 0 0 1 8 0v4M12 15v2.5'},
 key:{s:'M8 8a4 4 0 1 0 .01 0M11 14l9-9M17 8l2.5 2.5M14.5 10.5 16.5 12.5'},
 note:{s:'M5 3h10l4 4v14H5ZM15 3v4h4M8 11h8M8 14.5h8M8 18h5'},
 news:{s:'M3 5h15v15H5a2 2 0 0 1-2-2ZM18 9h3v9a2 2 0 0 1-3 2M6 8.5h9M6 12h4v4H6ZM12.5 12H15M12.5 16H15'},
 radio:{s:'M4 9h16v11H4ZM7 9l9-6M15.5 12.5a2.2 2.2 0 1 0 .01 0M7 13h4M7 16.5h4'},
 cash:{s:'M3 6h18v12H3ZM12 9a3 3 0 1 0 .01 0M6 9v0M18 15v0M3 10c2 0 3-2 3-4M21 14c-2 0-3 2-3 4'},
 wheel:{s:'M12 3a9 9 0 1 0 .01 0M12 9.5a2.5 2.5 0 1 0 .01 0M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2'},
 car:{s:'M3 13l2.5-6h13L21 13v5H3ZM3 13h18M6 18v2M18 18v2M6.5 15.5h2M15.5 15.5h2'},
 check:{s:'M4 12.5 9.5 18 20 6.5'},cross:{s:'M5 5l14 14M19 5 5 19'},plus:{s:'M12 5v14M5 12h14'},minus:{s:'M5 12h14'},
 left:{s:'M15 4 7 12l8 8'},right:{s:'M9 4l8 8-8 8'},
 // rules of a job
 alarm:{s:'M6 17V11a6 6 0 0 1 12 0v6M4 17h16M10 20h4M12 5V2.5M3 8l2 1M21 8l-2 1'},
 nokill:{s:'M8 19v2h8v-2l3-3V9a7 7 0 0 0-14 0v7ZM9 11h1.5M13.5 11H15M12 14v1.5'},
 noradio:{s:'M4 9h16v11H4ZM7 9l9-6M7 13h4M7 16.5h4'},
 unarmed:{s:'M3 8h17v4h-7l-1 3H9.5L8 20H4.5L6 12H3Z'},
};
const ban='<path d="M3 21 21 3" stroke-width="4" class="ic-g"/><path d="M4 20 20 4"/>';
export const ICONS=Object.keys(I);
export function icon(k,o={}){const i=I[k]||I.sight,n=o.size?` width="${o.size}" height="${o.size}"`:'';return `<svg class="ic${o.cls?' '+o.cls:''}" viewBox="0 0 24 24"${n} aria-hidden="true">${i.f?`<path class="ic-f" d="${i.f}"/>`:''}${i.s?`<path d="${i.s}"${i.d?' stroke-linecap="round" stroke-width="2.4"':''}/>`:''}${i.k?`<path class="ic-k" d="${i.k}"/>`:''}${o.no?ban:''}</svg>`}
// the same shapes for canvas work (map pins)
const P={};export function iconPaths(k){return P[k]??=(i=>({f:i.f&&new Path2D(i.f),s:i.s&&new Path2D(i.s),k:i.k&&new Path2D(i.k),dot:!!i.d}))(I[k]||I.sight)}
export function drawIcon(g,k,x,y,size,col,back){const p=iconPaths(k);g.save();g.translate(x-size/2,y-size/2);g.scale(size/24,size/24);g.lineWidth=1.9;g.lineCap=p.dot?'round':'butt';g.lineJoin='miter';g.strokeStyle=g.fillStyle=col;if(p.f)g.fill(p.f);if(p.s)g.stroke(p.s);if(p.k){g.strokeStyle=back||'#fff';g.lineWidth=2.4;g.stroke(p.k)}g.restore()}
