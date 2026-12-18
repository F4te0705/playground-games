import assert from 'node:assert/strict';import {mergeCatalog} from '../site/host.js';import {mockModel} from '../site/model.js';import fs from 'node:fs';
const g=JSON.parse(fs.readFileSync('site/games/scheme-b-demo/1.0.0/manifest.json'));const old=[{id:'old',name:'舊遊戲'}];assert.deepEqual(mergeCatalog(old,[g]),old);assert.equal(mergeCatalog(old,[g],{test:true}).length,2);assert.equal(mergeCatalog(old,[{...g,id:'old'}],{test:true}).length,1);assert.equal(mergeCatalog(old,[{...g,id:'../bad'}],{test:true}).length,1);assert.equal(mergeCatalog(old,[g,g],{test:true}).length,2);const m=mockModel();assert.equal(m.dispatch('hint'),20);assert.throws(()=>m.dispatch('hint'));assert.equal(m.dispatch('progress',3),3);assert.equal(m.dispatch('progress',1),3);assert.throws(()=>m.dispatch('score',101));assert.deepEqual(m.dispatch('score',90),[90]);assert.throws(()=>m.dispatch('score',99));console.log('12 checks passed');
import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'arcade-catalog-'));
try{
 for(const [version,testOnly] of [['1.0.0',false],['1.0.1',true],['1.0.2',true]]){
  const dir=path.join(tmp,'site/games/check-game',version);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({...g,id:'check-game',version,testOnly,category:'reaction'}));
  fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><title>test</title>');
  if(version==='1.0.0')fs.writeFileSync(path.join(dir,'cover.webp'),Buffer.from('fixture'));
 }
 execFileSync(process.execPath,[path.resolve('tools/build.mjs')],{cwd:tmp});
 const rows=JSON.parse(fs.readFileSync(path.join(tmp,'dist/catalog.json')));
 assert.deepEqual(rows.map(x=>[x.version,x.testOnly]),[['1.0.0',false],['1.0.2',true]]);
 assert.equal(rows[0].cover,'cover.webp');assert.equal(rows[1].cover,undefined);assert.ok(fs.existsSync(path.join(tmp,'dist/games/check-game/1.0.0/cover.webp')));
 console.log('Production version retained during staged updates and cover discovered only for its own version');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
