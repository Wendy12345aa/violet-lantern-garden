const minute=60000;
export function growth(plot,now=Date.now()){
 if(!plot)return {stage:0};
 const helped=!!plot.help&&!plot.water&&now>=plot.help;
 const water=plot.water||(helped?plot.help:Infinity);
 const finish=Math.min(plot.start+30*minute,Math.max(water,plot.start+15*minute));
 const remaining=Math.max(0,finish-now);
 const stage=!remaining?4:now>=plot.start+10*minute?3:now>=plot.start+3*minute?2:1;
 return {stage,helped,remaining,canWater:!helped&&!plot.water&&remaining>0};
}
export function cultivate(bag,colors,now=Date.now,random=Math.random){
 const {plots}=bag;
 return {
  sow(i,color){
   if(plots[i]||!colors.includes(color))return;
   const start=now();
   plots[i]={color,start,help:random()<.4?start+7*minute:null};
   bag.save();
  },
  water(i){
   if(!growth(plots[i],now()).canWater)return;
   plots[i].water=now();bag.save();
  },
  harvest(i){
   if(growth(plots[i],now()).stage!==4)return;
   const {color}=plots[i];plots[i]=null;bag.pick(color);return color;
  }
 };
}
