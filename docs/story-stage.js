import {DialoguePlayer} from './dialogue-player.js';
export function setupStory({beforePlay,isSR}){
 const $=s=>document.querySelector(s),panel=$('#gp-story'),media=$('#dialogue-audio');
 const lines=[...panel.querySelectorAll('.line[data-voice]')],chapters=[...panel.querySelectorAll('.g-act-ch')];
 const cast={'팔주령':'palju','조합식쌍두령':'maknae','간두령':'gandu','쌍두령 하나':'twin-one','쌍두령 둘':'twin-two'};
 let index=0;
 const stage=document.createElement('div');stage.className='story-player';stage.innerHTML=`
 <div class="story-toolbar"><label for="story-chapter" class="vh">대화 장 선택</label><select id="story-chapter"></select><span id="story-count"></span></div>
 <div class="story-scene"><img class="story-background" src="assets/dialogue-cast/museum.webp" alt="문을 닫은 밤의 박물관 전시실"><img id="story-example" hidden alt=""><img id="story-character" alt=""></div>
 <div class="story-speech" tabindex="0" aria-label="현재 대사"><strong id="story-speaker"></strong><p id="story-text"></p></div>
 <div class="story-controls" role="group" aria-label="대화 재생"><button id="story-prev" aria-label="이전 대사">이전</button><button id="story-play">재생</button><button id="story-next" aria-label="다음 대사">다음</button></div>`;
 panel.insertBefore(stage,panel.querySelector('.g-script'));
 const transcript=document.createElement('details');transcript.className='story-transcript';transcript.innerHTML='<summary>전체 대본 읽기</summary>';panel.append(transcript);transcript.append(panel.querySelector('.g-script'));
 chapters.forEach((ch,i)=>{const option=document.createElement('option');option.value=i;option.textContent=ch.querySelector('h4').textContent;$('#story-chapter').append(option);});
 function sync(){const playing=!media.paused&&!media.ended;$('#story-play').textContent=playing?'일시정지':'재생';$('#story-play').setAttribute('aria-label',playing?'대화 일시정지':'현재 대사부터 연속 재생');stage.classList.toggle('is-playing',playing);}
 function render(i){index=Math.max(0,Math.min(lines.length-1,i));const line=lines[index],name=line.querySelector('b').textContent.replace(/:$/,'');
  $('#story-speaker').textContent=name;$('#story-text').textContent=line.textContent.slice(line.querySelector('b').textContent.length).trim();
  $('#story-character').src=`assets/dialogue-cast/${cast[name]}.webp`;$('#story-character').alt=`${name} 캐릭터`;
  $('#story-count').textContent=`${index+1} / ${lines.length}`;$('#story-chapter').value=chapters.indexOf(line.closest('.g-act-ch'));
  let image=null;for(let el=line.previousElementSibling;el;el=el.previousElementSibling){if(el.matches('figure')){image=el.querySelector('img');break;}}
  const example=$('#story-example');example.hidden=!image;$('#story-character').hidden=false;stage.dataset.side=['palju','twin-two'].includes(cast[name])?'right':'left';stage.classList.toggle('has-example',!!image);if(image){example.src=image.getAttribute('src');example.alt=image.alt;}
  $('#story-prev').disabled=index===0;$('#story-next').disabled=index===lines.length-1;
  panel.querySelectorAll('.reading').forEach(el=>el.classList.remove('reading'));line.classList.add('reading');
 }
 const player=new DialoguePlayer(media,{
  onLine({element}){render(lines.indexOf(element));},
  onDone(){sync();$('#dialogue-status').textContent='선택한 대화를 모두 들었습니다.';},
  onError(message){sync();$('#dialogue-status').textContent=message||'녹음을 불러오지 못했습니다. 재생을 눌러 다시 시도해 주세요.';}
 });
 function start(scope){beforePlay();const selected=scope?[...scope.querySelectorAll('.line[data-voice]')]:lines.slice(index);player.start(selected.map(element=>({element,src:`audio/dialogue/line-${element.dataset.voice}.mp3`})) );}
 function stop(){player.stop();sync();}
 $('#story-play').addEventListener('click',()=>{if(!media.paused){media.pause();sync();}else if(player.queue.length&&!media.ended){beforePlay();media.play().catch(()=>{$('#dialogue-status').textContent='재생을 다시 눌러 주세요.';});}else start();});
 function move(delta){const playing=!media.paused;stop();render(index+delta);if(playing)start();}
 $('#story-prev').addEventListener('click',()=>move(-1));$('#story-next').addEventListener('click',()=>move(1));
 $('#story-chapter').addEventListener('change',e=>{const playing=!media.paused;stop();render(lines.indexOf(chapters[Number(e.target.value)].querySelector('.line')));if(playing)start();});
 media.addEventListener('play',sync);media.addEventListener('pause',sync);media.addEventListener('ended',sync);
 render(0);sync();return {start,stop};
}
