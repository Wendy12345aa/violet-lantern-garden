// Travel reaches the clear approach first. Only a bent seated pose enters the bench.
export function seatPosition(amount,approach,seat){
 const u=Math.max(0,Math.min(1,(amount-.5)/.5)),mix=u*u*(3-2*u);
 return {x:approach[0]+(seat[0]-approach[0])*mix,y:0,z:approach[2]+(seat[2]-approach[2])*mix};
}
