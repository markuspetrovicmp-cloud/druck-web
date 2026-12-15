'use strict';
const KEY='marpet-druck-readings-v1';
const $=s=>document.querySelector(s);
let screen=$('#screen');
const homeScreen=$('#screen'),sheet=$('#sheet'),sheetContent=$('#sheet-content'),sheetHandle=$('#sheet-handle');
let page='home', days=30;
function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(validRecord).sort((a,b)=>b.time-a.time):[]}catch{return []}}
function validRecord(r){return r&&Number.isFinite(r.time)&&Number.isInteger(r.sys)&&r.sys>=60&&r.sys<=260&&Number.isInteger(r.dia)&&r.dia>=30&&r.dia<=160&&Number.isInteger(r.pulse)&&r.pulse>=30&&r.pulse<=220&&typeof r.sport==='boolean'&&typeof r.note==='string'}
function persist(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch{alert('Speichern fehlgeschlagen. Bitte freien Speicher prüfen und ein Backup anlegen.');return false}}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmt(t){return new Intl.DateTimeFormat('de-AT',{dateStyle:'medium',timeStyle:'short'}).format(t)}
function tile(color,title,value,detail,action,full=false){return `<button class="tile ${color} ${full?'full':'half'}" data-go="${action}"><span class="heading">${title}</span><span class="number ${full?'':'small-number'}">${value}</span><span class="detail">${detail}</span></button>`}
function closeSheet(){
  page='home';sheet.classList.add('hidden');sheet.style.transform='';sheet.style.transition='';
  homeScreen.removeAttribute('aria-hidden');homeScreen.inert=false;
  document.body.classList.remove('sheet-open');screen=homeScreen;
  renderHome();bindNavigation();
}
function bindNavigation(){screen.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>go(el.dataset.go))}
function go(next){
  if(next==='home'){closeSheet();return}
  page=next;screen=sheetContent;sheetContent.scrollTop=0;
  const bottom=$('header').getBoundingClientRect().bottom;
  sheet.style.top=`${Math.ceil(bottom+6)}px`;
  sheet.style.transform='';sheet.style.transition='';
  sheet.classList.remove('hidden');homeScreen.setAttribute('aria-hidden','true');homeScreen.inert=true;
  document.body.classList.add('sheet-open');render();
}
function render(){
  $('#top-action').onclick=()=>go('new');$('#logo').onclick=()=>closeSheet();
  $('#top-action').classList.remove('hidden');$('#back').classList.add('hidden');
  if(page==='home'){screen=homeScreen;renderHome()}
  if(page==='new')renderNew();if(page==='history')renderHistory();
  if(page==='list')renderList();if(page==='settings')renderSettings();if(page==='report')renderReport();
  bindNavigation();
}
let startY=null,dragging=false,suppressClick=false;
sheetHandle.addEventListener('pointerdown',e=>{startY=e.clientY;dragging=true;sheetHandle.setPointerCapture(e.pointerId);sheet.style.transition='none'});
sheetHandle.addEventListener('pointermove',e=>{if(!dragging)return;const d=Math.max(0,e.clientY-startY);sheet.style.transform=`translateY(${d}px)`});
sheetHandle.addEventListener('pointerup',e=>{if(!dragging)return;dragging=false;const d=e.clientY-startY;if(d>85){suppressClick=true;closeSheet()}else if(d>12){suppressClick=true;sheet.style.transition='transform .2s ease';sheet.style.transform='translateY(0)'}});
sheetHandle.addEventListener('pointercancel',()=>{dragging=false;sheet.style.transform='translateY(0)'});
sheetHandle.addEventListener('click',()=>{if(suppressClick){suppressClick=false;return}if(!dragging)closeSheet()});
sheetHandle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();closeSheet()}});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&page!=='home')closeSheet()});
window.addEventListener('resize',()=>{if(page!=='home')sheet.style.top=`${Math.ceil($('header').getBoundingClientRect().bottom+6)}px`});
function renderHome(){const a=read(),cut=Date.now()-30*86400000,r=a.filter(x=>x.time>=cut),last=a[0],avg=k=>Math.round(r.reduce((s,x)=>s+x[k],0)/r.length);screen.innerHTML=`<div class="grid">${tile('rust','30-TAGE-DURCHSCHNITT',r.length?`${avg('sys')} / ${avg('dia')}`:'– / –',`mmHg · ${r.length} Messungen`,'history',true)}${tile('teal','LETZTE MESSUNG',last?`${last.sys}/${last.dia}`:'– / –',last?fmt(last.time):'Noch keine Messung','list')}${tile('turquoise','PULS',last?String(last.pulse):'–',last?'bpm · letzte Messung':'Noch kein Wert','list')}${tile('clay','VERLAUF','↗','7 · 30 · 90 Tage','history')}${tile('forest','ALLE MESSUNGEN',String(a.length),'Einträge ansehen','list')}</div><div style="margin-top:16px;display:grid;gap:12px"><button class="primary" data-go="report">ARZTBERICHT · PDF EXPORTIEREN</button><button class="secondary" data-go="settings" style="width:100%">⚙ BACKUP & EINSTELLUNGEN</button></div>`}
function renderNew(){screen.innerHTML=`<h1 class="page-title">NEUE MESSUNG</h1><form id="measure" class="panel form"><div class="photo-capture"><label class="photo-button" for="photo-input">📷 FOTO VOM MESSGERÄT</label><input id="photo-input" type="file" accept="image/*" capture="environment" aria-label="Blutdruckmessgerät fotografieren"><p class="hint">Display möglichst gerade und ohne Spiegelung fotografieren. Erkennung benötigt beim ersten Mal Internet.</p><p id="photo-status" class="photo-status" role="status" aria-live="polite"></p><details id="photo-details" class="hidden"><summary>Erkannten Text ansehen</summary><pre id="photo-text"></pre></details></div><div class="field"><label for="sys">Systolisch (mmHg)</label><input id="sys" type="number" inputmode="numeric" min="60" max="260" required></div><div class="field"><label for="dia">Diastolisch (mmHg)</label><input id="dia" type="number" inputmode="numeric" min="30" max="160" required></div><div class="field"><label for="pulse">Puls (bpm)</label><input id="pulse" type="number" inputmode="numeric" min="30" max="220" required></div><label class="row"><span>Heute Sport gemacht?</span><input id="sport" type="checkbox" style="width:22px;height:22px"></label><div class="field"><label for="note">Notiz (optional)</label><textarea id="note" rows="3" maxlength="1000"></textarea></div><button class="primary" type="submit">MESSUNG SPEICHERN</button></form>`;$('#photo-input').addEventListener('change',handlePhoto);$('#measure').onsubmit=e=>{e.preventDefault();const r={time:Date.now(),sys:Number($('#sys').value),dia:Number($('#dia').value),pulse:Number($('#pulse').value),sport:$('#sport').checked,note:$('#note').value};if(!validRecord(r)){alert('Bitte gültige Werte eingeben.');return}if(persist([r,...read()]))go('home')}}
function renderList(){const a=read();screen.innerHTML=`<h1 class="page-title">ALLE MESSUNGEN</h1>${a.length?a.map((r,i)=>`<div class="panel entry"><div><div class="muted">${fmt(r.time)}</div><strong>${r.sys}/${r.dia} mmHg</strong><div>Puls ${r.pulse} bpm</div>${r.sport?'<div class="muted">Sport am Messtag</div>':''}${r.note?`<p>${escapeHtml(r.note)}</p>`:''}</div><button class="danger" data-delete="${i}">Löschen</button></div>`).join(''):'<div class="empty">Noch keine Messungen gespeichert.</div>'}`;screen.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.delete);if(confirm('Diese Messung wirklich löschen?')){const copy=read();copy.splice(i,1);if(persist(copy))renderList()}})}
function renderHistory(){const a=read().filter(r=>r.time>=Date.now()-days*86400000).reverse();screen.innerHTML=`<h1 class="page-title">VERLAUF</h1><div class="chips">${[7,30,90].map(d=>`<button class="chip ${days===d?'selected':''}" data-days="${d}">${d} Tage</button>`).join('')}</div>${chartPanel('SYSTOLISCH',a,'sys',135,100,170,'rust')}${chartPanel('DIASTOLISCH',a,'dia',85,55,110,'teal')}<p class="hint">Die Referenzlinien (135/85 mmHg) beziehen sich auf den durchschnittlichen Heimblutdruck und dienen nicht zur Bewertung einzelner Messungen.</p>`;screen.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{days=Number(b.dataset.days);renderHistory()});drawChart('sys',a,135,100,170);drawChart('dia',a,85,55,110)}
function chartPanel(title,a,key,threshold,min,max,color){return `<section class="tile ${color}" style="margin-bottom:14px"><div class="heading">${title}</div><canvas class="chart" id="chart-${key}" aria-label="Diagramm ${title}"></canvas><div class="detail">Referenzlinie: ${threshold} mmHg · ${a.length} Messungen</div></section>`}
function drawChart(key,a,threshold,min,max){const canvas=$('#chart-'+key),width=canvas.clientWidth,height=185,dpr=window.devicePixelRatio||1;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);const c=canvas.getContext('2d');c.scale(dpr,dpr);const pad=12,y=v=>height-pad-(Math.max(min,Math.min(max,v))-min)/(max-min)*(height-2*pad);c.strokeStyle='#ffb0a0';c.lineWidth=2;c.beginPath();c.moveTo(pad,y(threshold));c.lineTo(width-pad,y(threshold));c.stroke();if(!a.length){c.fillStyle='#fff8e7';c.font='13px sans-serif';c.fillText('Noch keine Messungen',18,35);return}c.strokeStyle='#fff8e7';c.fillStyle='#fff8e7';c.lineWidth=3;c.beginPath();a.forEach((r,i)=>{const x=a.length===1?width/2:pad+i*(width-2*pad)/(a.length-1);if(i===0)c.moveTo(x,y(r[key]));else c.lineTo(x,y(r[key]))});c.stroke();a.forEach((r,i)=>{const x=a.length===1?width/2:pad+i*(width-2*pad)/(a.length-1);c.beginPath();c.arc(x,y(r[key]),3,0,Math.PI*2);c.fill()})}
function renderSettings(){screen.innerHTML=`<h1 class="page-title">BACKUP</h1><div class="panel backup"><p class="hint">Deine Werte bleiben ausschließlich in diesem Browser auf diesem Gerät. Löscht du Browserdaten oder wechselst du das Gerät, können sie verloren gehen. Sichere sie deshalb regelmäßig.</p><button class="primary" id="export">JSON-BACKUP HERUNTERLADEN</button><div class="field"><label for="import">JSON-BACKUP WIEDERHERSTELLEN</label><input id="import" type="file" accept=".json,application/json"></div><p class="muted">Import ersetzt alle aktuell gespeicherten Messungen. Bitte vorher ein Backup exportieren.</p></div>`;$('#export').onclick=()=>{const data=JSON.stringify({app:'druck.',version:1,exportedAt:new Date().toISOString(),readings:read()},null,2),url=URL.createObjectURL(new Blob([data],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='druck-backup-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('#import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const obj=JSON.parse(await file.text());if(obj.app!=='druck.'||obj.version!==1||!Array.isArray(obj.readings)||!obj.readings.every(validRecord))throw Error('invalid');if(confirm(`Alle aktuellen Messungen durch ${obj.readings.length} Backup-Einträge ersetzen?`)){if(persist(obj.readings))go('home')}}catch{alert('Ungültige oder nicht unterstützte Backup-Datei.')}}}

// Foto-OCR: Bild wird lokal im Browser ausgewertet; keine Übermittlung an einen OCR-Dienst.
// Die Tesseract-Bibliothek und Sprachdatei werden beim ersten Einsatz aus dem Netz geladen.
let ocrLoader=null;
function loadOCR(){
  if(window.Tesseract)return Promise.resolve();
  if(ocrLoader)return ocrLoader;
  ocrLoader=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    script.onload=()=>window.Tesseract?resolve():reject(new Error('OCR-Bibliothek nicht verfügbar'));
    script.onerror=()=>reject(new Error('OCR-Bibliothek konnte nicht geladen werden'));
    document.head.appendChild(script);
  }).catch(err=>{ocrLoader=null;throw err});
  return ocrLoader;
}
function extractBP(text){
  const lines=text.toUpperCase().replace(/[|]/g,'1').split(/\n/).map(x=>x.trim()).filter(Boolean);
  const numbers=lines.flatMap(line=>(line.match(/\b\d{2,3}\b/g)||[]).map(Number));
  const pick=(rx,lo,hi)=>{
    for(let i=0;i<lines.length;i++){
      if(!rx.test(lines[i]))continue;
      const here=(lines[i].match(/\b\d{2,3}\b/g)||[]).map(Number).find(n=>n>=lo&&n<=hi);
      if(here!==undefined)return here;
      if(i+1<lines.length){const next=(lines[i+1].match(/\b\d{2,3}\b/g)||[]).map(Number).find(n=>n>=lo&&n<=hi);if(next!==undefined)return next;}
    }
    return null;
  };
  let sys=pick(/\bSYS\b|SYSTOL/,60,260),dia=pick(/\bDIA\b|DIASTOL/,30,160),pulse=pick(/\bPUL\b|PULSE|\bPR\b|\bBPM\b|♥|❤/,30,220);
  // Ohne eindeutige Beschriftung nur bei exakt drei plausiblen Zahlen in Display-Reihenfolge übernehmen.
  if(sys===null&&dia===null&&pulse===null&&numbers.length===3){
    const [a,b,c]=numbers;
    if(a>=60&&a<=260&&b>=30&&b<=160&&c>=30&&c<=220&&a>b){sys=a;dia=b;pulse=c;}
  }
  if(sys!==null&&dia!==null&&sys<=dia){sys=null;dia=null;}
  return {sys,dia,pulse};
}
async function handlePhoto(event){
  const file=event.target.files?.[0];if(!file)return;
  const status=$('#photo-status'),details=$('#photo-details');
  if(!status)return;
  status.textContent='Foto wird ausgewertet …';details.classList.add('hidden');
  let worker;
  try{
    await loadOCR();
    status.textContent='Texterkennung läuft … (beim ersten Mal kann es länger dauern)';
    worker=await window.Tesseract.createWorker('eng',1,{logger:m=>{if(m.status==='recognizing text'&&document.contains(status))status.textContent=`Texterkennung: ${Math.round((m.progress||0)*100)} %`;}});
    const result=await worker.recognize(file);
    if(!document.contains(status))return;
    const raw=result.data.text||'';
    $('#photo-text').textContent=raw||'(kein Text erkannt)';details.classList.remove('hidden');
    const values=extractBP(raw);let filled=0;
    for(const key of ['sys','dia','pulse'])if(values[key]!==null){$('#'+key).value=String(values[key]);filled++;}
    status.textContent=filled===3?'3 Werte erkannt. Bitte alle Zahlen am Gerät vergleichen und erst dann speichern.':`${filled} von 3 Werten erkannt. Bitte fehlende oder falsche Zahlen selbst eintragen und alle Werte prüfen.`;
  }catch(err){if(document.contains(status))status.textContent='Fotoerkennung nicht verfügbar. Bitte Internetverbindung prüfen oder Werte manuell eingeben.';console.warn('OCR:',err);}
  finally{if(worker)await worker.terminate().catch(()=>{});event.target.value='';}
}


let reportDays=30;
function reportRows(d){const a=read();if(!d)return a;const cut=new Date();cut.setHours(0,0,0,0);cut.setDate(cut.getDate()-d+1);return a.filter(r=>r.time>=cut.getTime()&&r.time<=Date.now())}
function renderReport(){
 screen.innerHTML='<h1 class="page-title">ARZTBERICHT</h1><form id="report-form" class="panel form"><p class="hint">A4-PDF mit Kennzahlen, Diagrammen, Referenzvergleich der letzten 30 Messungen und vollständigem Messprotokoll.</p><div class="chips" style="flex-wrap:wrap">'+[7,30,90,0].map(d=>'<button type="button" class="chip '+(d===reportDays?'selected':'')+'" data-report-days="'+d+'">'+(d?d+' Tage':'Alle')+'</button>').join('')+'</div><strong id="report-count"></strong><div class="field"><label for="report-name">Name (optional)</label><input id="report-name" maxlength="90" autocomplete="name"></div><div class="field"><label for="report-birth">Geburtsdatum (optional)</label><input id="report-birth" maxlength="24" placeholder="TT.MM.JJJJ"></div><label class="row"><span>Notizen im Bericht anzeigen</span><input id="report-notes" type="checkbox" checked></label><button class="primary" id="report-download" type="submit">PDF HERUNTERLADEN</button><p class="hint" id="report-status" role="status">Die Datei wird lokal erstellt. Deine Messdaten bleiben unverändert.</p></form>';
 function refresh(){const a=reportRows(reportDays);$('#report-count').textContent=a.length+' Messungen im gewählten Zeitraum';$('#report-download').disabled=!a.length;screen.querySelectorAll('[data-report-days]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.reportDays)===reportDays))}
 screen.querySelectorAll('[data-report-days]').forEach(b=>b.onclick=()=>{reportDays=Number(b.dataset.reportDays);refresh()});refresh();
 $('#report-form').onsubmit=e=>{e.preventDefault();const rows=reportRows(reportDays);if(!rows.length)return;try{
 const blob=makeDoctorPDF(rows,{days:reportDays,name:$('#report-name').value.trim(),birth:$('#report-birth').value.trim(),notes:$('#report-notes').checked});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='druck-Arztbericht-'+new Date().toISOString().slice(0,10)+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);$('#report-status').textContent='PDF erstellt. Du findest sie in deinen Downloads.';
 }catch(err){console.error(err);$('#report-status').textContent='PDF konnte nicht erstellt werden. Bitte erneut versuchen.'}};
}
// Offline PDF 1.4, vector graphics and standard fonts. No external dependencies.
function makeDoctorPDF(input,options){
 const rows=input.slice().sort((a,b)=>a.time-b.time),pages=[];
 if(!rows.length)throw Error('No readings');
 const C={ink:'#18373b',muted:'#556469',green:'#204331',rust:'#b93d17',teal:'#07516a',pale:'#eef4f3',warm:'#faefe9',grid:'#d8e1e1',white:'#ffffff'};
 const n=v=>Number(v.toFixed(2)).toString(),rgb=h=>[1,3,5].map(i=>n(parseInt(h.slice(i,i+2),16)/255)).join(' ');
 // PDF literal strings use WinAnsi. Nonrepresentable characters are replaced.
 const special={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
 function literal(v){return '('+Array.from(String(v).replace(/≥/g,'>=').replace(/\r|\n/g,' ')).map(ch=>{const code=special[ch]??ch.codePointAt(0);if(code<32)return ' ';if(code===40||code===41||code===92)return '\\'+ch;if(code>=32&&code<=126)return ch;if(code>=128&&code<=255)return '\\'+code.toString(8).padStart(3,'0');return '?'}).join('')+')'}
 let p=[];
 const rect=(x,y,w,h,c)=>p.push(rgb(c)+' rg '+[x,842-y-h,w,h].map(n).join(' ')+' re f');
 const line=(x,y,X,Y,c=C.grid,w=.7)=>p.push(rgb(c)+' RG '+n(w)+' w '+[x,842-y].map(n).join(' ')+' m '+[X,842-Y].map(n).join(' ')+' l S');
 const txt=(v,x,y,size=10,c=C.ink,b=false)=>p.push('BT /'+(b?'F2':'F1')+' '+n(size)+' Tf '+rgb(c)+' rg 1 0 0 1 '+n(x)+' '+n(842-y)+' Tm '+literal(v)+' Tj ET');
 function start(){p=[];rect(0,0,595,8,C.green)}
 function finish(){line(36,798,559,798);txt('druck. / Marpet Studio · lokal erfasste Messwerte',36,816,9,C.muted);txt('Seite '+(pages.length+1),505,816,9,C.muted);pages.push(p.join('\n'))}
 const date=t=>new Date(t).toLocaleDateString('de-AT',{day:'2-digit',month:'2-digit',year:'numeric'}),short=t=>new Date(t).toLocaleDateString('de-AT',{day:'2-digit',month:'2-digit'}),time=t=>new Date(t).toLocaleTimeString('de-AT',{hour:'2-digit',minute:'2-digit'});
 const range=a=>date(a[0].time)+' – '+date(a[a.length-1].time),mean=(a,k)=>a.length?(a.reduce((s,r)=>s+r[k],0)/a.length).toLocaleString('de-AT',{minimumFractionDigits:1,maximumFractionDigits:1}):'–',bp=a=>mean(a,'sys')+' / '+mean(a,'dia');
 const pct=(v,total)=>(100*v/total).toLocaleString('de-AT',{maximumFractionDigits:1})+' %';
 const morning=rows.filter(r=>{const h=new Date(r.time).getHours();return h>=5&&h<=10}),evening=rows.filter(r=>{const h=new Date(r.time).getHours();return h>=17&&h<=22});
 function wrap(v,max=85){let out=[];for(let part of String(v).replace(/\r/g,'').split('\n')){while(part.length>max){let cut=part.lastIndexOf(' ',max);if(cut<1)cut=max;out.push(part.slice(0,cut));part=part.slice(cut).trimStart()}out.push(part)}return out}
 function chart(top,height,series,unit){
  const values=series.flatMap(s=>rows.map(r=>r[s[0]])),lo=Math.floor((Math.min(...values)-5)/10)*10,hi=Math.ceil((Math.max(...values)+5)/10)*10;
  const left=79,right=548,y0=top+8,y1=top+height-24,t0=rows[0].time,t1=rows[rows.length-1].time;
  const x=t=>t0===t1?(left+right)/2:left+(t-t0)/(t1-t0)*(right-left),y=v=>y1-(v-lo)/(hi-lo)*(y1-y0);
  for(let i=0;i<=4;i++){const val=lo+(hi-lo)*i/4,yy=y(val);line(left,yy,right,yy);txt(val.toLocaleString('de-AT',{maximumFractionDigits:1}),40,yy+3,8,C.muted)}
  txt(unit,40,y0-7,8,C.muted);
  for(let i=0;i<(t0===t1?1:4);i++){const k=t0===t1?.5:i/3,xx=left+k*(right-left);txt(short(t0+(t1-t0)*k),xx-11,y1+16,8,C.muted)}
  for(const [key,color] of series){for(let i=1;i<rows.length;i++)line(x(rows[i-1].time),y(rows[i-1][key]),x(rows[i].time),y(rows[i][key]),color,1.3);for(const r of rows)rect(x(r.time)-1.4,y(r[key])-1.4,2.8,2.8,color)}
 }
 start();txt('druck.',36,39,19,C.green,true);txt('MESSWERTBERICHT',36,78,30,C.ink,true);txt('Blutdruck und Puls / '+(options.days?'Letzte '+options.days+' Kalendertage':'Alle Messungen'),37,101,13,C.muted);txt('Messzeitraum: '+range(rows),37,122,11,C.ink,true);
 wrap([options.name,options.birth?'Geb.: '+options.birth:''].filter(Boolean).join(' · '),88).slice(0,2).forEach((v,i)=>txt(v,37,139+i*12,10,C.muted));
 [['Ø BLUTDRUCK',bp(rows),'mmHg'],['Ø PULS',mean(rows,'pulse'),'bpm'],['MESSUNGEN',String(rows.length),new Set(rows.map(r=>date(r.time))).size+' Messtage']].forEach(([l,v,d],i)=>{const x=36+i*177,ink=i?C.ink:C.white;rect(x,165,169,85,i?C.pale:C.green);txt(l,x+12,184,9,ink,true);txt(v,x+12,216,i?28:19,ink,true);txt(d,x+12,237,10,ink)});
 txt('Tageszeiten',36,278,16,C.ink,true);txt('Morgens · 05:00–10:59',36,297,10,C.muted);txt('Abends · 17:00–22:59',303,297,10,C.muted);txt(bp(morning)+' mmHg · n='+morning.length,36,315,12,C.ink,true);txt(bp(evening)+' mmHg · n='+evening.length,303,315,12,C.ink,true);
 txt('Blutdruckverlauf',36,350,16,C.ink,true);line(36,367,52,367,C.rust,2);txt('Systolisch',58,370,10,C.muted);line(135,367,151,367,C.teal,2);txt('Diastolisch',157,370,10,C.muted);chart(391,137,[['sys',C.rust],['dia',C.teal]],'mmHg');txt('Pulsverlauf',36,555,16,C.ink,true);chart(582,115,[['pulse',C.green]],'bpm');
 line(36,713,559,713);txt('Berechnungsgrundlage',36,731,11,C.ink,true);txt('Arithmetisches Mittel aller Einzelmessungen; Mehrfachmessungen zählen einzeln.',36,747,9,C.muted);txt('Uhrzeiten lokal; keine automatische medizinische Bewertung.',36,761,9,C.muted);txt('Exportiert am '+date(Date.now()),36,775,9,C.muted);finish();
 const recent=rows.slice(-30).reverse(),below=recent.filter(r=>r.sys<135&&r.dia<85),above=recent.filter(r=>r.sys>=135||r.dia>=85);
 start();txt('druck. / Referenzvergleich',36,42,13,C.green,true);txt('Die letzten '+recent.length+' Messungen',36,75,25,C.ink,true);txt(range(recent.slice().reverse())+' · innerhalb des Exportzeitraums',36,97,10,C.muted);
 rect(36,116,523*below.length/recent.length,10,C.green);rect(36+523*below.length/recent.length,116,523*above.length/recent.length,10,C.rust);
 txt(below.length+' / '+recent.length+' · '+pct(below.length,recent.length),36,149,13,C.green,true);txt(above.length+' / '+recent.length+' · '+pct(above.length,recent.length),310,149,13,C.rust,true);
 rect(36,165,249,45,C.pale);rect(310,165,249,45,C.warm);txt('UNTER REFERENZ',44,181,11,C.green,true);txt('SYS < 135 und DIA < 85',44,198,10,C.muted);txt('AB REFERENZ',318,181,11,C.rust,true);txt('SYS >= 135 oder DIA >= 85',318,198,10,C.muted);line(297.5,161,297.5,768,C.muted,1);
 function col(a,x){txt('DATUM / ZEIT',x+7,226,8,C.muted,true);txt('SYS / DIA',x+112,226,8,C.muted,true);txt('PULS',x+207,226,8,C.muted,true);if(!a.length)txt('Keine Messungen',x+7,247,10,C.muted);a.forEach((r,i)=>{const y=233+i*17;if(i%2===0)rect(x,y,249,17,C.pale);txt(short(r.time)+'  '+time(r.time),x+7,y+12,9.5,C.muted);txt(r.sys,x+112,y+12,11,r.sys>=135?C.rust:C.ink,true);txt('/',x+143,y+12,10,C.muted);txt(r.dia,x+153,y+12,11,r.dia>=85?C.rust:C.ink,true);txt(r.pulse,x+207,y+12,10,C.ink)})}
 col(below,36);col(above,310);txt('Referenz: 135/85 mmHg. Einzelwerte werden verglichen, nicht diagnostisch bewertet.',36,782,9,C.muted);finish();
 let y;
 function detail(){start();txt('druck. / Messprotokoll',36,42,13,C.green,true);txt('Einzelmessungen',36,75,25,C.ink,true);txt(range(rows)+' · '+rows.length+' Messungen · chronologisch',36,97,10,C.muted);rect(36,114,523,26,C.green);[['DATUM',44],['UHRZEIT',145],['SYS',224],['DIA',296],['PULS',366],['SPORT',447]].forEach(([v,x])=>txt(v,x,131,9,C.white,true));y=140}
 detail();rows.forEach((r,i)=>{if(y+28>787){finish();detail()}const bg=i%2===0?C.pale:C.white;rect(36,y,523,28,bg);[[date(r.time),44],[time(r.time),145],[r.sys,224],[r.dia,296],[r.pulse,366],[r.sport?'Ja':'Nein',447]].forEach(([v,x],j)=>txt(v,x,y+18,11,C.ink,j===2||j===3));y+=28;if(options.notes&&r.note)for(const part of wrap('Notiz: '+r.note,85)){if(y+15>787){finish();detail();txt('Notiz zu '+date(r.time)+' '+time(r.time)+' (Fortsetzung)',44,y+11,9,C.muted,true);y+=15}rect(36,y,523,15,bg);txt(part,44,y+11,10,C.muted);y+=15}line(36,y,559,y)});finish();
 // Assemble ASCII-only PDF objects, lengths and xref offsets are byte-accurate.
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 pages.forEach((stream,i)=>{objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>');objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream')});
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return new Blob([pdf],{type:'application/pdf'});
}

render();if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
