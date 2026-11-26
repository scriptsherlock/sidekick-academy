import { useEffect, useRef, useState } from 'react';
import { X, Sparkles, ArrowRight, ArrowUpRight, Trash2, RotateCcw, Check, Plus, Eye, Waypoints, BookOpen } from 'lucide-react';
import type { Game, Decision } from './useGame';
import { forward } from './core/network';
import { ACTIONS } from './core/types';
import type { Model, Prediction, Scene } from './core/types';
import { starterExamples } from './core/datasets';
import { SimpleWorld } from './scene/World';

export function Modal({title,children,onClose,wide=false}:{title:string;children:React.ReactNode;onClose:()=>void;wide?:boolean}) {
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();return()=>el.close()},[]);
 return <dialog ref={ref} className={`modal ${wide?'wide':''}`} aria-label={title} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal-head"><div><span className="eyebrow">SIDEKICK ACADEMY</span><h2>{title}</h2></div><button autoFocus className="icon-button" onClick={onClose} aria-label={`Close ${title}`}><X size={20}/></button></div>{children}</dialog>
}

// What Pip notices, in words a child can read. Values are the network's real inputs (0 to 1).
const SENSORS = ['Barrier height', 'Gap width', 'Room overhead', 'Lamp brightness'];
const pct = (v: number) => `${Math.round(v * 100)}%`;

// Pip's brain: what it notices, its thinking, what it does. Every line and glow is the real network;
// the exact numbers sit behind "For grown-ups".
function Network({model,scene,prediction}:{model:Model;scene:Scene;prediction:Prediction}) {
 const [selected,setSelected]=useState<string|null>(null);
 const ys=[[58,122,186,250],[35,82,129,176,223,270],[77,155,233]];
 const fade=(w:number,key:string)=>selected===key?.85:Math.min(.7,.06+Math.abs(w)*.32);
 return <>
  <div className="network-heading"><span>What Pip notices</span><span>Pip’s thinking</span><span>What Pip does</span></div>
  <svg className="network-svg" viewBox="0 0 610 308" role="img" aria-label={`Pip’s brain. It notices ${SENSORS.map((s,i)=>`${s.toLowerCase()} ${pct(prediction.inputs[i])}`).join(', ')}, and chooses ${prediction.action}. Thicker lines matter more.`}>
   {model.w1.flatMap((row,j)=>row.map((weight,i)=><line key={`a${i}${j}`} x1="150" y1={ys[0][i]} x2="330" y2={ys[1][j]} stroke={weight>=0?'#50836c':'#c0794f'} strokeWidth={Math.min(5,.5+Math.abs(weight)*1.4)} opacity={fade(weight,`h${j}`)}/>))}
   {model.w2.flatMap((row,k)=>row.map((weight,j)=><line key={`b${j}${k}`} x1="330" y1={ys[1][j]} x2="488" y2={ys[2][k]} stroke={weight>=0?'#50836c':'#c0794f'} strokeWidth={Math.min(5,.5+Math.abs(weight)*1.4)} opacity={fade(weight,`o${k}`)}/>))}
   {prediction.inputs.map((v,i)=><g key={i}>
    <text x="4" y={ys[0][i]-6} className="svg-label sensor-label">{SENSORS[i]}</text>
    <rect x="4" y={ys[0][i]+3} width="104" height="7" rx="3.5" fill="#e4eadc"/>
    <rect x="4" y={ys[0][i]+3} width={Math.max(3,104*v)} height="7" rx="3.5" fill="#6f9460"/>
    <circle cx="150" cy={ys[0][i]} r="13" fill="#e4eadc" stroke="#53785e"/>
   </g>)}
   {prediction.hidden.map((v,j)=><circle key={j} cx="330" cy={ys[1][j]} r="14" fill={v>=0?'#54816a':'#c0794f'} fillOpacity={.15+Math.abs(v)*.85} stroke="#9da992" onMouseEnter={()=>setSelected(`h${j}`)} onMouseLeave={()=>setSelected(null)}/>)}
   {prediction.scores.map((v,k)=>{const chosen=ACTIONS[k]===prediction.action;return <g key={k} onMouseEnter={()=>setSelected(`o${k}`)} onMouseLeave={()=>setSelected(null)}>
    <circle cx="488" cy={ys[2][k]} r="18" fill={chosen?'#315d45':'#e8e9dc'}/>
    {chosen&&<path d={`M${480} ${ys[2][k]} l5 5 l10 -10`} stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>}
    <text x="514" y={ys[2][k]+1} className="svg-label">{ACTIONS[k]}</text>
    <text x="514" y={ys[2][k]+16} className="svg-number">{pct(v)} sure</text>
   </g>})}
  </svg>
  <div className="network-legend"><span><i className="green-dot"/> pushes towards an action</span><span><i className="rust-dot"/> pushes away</span><span>Thicker lines matter more</span></div>
  <details><summary>For grown-ups: exact numbers</summary><p className="small">A real network: 4 inputs, 6 hidden units, 3 outputs. Hidden units have no assigned meanings. Inputs are scaled: barrier ÷ 1.2 m, gap ÷ 2.4 m, room overhead ÷ 3 m (no arch = 3 m), lamp ÷ 1. Raw values here: {scene.barrier}, {scene.gap}, {scene.clearance}, {scene.beacon}.</p><pre>{JSON.stringify({inputs:prediction.inputs,hidden:prediction.hidden,logits:prediction.logits,scores:prediction.scores,chosenAction:prediction.action,snapshot:model.id,w1:model.w1,b1:model.b1,w2:model.w2,b2:model.b2},null,2)}</pre></details>
 </>
}

function Scores({prediction}:{prediction:Prediction}){return <div className="scores">{ACTIONS.map((a,i)=><div key={a}><span>{a}</span><div className="score-track"><i style={{transform:`scaleX(${prediction.scores[i]})`}}/></div><strong>{pct(prediction.scores[i])}</strong></div>)}</div>}

// Sliders that change the path in front of Pip, so children can watch the same brain decide.
const SLIDERS = [
 {key:'barrier',label:'Barrier height',max:1.2},
 {key:'gap',label:'Gap width',max:2.4},
 {key:'clearance',label:'Room overhead',max:3},
 {key:'beacon',label:'Lamp brightness',max:1},
] as const;
function TryIt({scene,onChange,onReset}:{scene:Scene;onChange:(s:Scene)=>void;onReset:()=>void}) {
 return <div className="try-it">
  <div className="section-heading"><h4>Try it: change the path</h4><button className="text-button" onClick={onReset}><RotateCcw size={14}/>Reset</button></div>
  {SLIDERS.map(({key,label,max})=><label key={key} className="try-row"><span>{label}</span><input type="range" min={0} max={max} step={max/40} value={scene[key]} onChange={e=>onChange({...scene,[key]:Number(e.target.value)})}/><b>{pct(scene[key]/max)}</b></label>)}
 </div>
}

// What changed when Pip practised: each example, Pip's choice before and after, plus how far off Pip was.
function WhatChanged({game}:{game:Game}) {
 const {s}=game;const [maths,setMaths]=useState(false);
 const t=s.trained!;
 const rows=s.examples.map(e=>({e,before:forward(t.trace.before,e.scene).action,after:forward(t.model,e.scene).action}));
 const matchedBefore=rows.filter(r=>r.before===r.e.action).length, matchedAfter=rows.filter(r=>r.after===r.e.action).length;
 const most=Math.max(...t.history.map(x=>x.loss));
 return <>
  <div className="section-heading"><div><h3>Pip practised your examples</h3><p className="small">{t.steps.toLocaleString()} tiny nudges. Each one moved Pip’s connections a little closer to your answers.</p></div></div>
  <div className="change-summary"><div><span>Before practice</span><strong>{matchedBefore} of {rows.length}</strong><small>matched your answers</small></div><ArrowRight size={20}/><div className="after"><span>After practice</span><strong>{matchedAfter} of {rows.length}</strong><small>matched your answers</small></div></div>
  {rows.length>0&&<div className="change-table" role="table" aria-label="Pip’s choices before and after practice">
   <div role="row" className="change-head"><span role="columnheader">Path</span><span role="columnheader">You showed</span><span role="columnheader">Before</span><span role="columnheader">After</span></div>
   {rows.slice(0,8).map(r=><div role="row" key={r.e.id}><span role="cell">{r.e.scene.title}</span><span role="cell">{r.e.action}</span><span role="cell" className={r.before===r.e.action?'yes':'no'}>{r.before}</span><span role="cell" className={r.after===r.e.action?'yes':'no'}>{r.after===r.e.action&&<Check size={13}/>}{r.after}</span></div>)}
   {rows.length>8&&<p className="small">And {rows.length-8} more examples.</p>}
  </div>}
  <h4>How far off Pip was while practising</h4>
  <svg viewBox="0 0 600 95" className="loss-chart" role="img" aria-label="Pip got closer to your answers as it practised"><line x1="0" y1="82" x2="600" y2="82" stroke="#d8ddce"/><polyline fill="none" stroke="#51785a" strokeWidth="2.5" points={t.history.map((h,i)=>`${i/Math.max(1,t.history.length-1)*600},${82-h.loss/most*68}`).join(' ')}/></svg>
  <div className="loss-labels"><span>Start: a long way off</span><span>End: close</span></div>
  <details open={maths} onToggle={e=>setMaths((e.target as HTMLDetailsElement).open)}><summary>For grown-ups: the maths behind one nudge</summary>
   <p className="small">Example: {t.trace.example.scene.title} → {t.trace.example.action}. One step of stochastic gradient descent changes every weight and bias.</p>
   <div className="scores-pair"><div><h4>Before the nudge</h4><Scores prediction={t.trace.beforePrediction}/></div><div><h4>After the nudge</h4><Scores prediction={t.trace.afterPrediction}/></div></div>
   <div className="parameter-step"><span>{t.trace.parameter.name}</span><strong>{t.trace.parameter.before.toFixed(5)}</strong><ArrowRight size={18}/><strong>{t.trace.parameter.after.toFixed(5)}</strong></div>
   <p className="small">Actual update: {t.trace.parameter.before.toFixed(5)} − {t.trace.learningRate} × {t.trace.parameter.gradient.toFixed(5)}. Cross-entropy for this step: {t.trace.lossBefore.toFixed(4)} → {t.trace.lossAfter.toFixed(4)}. Loss over all updates: {t.history[0].loss.toFixed(4)} → {t.history.at(-1)!.loss.toFixed(4)}.</p>
   {maths&&<pre>{JSON.stringify(t.trace,null,2)}</pre>}
  </details>
 </>
}

export default function Notebook({game}:{game:Game}) {
 const {s,scene}=game;
 const [selected,setSelected]=useState(0);const [page,setPage]=useState(0);const [selectedScene,setSelectedScene]=useState<Scene|null>(null);
 const currentPage=Math.min(page,Math.max(0,Math.ceil(s.examples.length/100)-1));
 const starterPack=starterExamples();
 const starterTotal=s.examples.filter(e=>!e.id.startsWith('starter-')).length+starterPack.length;
 const viewed=s.inspected;
 const networkScene=s.tab==='network'&&selectedScene?selectedScene:scene;
 const [trial,setTrial]=useState<Scene>(networkScene);
 useEffect(()=>setTrial(networkScene),[networkScene.id,networkScene.beacon]);
 const prediction=forward(s.model,trial);
 const practised=s.model.version;
 const tabs=[['examples','Examples',BookOpen],['network','Pip’s brain',Waypoints],['update','What changed',Sparkles],['replay','Replays',RotateCcw]] as const;
 return <Modal title="Pip’s notebook" wide onClose={()=>game.dispatch({modal:null})}>
 <div className="notebook-intro"><p>Your examples, Pip’s brain, and what changed when Pip practised.</p><span className="pill"><i className="green-dot"/>{practised?`Practised ${practised} time${practised===1?'':'s'}`:'Not practised yet'}</span></div>
 <div className="tabs" role="tablist" aria-label="Notebook sections">{tabs.map(([key,label,Icon])=><button key={key} role="tab" tabIndex={s.tab===key?0:-1} aria-selected={s.tab===key} onKeyDown={e=>{const offset=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(offset){e.preventDefault();const index=(tabs.findIndex(t=>t[0]===s.tab)+offset+tabs.length)%tabs.length;game.dispatch({tab:tabs[index][0]});const buttons=e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>('[role="tab"]');buttons[index].focus()}}} onClick={()=>game.dispatch({tab:key})}><Icon size={15}/>{label}</button>)}</div>
 <div className="notebook-body" role="tabpanel">
 {s.tab==='examples'&&<><div className="section-heading"><h3>Your teaching examples <span>({s.examples.length})</span></h3><button className="text-button" disabled={s.playing||s.stage===6} onClick={()=>{game.dispatch({modal:null});}}>Back to the path <ArrowUpRight size={15}/></button></div>
 {!s.examples.length?<div className="empty-state"><BookOpen size={36}/><h3>Every sidekick needs a teacher.</h3><p>Choose Jump, Duck or Continue on the path, then keep your example.</p></div>:<div className="example-list">{s.examples.slice(currentPage*100,(currentPage+1)*100).map((e,i)=><div className={`example-row ${selected===currentPage*100+i?'selected':''}`} key={e.id}><button className="example-name" onClick={()=>{setSelected(currentPage*100+i);setSelectedScene(e.scene);game.dispatch({tab:'network'})}}><span className="example-number">{String(currentPage*100+i+1).padStart(2,'0')}</span><span>{e.scene.title}<small>{e.source==='starter'?'Starter example':e.source==='revealed'?'From a run, now an example':'You showed Pip'}</small></span></button><select aria-label={`Action for ${e.scene.title}`} value={e.action} disabled={s.playing||s.stage===6} onChange={event=>game.dataset(s.examples.map(x=>x.id===e.id?{...x,action:event.target.value as typeof e.action}:x))}>{ACTIONS.map(a=><option key={a}>{a}</option>)}</select><button className="icon-button" aria-label={`Remove ${e.scene.title}`} disabled={s.playing||s.stage===6} onClick={()=>game.dataset(s.examples.filter(x=>x.id!==e.id))}><Trash2 size={16}/></button></div>)}</div>}{s.examples.length>100&&<div className="example-paging"><button className="secondary compact" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous 100</button><span>Page {currentPage+1} of {Math.ceil(s.examples.length/100)} · {s.examples.length.toLocaleString()} examples</span><button className="secondary compact" disabled={(currentPage+1)*100>=s.examples.length} onClick={()=>setPage(currentPage+1)}>Next 100</button></div>}
 <div className="note-box"><Sparkles size={19}/><p>Pip only learns from your examples when it practises. <strong>Press Train Pip to practise.</strong></p></div>
 <details><summary>Need a helping hand?</summary><p className="small">Add four labelled starter examples. You can check every one. Pip still needs to practise them.</p><button className="secondary" disabled={s.stage===6||s.playing||starterTotal>1000} onClick={()=>game.dataset([...s.examples.filter(e=>!e.id.startsWith('starter-')),...starterPack])}><Plus size={16}/>Add 4 starter examples</button>{starterTotal>1000&&<p className="small">Your notebook holds 1,000 examples. Remove {starterTotal-1000} to make room for this starter pack.</p>}</details></>}
 {s.tab==='network'&&<><div className="section-heading"><div><h3>Inside Pip’s brain</h3><p className="small">{networkScene.title}. Move the sliders and watch Pip decide.</p></div><Eye size={20}/></div>
  <Network model={s.model} scene={trial} prediction={prediction}/>
  <TryIt scene={trial} onChange={setTrial} onReset={()=>setTrial(networkScene)}/>
  <p className="small">Pip would choose <strong>{prediction.action}</strong>. Being sure doesn’t make it safe: only the run shows that.</p>
  {s.stage===5&&s.beaconBefore&&<><h4>Same path, only the lamp changed</h4><div className="beacon-comparison"><div><h4>Lamp before: {pct(s.beaconBefore.beacon)}</h4><Scores prediction={forward(s.model,s.beaconBefore)}/><p>Pip chose: {forward(s.model,s.beaconBefore).action}</p></div><div><h4>Lamp now: {pct(scene.beacon)}</h4><Scores prediction={forward(s.model,scene)}/><p>Pip chose: {forward(s.model,scene).action}</p></div></div><p className="small">{forward(s.model,s.beaconBefore).action===forward(s.model,scene).action?'Pip chose the same action. Its sureness may still have moved.':'Pip changed its choice even though the path is the same. It learned a clue that doesn’t matter.'}</p></>}</>}
 {s.tab==='update'&&(s.training?<div className="empty-state"><Sparkles size={34}/><h3>Pip is practising…</h3><p>Going through your examples again and again.</p></div>:s.trained?<WhatChanged game={game}/>:<div className="empty-state"><Sparkles size={34}/><h3>Nothing has changed yet.</h3><p>Show Pip a few paths, then press Train Pip. You’ll see what Pip learned here.</p></div>)}
 {s.tab==='replay'&&<>{s.records.length?<><h3>A run, remembered exactly.</h3><p className="small">Pip’s brain is shown just as it was on that run. Replaying changes no connections.</p><div className="replay-list">{s.records.map((r,i)=><button key={i} className={viewed===r?'selected':''} onClick={()=>game.rewind(i)}><span className={r.result.safe?'safe-icon':'bump-icon'}>{r.result.safe?<Check size={15}/>:<RotateCcw size={15}/>}</span><span>{r.scene.title}<small>{r.action} · {r.result.safe?'Safe crossing':'A clue to investigate'}</small></span><ArrowRight size={16}/></button>)}</div>{viewed&&<RecordedDecision decision={viewed}/>}<button className="secondary" disabled={!viewed||s.stage===6} onClick={()=>{if(!viewed)return;game.dispatch({modal:null,sceneIndex:Math.max(0,game.course.findIndex(c=>c.id===viewed.scene.id)),mode:'demo',pending:{...viewed,mode:'demo'},action:null,playing:false,notice:'Choose a new action for this scene, then keep the corrected example.'})}}>Improve this example <ArrowRight size={15}/></button></>:<div className="empty-state"><RotateCcw size={34}/><h3>Let Pip try the course.</h3><p>Run Pip, then come back to see the choices it made.</p></div>}</>}
 </div>
 <div className="notebook-footer"><div><strong>{s.examples.length} example{s.examples.length===1?'':'s'} ready</strong><span>Pip learns on this device. Nothing leaves it.</span></div>{s.training?<button className="secondary" onClick={game.stopTraining}>Cancel training</button>:<button className="primary" onClick={()=>{game.dispatch({tab:'update'});game.trainNow()}} disabled={!s.examples.length||s.playing||s.stage===6}><Sparkles size={17}/>{practised?'Train again':'Start training'}</button>}</div>{s.training&&<p role="status" className="training-status">Pip is practising your examples…</p>}{s.notice&&<p className="notebook-notice" role="status">{s.notice}</p>}
 </Modal>
}

function RecordedDecision({decision:d}:{decision:Decision}){const [replay,setReplay]=useState(0);return <div className="recorded"><span className="eyebrow">PIP’S CHOICE ON THAT RUN</span><h4>{d.scene.title}</h4><p>{d.result.reason}</p><button className="secondary" onClick={()=>setReplay(replay+1)}><RotateCcw size={15}/>Replay this choice</button>{replay>0&&<div className="recorded-world"><SimpleWorld scene={d.scene} action={d.action} playId={replay} paused={false} reducedMotion={true} lit={0}/><p className="small">Pip chose {d.action}. Watching a replay doesn’t teach Pip anything new.</p></div>}<Network model={d.model} scene={d.scene} prediction={d.prediction}/><Scores prediction={d.prediction}/><details><summary>For grown-ups: the exact decision</summary><pre>{JSON.stringify({scene:d.scene,snapshot:d.model.id,inputs:d.prediction.inputs,hidden:d.prediction.hidden,scores:d.prediction.scores,action:d.action,safe:d.result.safe,reason:d.result.reason},null,2)}</pre></details></div>}
