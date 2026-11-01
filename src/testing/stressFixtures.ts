import { createModel } from '../core/network';
import { starterExamples } from '../core/datasets';
import type { SavedGame } from '../core/types';
export function stressSave(kind:string):SavedGame {
 const pack=starterExamples();
 const examples=kind==='empty'?[]:kind==='one'?pack.slice(0,1):kind==='worst'?Array.from({length:1000},(_,i)=>({...pack[i%4],id:`stress-${i}`,scene:{...pack[i%4].scene,title:i%3===0?'The winding garden path beyond Mara’s workshop, through the lantern orchard and all the way to the lighthouse keeper’s cottage':i%3===1?'Pip’s meadow crossing · Aleksandra Wiśniewska-Kowalczyk 🌿':pack[i%4].scene.title}})):pack;
 return {schemaVersion:1,featureVersion:1,datasetVersion:1,examples,model:createModel(),stage:0,unlocked:0,round:0,settings:{muted:true,captions:true,reducedMotion:true,simpleView:false}};
}
