const $=id=>document.getElementById(id); let wi=0, selected=null, flipped=false,pulled=false;
const esc=s=>String(s??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const art=r=>`<div class="art">${r.albums.map(a=>`<div class="arttile" style="background:${esc(a.color)}"><div class="artfallback"><b>${esc(a.title)}</b><span>${esc(a.artist)}</span><small>Cover unavailable</small></div><img src="${esc(a.cover)}" data-album="${a.appleId||0}" data-remote="${esc(a.remoteCover||'')}" alt="${esc(a.title)} album artwork" onerror="coverError(this)"></div>`).join('')}</div>`;
const coverRequests=new Map();
function coverError(img){img.style.visibility='hidden';if(img.dataset.remote&&!img.dataset.remoteTried){img.dataset.remoteTried='1';img.onload=()=>img.style.visibility='visible';img.src=img.dataset.remote;return;}const id=Number(img.dataset.album);if(!id||img.dataset.retried)return;img.dataset.retried='1';if(!coverRequests.has(id)){coverRequests.set(id,new Promise(resolve=>{const cb='rorCover'+id;const tag=document.createElement('script');let done=false;const finish=url=>{if(done)return;done=true;resolve(url);tag.remove();delete window[cb];};window[cb]=data=>{const match=data.results?.find(x=>Number(x.collectionId)===id&&x.artworkUrl100);finish(match?.artworkUrl100?.replace('100x100bb','600x600bb')||'');};tag.onerror=()=>finish('');tag.src='https://itunes.apple.com/lookup?id='+id+'&country=us&callback='+cb;document.head.append(tag);setTimeout(()=>finish(''),9000);}));}coverRequests.get(id).then(url=>{if(url){img.onload=()=>img.style.visibility='visible';img.src=url;}});}
const runNo=r=>String(r.id).padStart(2,'0');
function drawWeek(){let w=weeks[wi];$('week').textContent='WEEK '+String(w.number).padStart(2,'0');$('weekTitle').textContent=w.range+' · '+w.title;$('prev').disabled=wi===0;$('next').disabled=wi===weeks.length-1;$('shelves').innerHTML='';$('runlist').innerHTML='';$('hint').textContent=w.runs.length?`${w.runs.length} runs · ${w.total} miles · Pick a record from the crate.`:'No runs added to this week yet.'; if(!w.runs.length){$('shelves').innerHTML='<div class="empty">A blank track.</div>';return;}const demo=w.runs.length===1&&w.runs[0].prototype;const slots=demo?Array(5).fill(w.runs[0]):w.runs; if(demo)$('hint').textContent='Select the front record · Four repeated sleeves are layout placeholders.';slots.forEach((r,i)=>{const filler=demo&&i<4;let b=document.createElement(filler?'div':'button');b.className='mini'+(filler?' placeholder':'');const t=slots.length===1?1:1-i/(slots.length-1);b.style.zIndex=String(slots.length-i);b.style.setProperty('--x',`${21.7+t*13.9}%`);b.style.setProperty('--y',`${17.3+t*13.2}%`);b.innerHTML=art(r);if(filler){b.setAttribute('aria-hidden','true')}else{b.setAttribute('aria-label',`Open run ${runNo(r)}, ${r.date}, ${r.albums[0].artist}`);b.onclick=()=>openRun(r);} $('shelves').append(b);});w.runs.forEach(r=>{let t=document.createElement('button');t.textContent=`${r.date} · ${r.albums[0].artist}`;t.title=r.albums[0].title;t.onclick=()=>openRun(r);$('runlist').append(t);});}
$('prev').onclick=()=>{if(wi>0){wi--;drawWeek();}};$('next').onclick=()=>{if(wi<weeks.length-1){wi++;drawWeek();}};
function mood(v,label){if(v==null)return `<div class="mood">${label}<br>Not recorded</div>`;let n=Math.max(1,Math.min(5,Math.round(v)));return `<div class="mood">${label}<img src="assets/mood-${n}.png" alt="Mood illustration ${n} of 5"><strong>${esc(v)}/5</strong></div>`;}
function openRun(r){
 selected=r;flipped=false;pulled=false;
 $('runHeader').textContent=`WEEK ${weeks[wi].number} / RUN ${runNo(r)} / ${r.date} / EXPERIENCE DATA`;
 $('cover').innerHTML=art(r);$('back').style.setProperty('--album',r.albums[0]?.color||'#46583d');
 $('back').innerHTML=`<div class="back-top"><span>RUN ${runNo(r)}</span><span>${esc(r.date)}</span></div><h3 class="journal-title">The run.</h3><div class="journal-stats">${esc(r.distance)} MI <span>·</span> ${esc(r.duration)} <span>·</span> ${esc(r.pace)}/MI</div><div class="journal-album">${r.albums.map(a=>`${esc(a.title)} — ${esc(a.artist)}`).join(' / ')}</div><p class="journal-story">${esc(r.journal)}</p><div class="journal-moods">${mood(r.moodBefore,'BEFORE')}<span aria-hidden="true" class="mood-arrow">→</span>${mood(r.moodAfter,'AFTER')}</div><div class="journal-note"><div class="journal-kicker">LINER NOTE</div><p>${esc(r.linerNote)}</p></div>`;
 drawDisc(r);sync();$('detail').showModal();
}
function drawDisc(r){
 const count=Math.ceil(r.distance), color=r.albums[0].color; const grooveColor=`color-mix(in srgb, ${color} 65%, #f5e9ce)`;
 let rings='',moods='';
 for(let i=0;i<count;i++){
  const fraction=Math.min(1,r.distance-i),rad=34-(i+.5)*15/Math.max(1,count);
  const text=`${fraction<1?'Final '+Number(fraction.toFixed(2))+' mile':'Mile '+(i+1)} · ${r.splits[i]||'Not recorded'}`;
  rings+=`<circle class="groove" tabindex="0" role="button" aria-label="${esc(text)}" data-info="${esc(text)}" cx="50" cy="50" r="${rad}" fill="none" stroke="${grooveColor}" stroke-opacity=".95" stroke-width="${Math.min(1.2,9/Math.max(1,count))}" ${fraction<1?'pathLength="100" stroke-dasharray="'+fraction*100+' '+(1-fraction)*100+'"':''}><title>${esc(text)}</title></circle>`;
 }
 // Two independent 5-part mood scales, not a continuous time series.
 function arc(a,b,rad){const point=angle=>[50+rad*Math.cos(angle*Math.PI/180),50+rad*Math.sin(angle*Math.PI/180)];const p=point(a),q=point(b);return `M ${p[0]} ${p[1]} A ${rad} ${rad} 0 0 1 ${q[0]} ${q[1]}`;}
 for(const [label,value,base] of [['Before',r.moodBefore,200],['After',r.moodAfter,20]]){
  let paths='';for(let i=0;i<5;i++){const a=base+i*28,b=a+22,f=Math.max(0,Math.min(1,value-i));paths+=`<path d="${arc(a,b,42)}" fill="none" stroke="#ffffff" stroke-opacity=".20" stroke-width="3.5" stroke-linecap="round"/>`;if(f>0)paths+=`<path d="${arc(a,a+(b-a)*f,42)}" fill="none" stroke="#efd49a" stroke-width="3.5" stroke-linecap="round"/>`;}
  const info=`${label} the run · mood ${value}/5`;
  moods+=`<g class="mood-arc" tabindex="0" role="button" aria-label="${esc(info)}" data-info="${esc(info)}"><title>${esc(info)}</title>${paths}</g>`;
 }
 $('disc').style.setProperty('--record-color',color); $('legend').style.setProperty('--key-color',grooveColor);
 $('disc').innerHTML=`<img src="assets/vinyl.png" alt="Hand-drawn vinyl record"><svg viewBox="0 0 100 100" aria-label="Mileage grooves and before and after mood scales"><circle cx="50" cy="50" r="36.5" fill="none" stroke="#ffffff" stroke-opacity=".10" stroke-width=".25"/>${rings}${moods}<text x="50" y="15" text-anchor="middle" class="arc-caption">BEFORE ${esc(r.moodBefore)}/5</text><text x="50" y="87" text-anchor="middle" class="arc-caption">AFTER ${esc(r.moodAfter)}/5</text></svg><div class="center label-tint" aria-hidden="true"></div><div class="centertext"><span>RUN ${runNo(r)}</span><small>${esc(r.distance)} MI</small></div>`;
 $('disc').querySelectorAll('[data-info]').forEach(g=>{const show=()=>{$('grooveInfo').textContent=g.dataset.info};['pointerenter','click','focus'].forEach(ev=>g.addEventListener(ev,show));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}})});
 $('grooveInfo').textContent=`Mood ${r.moodBefore}/5 → ${r.moodAfter}/5 · ${r.distance} miles`;
}
function sync(){
 $('sleeve').classList.toggle('flipped',flipped);$('recordstage').classList.toggle('pulled',pulled);
 $('disc').inert=!pulled;$('disc').setAttribute('aria-hidden',String(!pulled));
 $('flip').textContent=flipped?'Show album cover ↻':'Flip sleeve ↻';$('pull').textContent=pulled?'Slide vinyl back ←':'Pull out vinyl →';$('legend').hidden=!pulled;
}
$('flip').onclick=()=>{flipped=!flipped;sync()};$('pull').onclick=()=>{pulled=!pulled;sync()};$('close').onclick=()=>$('detail').close();$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});drawWeek();

for(const [button,dialog] of [['guideOpen','guideDialog'],['aboutOpen','aboutDialog']]) { $(button).onclick=()=>$(dialog).showModal(); $(dialog).addEventListener('click',e=>{if(e.target===$(dialog))$(dialog).close()}); }
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
