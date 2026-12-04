'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const marker="const STORAGE_KEY='player-color-depth-image-v1';";
const ranges={scale:[20,400],opacity:[0,100],cornerRadius:[0,50],edgeSoftness:[0,30],depth:[0,800],cloudThickness:[0,800],density:[80,640],pointSize:[.5,8],particleGlow:[0,100],sphere:[0,100],yaw:[-180,180],pitch:[-70,70],turns:[0,12],spin3D:[0,70],rotationLag:[0,4000],parallax:[0,35],parallaxMs:[0,2000],cursorStrength:[0,300],cursorRadius:[0,600],cursorReturn:[0,2000],sound:[0,300],transition:[0,2400]};
const choices={mode:['audio','flat','volume'],backgroundVersion:['v1','v2','v3']};
ranges.pointRayLength=[0,600];
ranges.rayBrightness=[0,500];
ranges.rayWidth=[0,12];
ranges.pointAttackMs=[0,2000];
ranges.pointReleaseMs=[0,4000];
ranges.breathStrength=[0,1000];
ranges.breathSpeed=[0,5];
ranges.breathRadius=[0,800];
ranges.particleGlowRadius=[0,20];
ranges.idleStrength=[0,80];
ranges.idleSpeed=[0,5];
for(const color of ['Red','Orange','Yellow','Green','Cyan','Blue','Violet','Neutral']){
  choices['music'+color+'Band']=['off','all','0','1','2','3','4','5','6','7'];
  ranges['music'+color+'Gain']=[0,300];
}
const keys=['imageVisible','playerVisible',...Object.keys(choices),...Object.keys(ranges)];
function validateSettings(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==keys.length||Object.keys(input).some(key=>!keys.includes(key)))throw new Error('Неверный набор настроек.');
  const result={};
  for(const key of keys){
    const value=input[key];
    if(key==='imageVisible'||key==='playerVisible'){
      if(typeof value!=='boolean')throw new Error('Неверное значение: '+key);
    }else if(choices[key]){
      if(!choices[key].includes(value))throw new Error('Неверное значение: '+key);
    }else{
      const [min,max]=ranges[key];
      if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new Error('Неверное значение: '+key);
    }
    result[key]=value;
  }
  return result;
}
function replaceDefaults(source,settings){
  const storageAt=source.indexOf(marker);
  if(storageAt<0||source.indexOf(marker,storageAt+marker.length)!==-1)throw new Error('Не найден блок настроек картинки.');
  const prefix='const DEFAULTS = Object.freeze(';
  const start=source.lastIndexOf(prefix,storageAt),end=source.indexOf(');',start)+2;
  if(start<0||end<=start||end>storageAt||source.slice(end,storageAt).trim()!=='')throw new Error('Изменилась структура блока настроек.');
  const oldDefaults=vm.runInNewContext('('+source.slice(start+prefix.length,end-2)+')',Object.create(null),{timeout:100});
  validateSettings(oldDefaults);
  const ordered=Object.fromEntries(Object.keys(oldDefaults).map(key=>[key,settings[key]]));
  const declaration=prefix+'{\n'+Object.entries(ordered).map(([key,value])=>'    '+JSON.stringify(key)+': '+JSON.stringify(value)).join(',\n')+'\n  });';
  return {source:source.slice(0,start)+declaration+source.slice(end),defaults:ordered};
}
function createImageSettingsStore({files,backupDir}){
  const targets=files.map(file=>path.resolve(file));
  if(new Set(targets).size!==targets.length)throw new Error('Повторяющиеся файлы настроек.');
  return {
    save(input){
      const settings=validateSettings(input);
      const id=Date.now()+'-'+Math.random().toString(16).slice(2);
      const changes=targets.map(file=>{
        const original=fs.readFileSync(file,'utf8');
        return {file,original,...replaceDefaults(original,settings),temporary:file+'.settings-'+id+'.tmp'};
      });
      fs.mkdirSync(backupDir,{recursive:true});
      let committed=0;
      try{
        changes.forEach((change,index)=>{
          fs.writeFileSync(path.join(backupDir,id+'-'+index+'-'+path.basename(change.file)),change.original,{flag:'wx'});
          fs.writeFileSync(change.temporary,change.source,{flag:'wx'});
        });
        for(const change of changes){fs.renameSync(change.temporary,change.file);committed++;}
      }catch(error){
        for(let i=0;i<committed;i++){
          const change=changes[i];
          fs.writeFileSync(change.temporary,change.original);fs.renameSync(change.temporary,change.file);
        }
        throw error;
      }finally{
        for(const change of changes)if(fs.existsSync(change.temporary))fs.unlinkSync(change.temporary);
      }
      return changes[0].defaults;
    }
  };
}
module.exports={createImageSettingsStore,validateSettings,replaceDefaults};
