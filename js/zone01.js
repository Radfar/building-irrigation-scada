(() => {
 "use strict"; const API="http://localhost:3000", $=id=>document.getElementById(id);
 let snapshot=null,pending=false;
 const fmt=(v,d=1,u="")=>Number.isFinite(Number(v))?Number(v).toFixed(d)+u:"--";
 function unavailable(){snapshot=null;window.zone01Snapshot=null;const e=$("z1-status");if(e){e.textContent="NO DATA";e.className="status no-data";}
  ["z1-moisture","z1-flow","z1-valve"].forEach(id=>{if($(id))$(id).textContent="--";});
  if($("z1-bar"))$("z1-bar").style.width="0%";
  ["z1-btn-auto","z1-btn-start","z1-btn-stop"].forEach(id=>{if($(id))$(id).disabled=true;});
 }
 function render(data){if(!data||data.quality!=="GOOD"||!data.values){unavailable();return;}snapshot=data;window.zone01Snapshot=data;const v=data.values,e=$("z1-status");
  if(e){e.textContent=v.fault?"FAULT":v.running?"RUNNING":v.operatorStopLatched?"STOPPED":"STANDBY";e.className="status "+(v.fault?"alarm":v.running?"ok":v.operatorStopLatched?"warn":"ok");}
  $("z1-moisture").textContent=fmt(v.moisture,1,"%");$("z1-flow").textContent=fmt(v.flow,1," L/min");$("z1-valve").textContent=fmt(v.valve,0,"%");
  $("z1-bar").style.width=Math.max(0,Math.min(100,Number(v.moisture)||0))+"%";
  $("z1-btn-auto").textContent=v.auto?"AUTO":"MANUAL";$("z1-btn-auto").disabled=pending;
  $("z1-btn-start").disabled=pending||v.fault||!v.permissive;
  $("z1-btn-stop").disabled=pending||v.operatorStopLatched;
 }
 async function refresh(){try{const r=await fetch(API+"/api/zone01");if(!r.ok)throw Error("HTTP "+r.status);render(await r.json());}catch(e){unavailable();console.warn("[zone01] refresh failed:",e.message);}}
 async function command(name){if(pending)return;pending=true;["z1-btn-auto","z1-btn-start","z1-btn-stop"].forEach(id=>{if($(id))$(id).disabled=true;});
  try{const r=await fetch(API+"/api/zone01/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:name})});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||"Command rejected");if(typeof showOperatorMessage==="function")showOperatorMessage("Zone 01: "+name.toUpperCase()+" accepted","success");}
  catch(e){if(typeof showOperatorMessage==="function")showOperatorMessage("Zone 01 command failed: "+e.message,"error");}
  finally{pending=false;await refresh();}
 }
 window.zone1Command=command;window.zone1ToggleMode=()=>command(snapshot&&snapshot.values.auto?"manual":"auto");
 document.addEventListener("DOMContentLoaded",refresh);window.setInterval(refresh,1000);
})();