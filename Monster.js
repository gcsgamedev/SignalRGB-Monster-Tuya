// Monster Tuya Phase 4.0: independent canvas-position trial, RGB OFF by default.
export function Name(){return 'Monster Tuya';}
export function Publisher(){return 'Community';}
export function Version(){return '0.4.0';}
export function Type(){return 'network';}
export function SubdeviceController(){return true;}
export function Size(){return [5,5];}
export function LedNames(){return ["Bar Center"]; }
export function LedPositions(){return [[2,2]];}
export function DefaultPosition(){return [0,0];}
export function DefaultScale(){return 1.0;}
export function ControllableParameters(){return [
 {property:'enableRgbTest',label:'Enable RGB output (OFF by default)',type:'boolean',default:'0'},
 {property:'colorMode',label:'Color source',type:'combobox',values:['Forced','Canvas'],default:'Forced'}
];}
const BARS=[{id:'monster-tuya-right',name:'Light Bar Right',light:1},{id:'monster-tuya-left',name:'Light Bar Left',light:2}];
const DIAG_URL='http://127.0.0.1:8766/diagnostic';
const RGB_URL='http://127.0.0.1:8765/color';
function post(url,data){
 try {const x=new XMLHttpRequest();x.open('POST',url,true);x.setRequestHeader('Content-Type','application/json');x.timeout=2000;x.send(JSON.stringify(data));}catch(e){}
}
function probe(phase,light){post(DIAG_URL,{phase:phase,light:light});}
export function DiscoveryService(){
 const disc=this;
 this.Initialize=function(){probe('discovery','service');for(const bar of BARS)disc.Discovered(bar);};
 this.Discovered=function(v){if(service.getController(v.id)===undefined)service.addController(new MonsterController(v));};
 this.Update=function(){for(const item of service.controllers){const c=item.obj;if(!c.announced){c.announced=true;service.announceController(c);}}};
}
class MonsterController{constructor(v){this.id=v.id;this.name=v.name;this.light=v.light;this.announced=false;}}
let lastRenderProbe=0,lastRgbAttempt=0,lastRgb=null,lastEnabled=false;
function enabled(v){return v===true||v===1||v==='1'||v==='true';}
function validRgb(v){return Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=255);}
export function Initialize(){
 device.setName(controller.name);
 // Remove previous placeholder channel, if present, so canvas mapping is direct.
 try { device.removeChannel('Bar'); } catch(e) {}
 lastRenderProbe=0;lastRgbAttempt=0;lastRgb=null;lastEnabled=false;
 probe('initialize',controller.name);
}
export function Render(){
 const now=Date.now();
 if(now-lastRenderProbe>=5000){lastRenderProbe=now;probe('render',controller.name);}
 const on=enabled(typeof enableRgbTest==='undefined'?false:enableRgbTest);
 if(!on){lastEnabled=false;lastRgb=null;return;}
 if(lastEnabled && now-lastRgbAttempt<100)return;
 lastEnabled=true;
 lastRgbAttempt=now;
 const mode=typeof colorMode==='undefined'?'Forced':colorMode;
 let rgb=controller.light===1?[255,0,0]:[0,0,255];
 if(mode==='Canvas'){
  try{rgb=device.color(2,2);}catch(e){return;}
  if(!validRgb(rgb))return;
 }
 if(lastRgb&&rgb.every((v,i)=>v===lastRgb[i]))return;
 post(RGB_URL,{light:controller.light,rgb:rgb});
 lastRgb=rgb.slice();
}
export function Shutdown(){probe('shutdown',controller.name);}
