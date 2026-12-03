(() => {
 "use strict";const API="http://localhost:3000",$=id=>document.getElementById(id);let pending=false,snapshot=null;
 const fmt=(v,d=1,u="")=>Number.isFinite(Number(v))?Number(v).toFixed(d)+u:"--";
 function unavailable(){snapshot=null;["wt-tank-level","wt-flow","wt-valve","wt-frequency","wt-pump","wt-mode","wt-permissive","wt-fault","wt-latch","wt-quality","wt-schematic-level","wt-schematic-pump-state","wt-schematic-valve","wt-schematic-flow"].forEach(id=>{if($(id))$(id).textContent="--";});
  if($("wt-status")){$("wt-status").textContent="NO DATA";$("wt-status").className="status no-data";}if($("wt-comm")){$("wt-comm").textContent="COMMUNICATION: NO DATA";$("wt-comm").className="status no-data";}
  if($("wt-tank-bar"))$("wt-tank-bar").style.width="0%";if($("wt-tank-liquid")){$("wt-tank-liquid").setAttribute("y","168");$("wt-tank-liquid").setAttribute("height","0");}
  if($("wt-flow-line"))$("wt-flow-line").classList.remove("is-running");if($("wt-schematic-pump"))$("wt-schematic-pump").classList.remove("is-running","is-fault");
  ["wt-btn-start","wt-btn-stop","wt-btn-mode","wt-btn-reset","wt-btn-reenable"].forEach(id=>{if($(id))$(id).disabled=true;});
 }
 function render(data){if(!data||data.quality!=="GOOD"){unavailable();return;}snapshot=data;const v=data.values,r=!!v.running,f=!!v.fault,a=!!v.auto,l=!!v.operatorStopLatched,level=Number(v.tankLevel);
  if($("wt-status")){$("wt-status").textContent=f?"FAULT":r?"RUNNING":"STANDBY";$("wt-status").className="status "+(f?"alarm":r?"ok":"warn");}
  if($("wt-comm")){$("wt-comm").textContent="COMMUNICATION: GOOD";$("wt-comm").className="status ok";}
  const vals={"wt-tank-level":fmt(level,1),"wt-flow":fmt(v.flow,1," L/min"),"wt-valve":fmt(v.valvePosition,0,"%"),"wt-frequency":fmt(v.pumpFrequency,1," Hz"),"wt-pump":f?"FAULT":r?"RUNNING":"STOPPED","wt-mode":a?"AUTO":"MANUAL","wt-permissive":v.permissive?"SATISFIED":"NOT SATISFIED","wt-fault":f?"ACTIVE":"CLEAR","wt-latch":l?"ACTIVE":"CLEAR","wt-quality":data.quality||"UNKNOWN"};
  Object.entries(vals).forEach(([id,x])=>{if($(id))$(id).textContent=x;});const p=Math.max(0,Math.min(100,Number.isFinite(level)?level:0));if($("wt-tank-bar"))$("wt-tank-bar").style.width=p+"%";
  if($("wt-tank-liquid")){const h=132*p/100;$("wt-tank-liquid").setAttribute("height",h.toFixed(1));$("wt-tank-liquid").setAttribute("y",(168-h).toFixed(1));}
  if($("wt-schematic-level"))$("wt-schematic-level").textContent=fmt(level,1," %");if($("wt-schematic-pump-state"))$("wt-schematic-pump-state").textContent=f?"FAULT":r?"RUNNING":"STOPPED";
  if($("wt-schematic-valve"))$("wt-schematic-valve").textContent=fmt(v.valvePosition,0,"%");if($("wt-schematic-flow"))$("wt-schematic-flow").textContent=fmt(v.flow,1," L/min");
  if($("wt-flow-line"))$("wt-flow-line").classList.toggle("is-running",r&&!f);if($("wt-schematic-pump")){$("wt-schematic-pump").classList.toggle("is-running",r&&!f);$("wt-schematic-pump").classList.toggle("is-fault",f);}
  const en={"wt-btn-start":!(pending||a||r||f||!v.permissive||l),"wt-btn-stop":!pending,"wt-btn-mode":!pending,"wt-btn-reset":!(pending||!f),"wt-btn-reenable":!(pending||!l)};Object.entries(en).forEach(([id,x])=>{if($(id))$(id).disabled=!x;});if($("wt-btn-mode"))$("wt-btn-mode").textContent=a?"AUTO":"MANUAL";
 }
 async function refresh(){try{const r=await fetch(API+"/api/water-tank");if(!r.ok)throw Error("HTTP "+r.status);render(await r.json());}catch(e){unavailable();console.warn("[water-tank] refresh failed:",e.message);}}
 async function command(name){if(pending)return;pending=true;["wt-btn-start","wt-btn-stop","wt-btn-mode","wt-btn-reset","wt-btn-reenable"].forEach(id=>{if($(id))$(id).disabled=true;});
  try{const r=await fetch(API+"/api/water-tank/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:name})});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||"Command rejected");if(typeof showOperatorMessage==="function")showOperatorMessage("Water Tank: "+name.toUpperCase()+" accepted","success");}
  catch(e){if(typeof showOperatorMessage==="function")showOperatorMessage("Water Tank command failed: "+e.message,"error");}finally{pending=false;await refresh();}
 }
 window.waterTankCommand=command;window.waterTankToggleMode=()=>{if(snapshot)command(snapshot.values.auto?"manual":"auto");};
 document.addEventListener("DOMContentLoaded",refresh);window.setInterval(refresh,1000);
})();