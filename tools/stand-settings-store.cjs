'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {validateSettings:validateImage,replaceDefaults:replaceImage}=require('./image-settings-store.cjs');
function readPlayer(source){
  const first=source.indexOf('const FONT_FACES='),last=source.indexOf('const INITIAL_TRACKS',first);
  const panel=source.indexOf("const PANEL_KEY='osnova-player-ring-kreator-panel-v1';");
  const keysAt=source.indexOf('const keys=[',panel),keysEnd=source.indexOf('];',keysAt);
  if(first<0||last<first||panel<0||keysAt<panel||keysEnd<keysAt)throw new Error('Не найдены настройки плеера.');
  const context=Object.create(null);
  vm.runInNewContext(source.slice(first,last)+'\nthis.values=DEFAULTS;this.schema=SCHEMA;',context,{timeout:100});
  const keys=vm.runInNewContext('('+source.slice(keysAt+'const keys='.length,keysEnd+1)+')',Object.create(null),{timeout:100});
  if(!Array.isArray(keys)||new Set(keys).size!==keys.length||keys.some(key=>typeof key!=='string'))throw new Error('Изменился набор настроек плеера.');
  const fields=new Map(context.schema.flatMap(group=>group.fields).map(field=>[field.key,field]));
  if(keys.some(key=>!Object.hasOwn(context.values,key)||!fields.has(key)))throw new Error('Не найдены параметры плеера.');
  return {keys,fields,allDefaults:context.values,defaults:Object.fromEntries(keys.map(key=>[key,context.values[key]]))};
}
function validatePlayer(input,spec){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==spec.keys.length||Object.keys(input).some(key=>!spec.keys.includes(key)))throw new Error('Неверный набор настроек плеера.');
  const result={};
  for(const key of spec.keys){
    const value=input[key],field=spec.fields.get(key);
    const valid=field.type==='range'?typeof value==='number'&&Number.isFinite(value)&&value>=field.min&&value<=field.max:
      field.type==='checkbox'?typeof value==='boolean':field.type==='select'&&field.options.some(option=>option.value===value);
    if(!valid)throw new Error('Неверное значение: '+key);
    result[key]=value;
  }
  return result;
}
function replacePlayer(source,input){
  const spec=readPlayer(source),values=validatePlayer(input,spec);
  const prefix='const DEFAULTS = Object.freeze(',start=source.indexOf(prefix)+prefix.length,end=source.indexOf(');',start);
  if(start<prefix.length||end<start)throw new Error('Не найден блок умолчаний плеера.');
  let raw=source.slice(start,end);
  for(const key of spec.keys){
    const pattern=new RegExp('\\b'+key+'\\s*:\\s*([^,\\r\\n}]+)','g');
    if([...raw.matchAll(pattern)].length!==1)throw new Error('Изменилась структура параметра '+key);
    raw=raw.replace(pattern,()=>key+':'+JSON.stringify(values[key]));
  }
  const updated=source.slice(0,start)+raw+source.slice(end),after=readPlayer(updated);
  for(const key of Object.keys(spec.allDefaults)){
    const expected=Object.hasOwn(values,key)?values[key]:spec.allDefaults[key];
    if(JSON.stringify(after.allDefaults[key])!==JSON.stringify(expected))throw new Error('Не удалось сохранить параметр '+key);
  }
  return {source:updated,defaults:values};
}
function createStandSettingsStore({files,imageFiles=[],backupDir}){
  const targets=[...files.map(file=>({file:path.resolve(file),player:true})),...imageFiles.map(file=>({file:path.resolve(file),player:false}))];
  if(!targets.length||!targets[0].player||new Set(targets.map(target=>target.file)).size!==targets.length)throw new Error('Неверные файлы настроек.');
  return {save(input){
    if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==2||!Object.hasOwn(input,'image')||!Object.hasOwn(input,'player'))throw new Error('Нужны настройки картинки и плеера.');
    const image=validateImage(input.image),id=Date.now()+'-'+Math.random().toString(16).slice(2);
    const changes=targets.map(target=>{
      const original=fs.readFileSync(target.file,'utf8');
      let updated=replaceImage(original,image),player=null;
      if(target.player){const result=replacePlayer(updated.source,input.player);updated={source:result.source,defaults:updated.defaults};player=result.defaults;}
      if(target.player){for(const script of updated.source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);}
      else new vm.Script(updated.source);
      return {...target,original,source:updated.source,image:updated.defaults,playerDefaults:player,temporary:target.file+'.settings-'+id+'.tmp'};
    });
    fs.mkdirSync(backupDir,{recursive:true});let committed=0;
    try{
      changes.forEach((change,index)=>{fs.writeFileSync(path.join(backupDir,id+'-'+index+'-'+path.basename(change.file)),change.original,{flag:'wx'});fs.writeFileSync(change.temporary,change.source,{flag:'wx'});});
      for(const change of changes){fs.renameSync(change.temporary,change.file);committed++;}
    }catch(error){
      for(let i=0;i<committed;i++){const change=changes[i];fs.writeFileSync(change.temporary,change.original);fs.renameSync(change.temporary,change.file);}
      throw error;
    }finally{for(const change of changes)if(fs.existsSync(change.temporary))fs.unlinkSync(change.temporary);}
    return {image:changes[0].image,player:changes[0].playerDefaults};
  }};
}
module.exports={createStandSettingsStore,readPlayer,validatePlayer,replacePlayer};
