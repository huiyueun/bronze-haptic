import test from 'node:test';
import assert from 'node:assert/strict';
import {DialoguePlayer} from '../docs/dialogue-player.js';
class Media extends EventTarget{
 src='';played=[];pause(){}load(){}removeAttribute(){this.src='';}
 play(){this.played.push(this.src);return Promise.resolve();}
 end(){this.dispatchEvent(new Event('ended'));}
}
test('42 dialogue recordings play in order and finish once',()=>{
 const media=new Media();let done=0;const p=new DialoguePlayer(media,{onDone:()=>done++});
 const lines=Array.from({length:42},(_,i)=>({src:`line-${String(i+1).padStart(2,'0')}.mp3`}));
 p.start(lines);for(let i=0;i<42;i++)media.end();
 assert.deepEqual(media.played,lines.map(l=>l.src));assert.equal(done,1);
 media.end();assert.equal(done,1);
});
test('stopping or replacing a chapter cancels the previous queue',()=>{
 const m=new Media(),p=new DialoguePlayer(m);
 p.start([{src:'one'},{src:'two'}]);p.stop();m.end();assert.deepEqual(m.played,['one']);
 p.start([{src:'chapter-a'},{src:'chapter-b'}]);m.end();assert.deepEqual(m.played,['one','chapter-a','chapter-b']);
});
test('play rejection from a cancelled run cannot stop a new chapter',async()=>{
 const m=new Media();let reject;let errors=0;
 m.play=()=>new Promise((_,r)=>{reject=r;});const p=new DialoguePlayer(m,{onError:()=>errors++});
 p.start([{src:'old'}]);const oldReject=reject;
 p.start([{src:'new'}]);oldReject(new Error('cancelled'));await Promise.resolve();
 assert.equal(errors,0);assert.equal(p.queue[0].src,'new');
});
test('media failure stops the queue instead of silently skipping a line',()=>{
 const m=new Media();let errors=0;const p=new DialoguePlayer(m,{onError:()=>errors++});
 p.start([{src:'one'},{src:'two'}]);m.dispatchEvent(new Event('error'));m.end();
 assert.equal(errors,1);assert.deepEqual(m.played,['one']);
});
