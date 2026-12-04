// One reusable media element; only an ended event advances the ordered queue.
export class DialoguePlayer {
 constructor(media,{onLine=()=>{},onDone=()=>{},onError=()=>{}}={}){
  this.media=media;this.onLine=onLine;this.onDone=onDone;this.onError=onError;
  this.queue=[];this.position=0;this.generation=0;
  media.addEventListener('ended',()=>{if(!this.queue.length)return;this.position++;if(this.position<this.queue.length)this.playCurrent();else{this.queue=[];this.onDone();}});
  media.addEventListener('error',()=>{if(this.queue.length)this.fail();});
 }
 start(lines){this.stop();this.queue=[...lines];this.position=0;if(this.queue.length)this.playCurrent();}
 stop(){this.generation++;this.queue=[];this.media.pause();this.media.removeAttribute('src');this.media.load();}
 fail(){this.queue=[];this.generation++;this.media.pause();this.onError();}
 playCurrent(){
  const line=this.queue[this.position],generation=++this.generation;
  this.media.src=line.src;this.onLine(line);
  const result=this.media.play();
  result?.catch(error=>{if(generation!==this.generation)return;
   // Browser gesture restrictions: the user can retry through a chapter listening button.
   if(error.name==='NotAllowedError')this.onError('녹음을 들으려면 이 장 녹음 듣기 또는 소리로 듣기를 눌러 주세요.');
   else this.fail();
  });
 }
}
