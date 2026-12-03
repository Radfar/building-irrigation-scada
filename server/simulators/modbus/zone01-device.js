const net=require("node:net");
const {createZone01Simulator}=require("./zone01-process");
const HOST=process.env.ZONE01_MODBUS_BIND_HOST||"127.0.0.1";
const PORT=Number(process.env.ZONE01_MODBUS_PORT||1503);
const UNIT=Number(process.env.ZONE01_MODBUS_UNIT_ID||1);
const TICK=Number(process.env.ZONE01_SIM_TICK_MS||100);
const sim=createZone01Simulator();
let server=null,timer=null;
const coils=[true,false,false,false,true];
function bits(values,start,qty){const out=Buffer.alloc(Math.ceil(qty/8));for(let i=0;i<qty;i++)if(values[start+i])out[i>>3]|=1<<(i&7);return out;}
function regs(values,start,qty){const out=Buffer.alloc(qty*2);for(let i=0;i<qty;i++)out.writeUInt16BE(values[start+i]||0,i*2);return out;}
function exception(fc,code=2){return Buffer.from([fc|0x80,code]);}
function readCoils(start,qty){const s=sim.getSnapshot().values;const arr=[coils[0],coils[1],coils[2],coils[3],coils[4]];return bits(arr,start,qty);}
function discrete(){const v=sim.getSnapshot().values;return[v.runFeedback,v.running,v.fault,v.permissive,v.manual,v.auto,v.flowOk,v.lowFlow,v.processOk,v.autoDemand,v.operatorStopLatched,v.commanded,v.commOk,v.simActive];}
function holding(){const v=sim.getSnapshot().values;return[Math.round(v.moistureLowSp*10),Math.round(v.moistureHighSp*10),Math.round(v.flowTarget*10)];}
function inputRegs(){const v=sim.getSnapshot().values,r=v.totalRuntimeSec>>>0;return[Math.round(v.moisture*10),Math.round(v.flow*10),Math.round(v.valve*10),(r>>>16)&65535,r&65535];}
function writeCoil(addr,value){if(addr===0){coils[0]=value;sim.command(value?"auto":"manual");return;}if(addr===1&&value){sim.command("start");coils[1]=false;return;}if(addr===2&&value){sim.command("stop");coils[2]=false;return;}if(addr===3&&value){sim.command("faultreset");coils[3]=false;return;}if(addr===4){coils[4]=value;sim.setInputs({simulationEnabled:value});return;}if(addr<coils.length)coils[addr]=value;}
function writeRegister(addr,value){const v=sim.getSnapshot().values;if(addr===0)sim.setSetpoints({lowSp:value/10,highSp:v.moistureHighSp,flowTarget:v.flowTarget});else if(addr===1)sim.setSetpoints({lowSp:v.moistureLowSp,highSp:value/10,flowTarget:v.flowTarget});else if(addr===2)sim.setSetpoints({flowTarget:value/10});else throw Error("Register is read-only");}
function pduResponse(pdu){const fc=pdu[0],start=(pdu[1]<<8)|pdu[2],qty=(pdu[3]<<8)|pdu[4];try{
 if([1,2,3,4].includes(fc)){if(!qty||start+qty>(fc<=2?fc===1?5:14:fc===3?3:5))return exception(fc,2);let payload;if(fc===1)payload=readCoils(start,qty);else if(fc===2)payload=bits(discrete(),start,qty);else if(fc===3)payload=regs(holding(),start,qty);else payload=regs(inputRegs(),start,qty);return Buffer.concat([Buffer.from([fc,payload.length]),payload]);}
 if(fc===5){const val=(pdu[3]===255&&pdu[4]===0);writeCoil(start,val);return Buffer.from(pdu);}
 if(fc===6){writeRegister(start,(pdu[3]<<8)|pdu[4]);return Buffer.from(pdu);}
 return exception(fc,1);
 }catch(e){return exception(fc,3);}
}
function onFrame(socket,frame){const tid=frame.readUInt16BE(0),protocol=frame.readUInt16BE(2),length=frame.readUInt16BE(4),unit=frame[6];if(protocol!==0||unit!==UNIT)return;const response=pduResponse(frame.subarray(7,6+length));const out=Buffer.alloc(7+response.length);out.writeUInt16BE(tid,0);out.writeUInt16BE(0,2);out.writeUInt16BE(response.length+1,4);out[6]=UNIT;response.copy(out,7);socket.write(out);}
function start(){if(server)return Promise.resolve();server=net.createServer(socket=>{let buf=Buffer.alloc(0);socket.on("data",chunk=>{buf=Buffer.concat([buf,chunk]);while(buf.length>=7){const len=buf.readUInt16BE(4),frameLen=6+len;if(buf.length<frameLen)break;const frame=buf.subarray(0,frameLen);buf=buf.subarray(frameLen);onFrame(socket,frame);}});});return new Promise((resolve,reject)=>{server.once("error",reject);server.listen(PORT,HOST,()=>{server.removeListener("error",reject);timer=setInterval(()=>sim.tick(TICK/1000),TICK);console.log("[zone01-modbus-device] listening on "+HOST+":"+PORT);resolve();});});}
function stop(){if(timer)clearInterval(timer);timer=null;if(server){server.close();server=null;}}
module.exports={start,stop,getSnapshot:()=>sim.getSnapshot(),simulator:sim};
