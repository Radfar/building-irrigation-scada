const { persistObservations } = require("../../historian/historian");
const TICK_MS = Number(process.env.ZONE01_SIM_TICK_MS) || 100;
const LOW_SP = Number(process.env.ZONE01_MOISTURE_LOW_SP) || 30;
const HIGH_SP = Number(process.env.ZONE01_MOISTURE_HIGH_SP) || 70;
const FLOW_TARGET = Number(process.env.ZONE01_FLOW_TARGET) || 45;
const FLOW_RAMP = Number(process.env.ZONE01_FLOW_RAMP_PER_SEC) || 30;
const MOISTURE_RISE = Number(process.env.ZONE01_MOISTURE_RISE_PER_SEC) || 0.20;
const MOISTURE_DRY = Number(process.env.ZONE01_MOISTURE_DRY_PER_SEC) || 0.025;
const LOW_FLOW_LIMIT = Number(process.env.ZONE01_LOW_FLOW_LIMIT) || 10;

function createZone01Simulator(options = {}) {
  const s = {
    connected:true, timestamp:new Date().toISOString(), mode:options.mode||"AUTO",
    moisture:options.initialMoisture??25, flow:0, valve:0, autoDemand:false,
    manualDemand:false, operatorStopLatched:false, fault:false, sensorFault:false,
    actuatorFault:false, communicationOk:true, simulationEnabled:true, running:false,
    runtimeSeconds:0, lowFlow:false
  };
  function calculate() {
    if(s.moisture<=LOW_SP)s.autoDemand=true;
    else if(s.moisture>=HIGH_SP)s.autoDemand=false;
    const permissive=s.communicationOk&&s.simulationEnabled&&!s.fault&&!s.sensorFault&&!s.actuatorFault;
    const demand=s.mode==="AUTO"?s.autoDemand:s.manualDemand;
    s.running=Boolean(demand&&!s.operatorStopLatched&&permissive);
    return {permissive,demand};
  }
  function tick(dt=TICK_MS/1000) {
    dt=Math.max(0,Math.min(Number(dt)||0,2));
    const {permissive}=calculate();
    const target=s.running&&!s.actuatorFault?FLOW_TARGET:0, delta=FLOW_RAMP*dt;
    s.flow+=Math.max(-delta,Math.min(delta,target-s.flow));
    s.valve=s.running&&!s.actuatorFault?100:0;
    s.moisture=Math.max(0,Math.min(100,s.moisture+(s.running&&s.flow>0&&!s.sensorFault?MOISTURE_RISE:-MOISTURE_DRY)*dt));
    s.lowFlow=s.running&&s.flow<LOW_FLOW_LIMIT;
    if(s.running&&permissive)s.runtimeSeconds+=dt;
    s.timestamp=new Date().toISOString(); calculate(); return getSnapshot();
  }
  function command(name) {
    const a=String(name||"").trim().toLowerCase();
    if(a==="auto"){s.mode="AUTO";s.manualDemand=false;}
    else if(a==="manual"){s.mode="MANUAL";s.manualDemand=false;}
    else if(a==="start"){
      if(s.fault||s.sensorFault||s.actuatorFault){const e=new Error("Fault must be cleared before START is accepted");e.status=409;throw e;}
      s.operatorStopLatched=false;if(s.mode==="MANUAL")s.manualDemand=true;
    } else if(a==="stop"){s.operatorStopLatched=true;s.manualDemand=false;}
    else if(a==="faultreset"||a==="fault-reset"){
      if(s.sensorFault||s.actuatorFault){const e=new Error("Fault cause is still active; reset rejected");e.status=409;throw e;}
      s.fault=false;
    } else {const e=new Error("Unsupported Zone 01 command");e.status=400;throw e;}
    calculate();s.timestamp=new Date().toISOString();return {accepted:true,command:a,snapshot:getSnapshot()};
  }
  function setSimulationInputs(input={}) {
    for(const k of ["sensorFault","actuatorFault","communicationOk","simulationEnabled"])if(Object.hasOwn(input,k))s[k]=Boolean(input[k]);
    if(Object.hasOwn(input,"moisture")){const n=Number(input.moisture);if(!Number.isFinite(n)||n<0||n>100){const e=new Error("Moisture must be between 0 and 100%");e.status=400;throw e;}s.moisture=n;}
    if(s.sensorFault||s.actuatorFault)s.fault=true;
    calculate();s.timestamp=new Date().toISOString();return getSnapshot();
  }
  function getSnapshot() {
    const {permissive,demand}=calculate(), flowOk=!s.running||s.flow>=LOW_FLOW_LIMIT;
    return {zone:"01",sourceSystemId:"zone01-irrigation-simulator",protocol:"IN_PROCESS_SIMULATOR",connected:s.connected,quality:s.connected?"GOOD":"BAD",timestamp:s.timestamp,mode:s.mode,
      values:{moisture:+s.moisture.toFixed(2),flow:+s.flow.toFixed(2),valve:+s.valve.toFixed(1),auto:s.mode==="AUTO",manual:s.mode==="MANUAL",autoDemand:s.autoDemand,commanded:Boolean(demand&&!s.operatorStopLatched),running:s.running,runFeedback:s.running,operatorStopLatched:s.operatorStopLatched,fault:s.fault||s.sensorFault||s.actuatorFault,permissive,flowOk,lowFlow:s.lowFlow,processOk:permissive&&flowOk,commOk:s.communicationOk,simActive:s.simulationEnabled,totalRuntimeSec:Math.floor(s.runtimeSeconds)}};
  }
  return {tick,command,getSnapshot,setSimulationInputs};
}
const simulator=createZone01Simulator();let timer=null,started=false;
function getObservations(){
 const v=simulator.getSnapshot().values, snap=simulator.getSnapshot();
 const points=[["Z01_MOISTURE",v.moisture,"%"],["Z01_FLOW",v.flow,"L/min"],["Z01_VALVE",v.valve,"%"],["Z01_AUTO",v.auto],["Z01_AUTO_DEMAND",v.autoDemand],["Z01_MANUAL",v.manual],["Z01_COMMANDED",v.commanded],["Z01_RUNNING",v.running],["Z01_RUN_FEEDBACK",v.runFeedback],["Z01_OPERATOR_STOP_LATCHED",v.operatorStopLatched],["Z01_FAULT",v.fault],["Z01_PERMISSIVE",v.permissive],["Z01_FLOW_OK",v.flowOk],["Z01_LOW_FLOW",v.lowFlow],["Z01_PROCESS_OK",v.processOk],["Z01_COMM_OK",v.commOk],["Z01_SIM_ACTIVE",v.simActive],["Z01_TOTAL_RUNTIME_SEC",v.totalRuntimeSec,"s"]];
 return points.map(([tagName,value,engineeringUnit])=>({tagName,value,engineeringUnit,sourceSystemId:snap.sourceSystemId,protocol:snap.protocol,sourceTimestamp:snap.timestamp,receivedTimestamp:new Date().toISOString(),quality:snap.quality,qualityReason:null}));
}
function start(){if(started)return;started=true;timer=setInterval(()=>{simulator.tick(TICK_MS/1000);persistObservations("zone01-irrigation-simulator",getObservations()).catch(e=>console.error("[zone01-sim] historian write failed:",e.message));},TICK_MS);console.log("[zone01-sim] independent irrigation-zone simulator started");}
function stop(){started=false;if(timer)clearInterval(timer);timer=null;}
module.exports={start,stop,command:name=>simulator.command(name),getObservations,getSnapshot:()=>simulator.getSnapshot(),createZone01Simulator};
