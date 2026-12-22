import {createChat} from '../server/chat.mjs';
import assert from 'node:assert/strict';
const db=new Map(),people=['a','b','c'].map(id=>({id,name:id,connected:id!='c',status:id==='c'?'offline':'working'}));
const make=()=>createChat({clock:Date.now,fail:(n,m)=>{throw Error(m)},liveOverview:()=>people,store:async(op,p)=>{if(op==='live:roster')return {rows:people};if(op==='settings:get')return {setting:{value:db.get(p.key)}};assert(p.value.length<=1000);db.set(p.key,p.value)}});
const chat=make();
await assert.rejects(chat('a',{action:'sync',id:'b'}));
await assert.rejects(chat(null,{action:'send',ids:['c'],text:'test'}));
await Promise.all(Array.from({length:25},(_,i)=>chat('c',{action:'send',text:String(i)})));
assert.deepEqual((await make()('c',{action:'sync'})).messages.map(m=>m.n),Array.from({length:20},(_,i)=>i+6));

await chat(null,{action:'send',id:'a',text:'Private'});
assert.equal((await chat('b',{action:'sync'})).messages.length,0);
await chat('a',{action:'ack',n:1,seen:true});
assert.deepEqual((await chat(null,{action:'sync',id:'a'})).other,[1,1]);
await chat(null,{action:'send',ids:['a','b'],text:'Class'});
assert.equal((await chat('b',{action:'sync'})).messages[0].announcement,true);
await chat('b',{action:'send',text:'Reply'});
assert.ok((await chat(null,{action:'sync',id:'a'})).unread.includes('b'));
console.log('Chat checks passed');
