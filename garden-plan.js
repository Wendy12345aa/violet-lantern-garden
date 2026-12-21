import {homePath,yardDistance} from './home-plan.js';
// Ground plan shared by the scenery, flower clearings and walking routes.
export const bridge={x:-4.6,z:-4,half:1.6};
export const banks=[[-12.65,-5.15],[-4.05,7.6]].map(([left,right])=>({left,right,back:-5.6,front:-2.4}));
export function deckHeight(x,z){
 const t=(z-bridge.z)/bridge.half;
 return Math.abs(x-bridge.x)<1.07&&Math.abs(t)<1?.045+.22*(1-t*t):0;
}
export function stream(x){
 const bend=Math.sin((x+4.6)*.68),outlet=Math.max(0,(x-5)/3);
 return {z:-4-1.14*outlet*outlet+.25*bend-.18*Math.sin((x+4.6)*1.14),width:.75+.09*Math.cos(x*1.7)};
}
export const trails=[homePath,[[-12.6,7.65],[-12.6,3.1]],
 [[0,0],[-1.4,-.52],[-3.45,-1.27],[-4.6,-2.4]],
 [[-4.6,-5.6],[-5.8,-6.1],[-7.94,-6.45]],
 [[0,0],[2.2,.25],[4.7,-.18],[7.3,-1.55],[9,-1.9]],
 [[0,0],[.6,2.4],[.42,4.2],[-.84,7.5],[-.7,9],[-.3,10],[-1.4,11],[-1,13],[0,14]]
];
function segmentDistance(x,z,[a,b],[c,d]){
 const dx=c-a,dz=d-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-a-t*dx,z-b-t*dz);
}
export function meadowScale(x,z){
 if(yardDistance(x,z)<.32)return 0;
 if(x< -13||x>10||z< -8||z>15)return 1;
 const river=stream(x);
 let d=Math.max(-12.3-x,x-7,Math.abs(z-river.z)-river.width-.48);
 d=Math.min(d,Math.max(Math.abs(x-bridge.x)-1.12,Math.abs(z-bridge.z)-1.6));
 for(const path of trails)for(let i=1;i<path.length;i++)d=Math.min(d,segmentDistance(x,z,path[i-1],path[i])-.85);
 return Math.min(1,Math.max(0,d*2.5));
}
