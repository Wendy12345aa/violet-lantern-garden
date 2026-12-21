export const homeStops=[
 {id:'cottage',name:'听风居',verb:'点亮窗灯',x:-12.6,z:2.4,radius:1,dock:[-12.6,0,3.32],facing:Math.PI,line:'窗灯亮了，回来时远远就能认出我们的家。'},
 {id:'courtyard',name:'小庭院',verb:'赏花',x:-12.6,z:7.65,radius:1,dock:[-12.6,0,7.65],facing:0,line:'风把花瓣送到院里来了。伸手试试，能接到一片吗？'},
 {id:'swing',name:'花枝秋千',verb:'荡秋千',x:-16,z:5,radius:1,dock:[-16,0,6.48],seat:[-16,0,5],facing:0,line:'轻轻荡一下，连远处的山也跟着晃了。'},
 {id:'tea',name:'花间茶席',verb:'坐下品茶',x:-10.1,z:5.42,radius:1,dock:[-10.1,0,6.94],seat:[-10.1,0,5.42],facing:0,line:'茶刚沏好。等热气散一点，再慢慢喝。'}
];
export const homeBounds=[
 {left:-16.15,right:-9.05,back:-1.89,front:3.02},
 {left:-17.64,right:-14.36,back:3.86,front:6.15},
 {left:-10.94,right:-7.52,back:4.58,front:6.52}
];
export const homePath=[[-.2,.18],[-2.5,1.1],[-5,2.55],[-6.8,5.7],[-7.6,7.25],[-10.1,7.25],[-12.6,7.65],[-15.7,6.75]];
export function yardDistance(x,z){return Math.max(Math.abs(x+12.65)-5.8,Math.abs(z-3.65)-5.25);}
