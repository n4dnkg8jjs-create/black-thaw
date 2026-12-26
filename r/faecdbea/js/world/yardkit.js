// one number between 0 and 1 for a place, always the same
export const hash=(a,b=0,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7+3.3)*43758.5453;return s-Math.floor(s)};
