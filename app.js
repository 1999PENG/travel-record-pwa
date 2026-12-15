'use strict';
/* 旅遊紀錄 PWA 版：資料只存裝置本機 IndexedDB，首次開啟為空狀態。 */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATEGORIES=['交通','住宿','餐飲','門票活動','購物','其他'];
const THEMES={light:{name:'清爽淺色',bg:'#f0f7f4',land:'#cfe3d8',ocean:'#dcefe8',visited:'#0f766e',city:'#e11d48',border:'#9db8ab'},
darkmap:{name:'深色地圖',bg:'#0b1526',land:'#1e3a5f',ocean:'#0e1e38',visited:'#38bdf8',city:'#fb7185',border:'#3d5a86'},
passport:{name:'護照票根風',bg:'#f3ead8',land:'#e2d3ae',ocean:'#efe4c8',visited:'#8c3b2e',city:'#b91c1c',border:'#b39b6d'},
minimal:{name:'極簡黑白',bg:'#f5f5f4',land:'#d6d3d1',ocean:'#e7e5e4',visited:'#44403c',city:'#dc2626',border:'#a8a29e'}};
/* 常見國家：中文名、英文名（對應 Natural Earth）、ISO 代碼、首都座標（城市未填座標時備援） */
const COUNTRIES=[['日本','Japan','JP',35.68,139.69],['台灣','Taiwan','TW',25.03,121.56],['韓國','South Korea','KR',37.57,126.98],['中國','China','CN',39.9,116.4],['香港','Hong Kong','HK',22.32,114.17],['泰國','Thailand','TH',13.76,100.5],['越南','Vietnam','VN',21.03,105.85],['新加坡','Singapore','SG',1.35,103.82],['馬來西亞','Malaysia','MY',3.14,101.69],['印尼','Indonesia','ID',-6.2,106.85],['菲律賓','Philippines','PH',14.6,120.98],['澳洲','Australia','AU',-35.28,149.13],['紐西蘭','New Zealand','NZ',-41.29,174.78],['美國','United States of America','US',38.9,-77.04],['加拿大','Canada','CA',45.42,-75.7],['英國','United Kingdom','GB',51.51,-0.13],['法國','France','FR',48.86,2.35],['德國','Germany','DE',52.52,13.4],['義大利','Italy','IT',41.9,12.5],['西班牙','Spain','ES',40.42,-3.7],['葡萄牙','Portugal','PT',38.72,-9.14],['荷蘭','Netherlands','NL',52.37,4.9],['瑞士','Switzerland','CH',46.95,7.45],['奧地利','Austria','AT',48.21,16.37],['捷克','Czechia','CZ',50.08,14.44],['希臘','Greece','GR',37.98,23.73],['土耳其','Turkey','TR',39.93,32.86],['冰島','Iceland','IS',64.15,-21.94],['挪威','Norway','NO',59.91,10.75],['瑞典','Sweden','SE',59.33,18.07],['芬蘭','Finland','FI',60.17,24.94],['丹麥','Denmark','DK',55.68,12.57],['愛爾蘭','Ireland','IE',53.35,-6.26],['波蘭','Poland','PL',52.23,21.01],['匈牙利','Hungary','HU',47.5,19.04],['克羅埃西亞','Croatia','HR',45.81,15.98],['埃及','Egypt','EG',30.04,31.24],['摩洛哥','Morocco','MA',33.97,-6.85],['南非','South Africa','ZA',-25.75,28.19],['墨西哥','Mexico','MX',19.43,-99.13],['巴西','Brazil','BR',-15.79,-47.88],['阿根廷','Argentina','AR',-34.6,-58.38],['秘魯','Peru','PE',-12.05,-77.04],['智利','Chile','CL',-33.45,-70.67],['印度','India','IN',28.61,77.21],['尼泊爾','Nepal','NP',27.71,85.32],['斯里蘭卡','Sri Lanka','LK',6.93,79.86],['阿拉伯聯合大公國','United Arab Emirates','AE',24.45,54.38],['卡達','Qatar','QA',25.29,51.53]];
const countryInfo=name=>COUNTRIES.find(c=>c[0]===name||c[1]===name||c[2]===name)||null;

let state={trips:[],expenses:[],media:[],pending:[],settings:{theme:'minimal',globeSpeed:1,tripView:'yearCards'}};
let page='footprint', currentTripId=null, detailTab='itinerary', statsTab='expense', yearFilter='all', searchQuery='';

/* ---------- IndexedDB ---------- */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('travel-record',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function loadState(){try{const db=await idb();const v=await new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});if(v)state=Object.assign(state,v);}catch(e){console.warn(e);}}
async function saveState(){try{const db=await idb();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(JSON.parse(JSON.stringify(state)),'state');tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});}catch(e){console.warn(e);}}
const settings=()=>state.settings;
function toast(msg,ms=2500){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,ms);}
function applyTheme(name,announce){settings().theme=name;document.body.dataset.theme=name;document.querySelector('meta[name=theme-color]').content=THEMES[name].bg;if(announce)toast('已切換為「'+THEMES[name].name+'」主題。',800);saveState();if(page==='footprint')initGlobe();}

/* ---------- 衍生資料 ---------- */
const tripById=id=>state.trips.find(t=>t.id===id);
const tripExpenses=id=>state.expenses.filter(e=>e.tripId===id);
const tripMedia=id=>state.media.filter(m=>m.tripId===id);
function visits(){const out=[];for(const t of state.trips)for(const d of (t.destinations||[]))out.push({...d,tripId:t.id,startDate:t.startDate,endDate:t.endDate});return out;}
function tripDays(t){if(!t.startDate||!t.endDate)return 0;return Math.max(0,Math.round((new Date(t.endDate)-new Date(t.startDate))/864e5)+1);}
function years(){const s=new Set();for(const t of state.trips)if(t.startDate)s.add(t.startDate.slice(0,4));return [...s].sort().reverse();}
function filteredVisits(){return visits().filter(v=>yearFilter==='all'||(v.startDate||'').startsWith(yearFilter));}
function fmtMoney(amount,currency){return currency+' '+Number(amount||0).toLocaleString('zh-Hant',{maximumFractionDigits:2});}
function coverOf(t){const m=state.media.find(x=>x.id===t.coverMediaId)||tripMedia(t.id).find(x=>x.kind==='照片');return m||null;}
function coverStyle(t){const c=t.coverCrop||{x:50,y:50,scale:1};return `object-position:${c.x}% ${c.y}%;transform:scale(${c.scale});transform-origin:${c.x}% ${c.y}%`;}
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function fileToDataURL(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});}

/* ---------- 3D 地球（three.js 球面網格＋透視相機） ---------- */
let globe=null, worldFeatures=null;
async function loadWorld(){if(worldFeatures)return worldFeatures;const topo=await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json')).json();worldFeatures=topojson.feature(topo,topo.objects.countries).features;return worldFeatures;}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;r=Math.min(255,Math.round(r*f));g=Math.min(255,Math.round(g*f));b=Math.min(255,Math.round(b*f));return `rgb(${r},${g},${b})`;}
async function globeTexture(){const th=THEMES[settings().theme];const W=4096,H=2048,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle=th.ocean;x.fillRect(0,0,W,H);
 const counts={};for(const v of filteredVisits())counts[v.countryName]=(counts[v.countryName]||0)+1;
 const feats=await loadWorld().catch(()=>[]);
 const px=lon=>(lon+180)/360*W, py=lat=>(90-lat)/180*H;
 for(const f of feats){const name=f.properties.name;const zh=(COUNTRIES.find(cc=>cc[1]===name)||[])[0];const n=counts[zh]||counts[name]||0;
  x.beginPath();const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const poly of polys)for(const ring of poly){ring.forEach(([lon,lat],i)=>{const X=px(lon),Y=py(lat);i?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();}
  x.fillStyle=n?shade(th.visited,Math.max(.55,1.15-.18*n)):th.land;x.fill();x.strokeStyle=th.border;x.lineWidth=1.2;x.stroke();}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;}
function latLngToVec3(lat,lng,r){const phi=(90-lat)*Math.PI/180,theta=(lng+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));}
async function initGlobe(){const wrap=$('#globe-wrap');if(!wrap||typeof THREE==='undefined')return;
 if(globe){globe.dispose();}
 const size=wrap.clientWidth||340;const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(size,size);wrap.prepend(renderer.domElement);
 const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(42,1,.1,100);let camDist=3.1,targetDist=3.1;camera.position.z=camDist;
 const group=new THREE.Group();scene.add(group);
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.MeshStandardMaterial({roughness:.95,metalness:0}));group.add(sphere);
 globeTexture().then(tex=>{sphere.material.map=tex;sphere.material.needsUpdate=true;});
 scene.add(new THREE.AmbientLight(0xffffff,.85));const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(3,1.5,2.5);scene.add(sun);
 const th=THEMES[settings().theme];
 for(const v of filteredVisits()){if(v.lat==null)continue;const dot=new THREE.Mesh(new THREE.SphereGeometry(.012,12,12),new THREE.MeshBasicMaterial({color:th.city}));dot.position.copy(latLngToVec3(v.lat,v.lng,1.005));group.add(dot);}
 let rotY=-2.2,rotX=.35,targetRotY=null,targetRotX=null,dragging=false,lastInteract=0,px0=0,py0=0,pinch0=0,raf=0,alive=true;
 const el=renderer.domElement;const pointers=new Map();
 el.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId);}catch(_){} dragging=pointers.size===1;px0=e.clientX;py0=e.clientY;pinch0=0;lastInteract=Date.now();});
 el.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const[a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0&&d>0)targetDist=Math.max(1.6,Math.min(4.2,targetDist*pinch0/d));pinch0=d;dragging=false;lastInteract=Date.now();return;}
  if(!dragging)return;const dx=e.clientX-px0,dy=e.clientY-py0;if(Math.abs(dx)>80||Math.abs(dy)>80){px0=e.clientX;py0=e.clientY;return;}rotY+=dx*.005*(settings().globeSpeed||1);rotX=Math.max(-1.2,Math.min(1.2,rotX+dy*.005));px0=e.clientX;py0=e.clientY;lastInteract=Date.now();targetRotY=null;});
 const endPointer=e=>{pointers.delete(e.pointerId);pinch0=0;dragging=false;if(pointers.size===1){const[a]=[...pointers.values()];px0=a.x;py0=a.y;dragging=true;}lastInteract=Date.now();};
 el.addEventListener('pointerup',endPointer);el.addEventListener('pointercancel',endPointer);
 el.addEventListener('wheel',e=>{e.preventDefault();targetDist=Math.max(1.6,Math.min(4.2,targetDist*(e.deltaY>0?1.1:.9)));lastInteract=Date.now();},{passive:false});
 function tick(){if(!alive)return;raf=requestAnimationFrame(tick);
  if(targetRotY!=null){let diff=targetRotY-rotY;diff=Math.atan2(Math.sin(diff),Math.cos(diff));rotY+=diff*.06;rotX+=(targetRotX-rotX)*.06;if(Math.abs(diff)<.002)targetRotY=null;}
  else if(!dragging&&Date.now()-lastInteract>5000&&targetDist>2.4){rotY+=.0011*(settings().globeSpeed||1);}
  camDist+=(targetDist-camDist)*.08;camera.position.z=camDist;group.rotation.set(rotX,rotY,0);renderer.render(scene,camera);}
 tick();
 globe={dispose(){alive=false;cancelAnimationFrame(raf);renderer.dispose();el.remove();},
  focus(lat,lng,dist){targetRotY=-((lng+180)*Math.PI/180)+Math.PI/2+Math.PI;targetRotX=Math.max(-1.1,Math.min(1.1,lat*Math.PI/180*.8));if(dist)targetDist=dist;lastInteract=Date.now();},
  zoom(f){targetDist=Math.max(1.6,Math.min(4.2,targetDist*f));lastInteract=Date.now();},
  reset(){targetDist=3.1;targetRotY=null;lastInteract=Date.now();}};}

function renderFootprint(){const vs=filteredVisits();const countries={};for(const v of vs){(countries[v.countryName]=countries[v.countryName]||{count:0,cities:new Set()});countries[v.countryName].count++;if(v.cityName)countries[v.countryName].cities.add(v.cityName);}
 const cityCount=new Set(vs.map(v=>v.countryName+'/'+v.cityName)).size;const totalDays=state.trips.reduce((s,t)=>s+tripDays(t),0);
 $('#app').innerHTML=`
 <div class="big-stats"><span><b>${Object.keys(countries).length}</b> 個國家</span><span><b>${cityCount}</b> 座城市</span><span><b>${state.trips.length}</b> 趟行程</span><span><b>${totalDays}</b> 天</span></div>
 <div class="row" style="margin-bottom:10px"><button class="chip ${yearFilter==='all'?'active':''}" data-year="all">全部年份</button>${years().map(y=>`<button class="chip ${yearFilter===y?'active':''}" data-year="${y}">${y}</button>`).join('')}</div>
 <div id="globe-wrap"><div class="globe-tools"><button id="g-in" aria-label="放大地球"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg></button><button id="g-out" aria-label="縮小地球"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/></svg></button><button id="g-reset" aria-label="回到完整地球"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button></div></div>
 <div class="row" style="justify-content:center;margin:8px 0 16px">${[['亞洲',30,100],['歐洲',50,15],['北美洲',45,-100],['南美洲',-15,-60],['非洲',5,20],['大洋洲',-25,140]].map(r=>`<button class="chip" data-region="${r[1]},${r[2]}">${r[0]}</button>`).join('')}</div>
 ${state.trips.length===0?`<div class="card empty"><h3>看足跡亮起來</h3><p>1. 拍下收據票根　2. 逐張確認　3. 看足跡亮起來</p><div class="row" style="justify-content:center"><button class="btn primary" onclick="go('pending')">上傳第一張收據／票根</button><button class="btn" onclick="go('trips')">新增第一趟行程</button></div></div>`:''}
 <h3>去過的國家</h3>
 ${Object.entries(countries).map(([name,c])=>`<button class="country-row" data-country="${esc(name)}"><span>${esc(name)}<span class="muted">　${[...c.cities].map(esc).join('、')}</span></span><span class="muted">${c.count} 次</span></button>`).join('')||'<p class="muted">尚無紀錄。</p>'}`;
 $$('#app [data-year]').forEach(b=>b.onclick=()=>{yearFilter=b.dataset.year;render();});
 $$('#app [data-region]').forEach(b=>b.onclick=()=>{const[la,ln]=b.dataset.region.split(',').map(Number);globe&&globe.focus(la,ln,2.7);});
 $$('#app [data-country]').forEach(b=>b.onclick=()=>{const v=vs.find(x=>x.countryName===b.dataset.country);if(v&&v.lat!=null&&globe)globe.focus(v.lat,v.lng,2.0);});
 $('#g-in').onclick=()=>globe&&globe.zoom(.8);$('#g-out').onclick=()=>globe&&globe.zoom(1.25);$('#g-reset').onclick=()=>globe&&globe.reset();
 initGlobe();}

/* ---------- 行程 ---------- */
function tripCard(t){const c=coverOf(t);return `<button class="trip-card" data-trip="${t.id}"><div class="cover">${c?`<img src="${c.dataUrl}" style="${coverStyle(t)}" alt="">`:esc((t.destinations?.[0]?.countryName)||'旅')}</div><div class="body"><b>${esc(t.title)}</b><div class="muted">${t.startDate||'日期未定'}${t.endDate?' – '+t.endDate:''} · ${tripDays(t)} 天</div><div class="muted">${(t.destinations||[]).map(d=>esc(d.countryName)+(d.cityName?' · '+esc(d.cityName):'')).join('、')}</div></div></button>`;}
function renderTrips(){const view=settings().tripView||'yearCards';let list=[...state.trips].sort((a,b)=>(b.startDate||'').localeCompare(a.startDate||''));
 if(searchQuery)list=list.filter(t=>JSON.stringify(t).toLowerCase().includes(searchQuery.toLowerCase()));
 let body='';
 if(view==='timeline')body=list.map(t=>`<button class="country-row" data-trip="${t.id}"><span>${esc(t.title)}<span class="muted">　${t.startDate||'日期未定'}</span></span><span class="muted">${(t.destinations||[]).map(d=>esc(d.cityName||d.countryName)).join('、')}</span></button>`).join('');
 else if(view==='byCountry'){const g={};for(const t of list)for(const d of t.destinations||[])(g[d.countryName]=g[d.countryName]||[]).push(t);body=Object.entries(g).map(([c,ts])=>`<h3>${esc(c)}</h3><div class="grid">${[...new Set(ts)].map(tripCard).join('')}</div>`).join('');}
 else if(view==='yearCards'){const g={};for(const t of list)(g[(t.startDate||'未定').slice(0,4)]=g[(t.startDate||'未定').slice(0,4)]||[]).push(t);body=Object.entries(g).sort().reverse().map(([y,ts])=>`<h3>${y}</h3><div class="grid">${ts.map(tripCard).join('')}</div>`).join('');}
 else body=`<div class="grid">${list.map(tripCard).join('')}</div>`;
 $('#app').innerHTML=`<div class="row" style="margin-bottom:12px">${[['yearCards','依年份卡片'],['timeline','時間軸列表'],['byCountry','依國家分組'],['coverWall','封面牆']].map(v=>`<button class="chip ${view===v[0]?'active':''}" data-view="${v[0]}">${v[1]}</button>`).join('')}<button class="btn primary" id="add-trip">＋ 新增行程</button></div>
 ${list.length?body:'<div class="card empty">尚無行程，新增第一趟吧。</div>'}`;
 $$('#app [data-view]').forEach(b=>b.onclick=()=>{settings().tripView=b.dataset.view;saveState();render();});
 $$('#app [data-trip]').forEach(b=>b.onclick=()=>{currentTripId=b.dataset.trip;detailTab='itinerary';render();});
 $('#add-trip').onclick=()=>tripForm();}
function destFields(d={}){return `<div class="dest row" style="align-items:flex-end"><div style="flex:1"><label>國家</label><input class="d-country" list="country-list" value="${esc(d.countryName||'')}" placeholder="例如：日本"></div><div style="flex:1"><label>城市</label><input class="d-city" value="${esc(d.cityName||'')}" placeholder="例如：大阪"></div><div style="width:110px"><label>緯度（選填）</label><input class="d-lat" type="number" step="any" value="${d.lat??''}"></div><div style="width:110px"><label>經度（選填）</label><input class="d-lng" type="number" step="any" value="${d.lng??''}"></div></div>`;}
function modal(html){$('#modal-root').innerHTML=`<div class="modal-back"><div class="modal">${html}</div></div>`;$('.modal-back').addEventListener('click',e=>{if(e.target.classList.contains('modal-back'))closeModal();});}
function closeModal(){$('#modal-root').innerHTML='';}
function tripForm(t){const isNew=!t;t=t||{title:'',startDate:'',endDate:'',summary:'',notes:'',status:'confirmed',destinations:[{}]};
 modal(`<h2>${isNew?'新增行程':'編輯行程'}</h2>
 <label>名稱</label><input id="f-title" value="${esc(t.title)}">
 <div class="row"><div style="flex:1"><label>開始日期（可留空）</label><input id="f-start" type="date" value="${t.startDate||''}"></div><div style="flex:1"><label>結束日期（可留空）</label><input id="f-end" type="date" value="${t.endDate||''}"></div></div>
 <label>狀態</label><select id="f-status"><option value="confirmed" ${t.status!=='draft'?'selected':''}>正式行程</option><option value="draft" ${t.status==='draft'?'selected':''}>草稿</option></select>
 <h3>目的地</h3><datalist id="country-list">${COUNTRIES.map(c=>`<option value="${c[0]}">`).join('')}</datalist>
 <div id="dests">${(t.destinations?.length?t.destinations:[{}]).map(destFields).join('')}</div>
 <button class="chip" id="add-dest" type="button">＋ 加一個城市</button>
 <label>簡介</label><input id="f-summary" value="${esc(t.summary||'')}">
 <label>備註（只轉機的國家寫這裡，不算去過）</label><textarea id="f-notes" rows="3">${esc(t.notes||'')}</textarea>
 <div class="row"><button class="btn primary" id="f-save">儲存</button><button class="btn" onclick="closeModal()">取消</button>${isNew?'':'<button class="btn" id="f-delete" style="color:var(--city)">刪除行程</button>'}</div>`);
 $('#add-dest').onclick=()=>$('#dests').insertAdjacentHTML('beforeend',destFields());
 $('#f-save').onclick=()=>{const title=$('#f-title').value.trim();if(!title)return toast('請填行程名稱');
  const destinations=$$('#dests .dest').map(el=>{const countryName=el.querySelector('.d-country').value.trim();const info=countryInfo(countryName);let lat=parseFloat(el.querySelector('.d-lat').value),lng=parseFloat(el.querySelector('.d-lng').value);if(isNaN(lat)&&info)lat=info[3];if(isNaN(lng)&&info)lng=info[4];return{countryName,countryCode:info?info[2]:'',cityName:el.querySelector('.d-city').value.trim(),lat:isNaN(lat)?null:lat,lng:isNaN(lng)?null:lng};}).filter(d=>d.countryName);
  Object.assign(t,{title,startDate:$('#f-start').value||null,endDate:$('#f-end').value||null,status:$('#f-status').value,summary:$('#f-summary').value,notes:$('#f-notes').value,destinations});
  if(isNew){t.id=uid();t.coverMediaId=null;t.coverCrop={x:50,y:50,scale:1};t.itinerary=[];state.trips.push(t);currentTripId=t.id;}
  saveState();closeModal();render();toast('已儲存行程');};
 const del=$('#f-delete');if(del)del.onclick=()=>{if(!confirm('刪除這趟行程？花費與照片會一併刪除。'))return;state.trips=state.trips.filter(x=>x.id!==t.id);state.expenses=state.expenses.filter(e=>e.tripId!==t.id);state.media=state.media.filter(m=>m.tripId!==t.id);currentTripId=null;saveState();closeModal();render();};}

function renderTripDetail(t){const c=coverOf(t);const ex=tripExpenses(t.id);const byCur={};for(const e of ex)byCur[e.currency]=(byCur[e.currency]||0)+e.amount;const twd=ex.reduce((s,e)=>s+(e.twdAmount||(e.fxRate?e.amount*e.fxRate:0)),0);
 let tab='';
 if(detailTab==='itinerary'){tab=`<div class="row"><button class="btn" id="add-itin">＋ 每日行程項目</button></div>${(t.itinerary||[]).map((i,idx)=>`<div class="card"><b>${esc(i.date||'')}</b> ${esc(i.title)}<div class="muted">${esc(i.notes||'')}</div><button class="chip" data-del-itin="${idx}">刪除</button></div>`).join('')||'<p class="muted">尚無每日行程。</p>'}`;}
 else if(detailTab==='expenses'){tab=`<div class="row"><button class="btn primary" id="add-exp">＋ 新增花費</button></div><table><tr><th>日期</th><th>項目</th><th>分類</th><th>金額</th><th></th></tr>${ex.sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(e=>`<tr><td>${e.date||''}</td><td>${esc(e.title)}<div class="muted">${esc(e.notes||'')}</div></td><td>${esc(e.category)}</td><td>${fmtMoney(e.amount,e.currency)}${e.fxRate?`<div class="muted">≈ TWD ${Math.round(e.amount*e.fxRate).toLocaleString()}</div>`:''}</td><td><button class="chip" data-del-exp="${e.id}">刪除</button></td></tr>`).join('')}</table>`;}
 else if(detailTab==='media'){tab=`<div class="row"><label class="btn primary">上傳照片／收據／票根<input type="file" id="media-up" accept="image/*" multiple hidden></label></div><div class="media-grid" style="margin-top:12px">${tripMedia(t.id).map(m=>`<figure><img src="${m.dataUrl}" alt=""><figcaption>${esc(m.kind)} · ${esc(m.caption||'')}</figcaption></figure>`).join('')||'<p class="muted">尚無照片。</p>'}</div>`;}
 else tab=`<div class="card"><h3>簡介</h3><p>${esc(t.summary||'')}</p><h3>備註</h3><p style="white-space:pre-wrap">${esc(t.notes||'')}</p></div>`;
 $('#app').innerHTML=`<button class="chip" id="back">← 行程列表</button>
 <div class="detail-cover" style="margin-top:12px">${c?`<img src="${c.dataUrl}" style="${coverStyle(t)}" alt="">`:esc(t.destinations?.[0]?.countryName||'旅')}<button class="btn edit-cover" id="edit-cover">編輯封面</button></div>
 <div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(t.title)}</h2><button class="btn" id="edit-trip">編輯</button></div>
 <p class="muted">${t.startDate||'日期未定'}${t.endDate?' – '+t.endDate:''} · ${tripDays(t)} 天<br>${(t.destinations||[]).map(d=>esc(d.countryName)+(d.cityName?' · '+esc(d.cityName):'')).join('、')}</p>
 <div class="card">總花費：${Object.entries(byCur).map(([cur,v])=>fmtMoney(v,cur)).join('、')||'尚無'}（共 ${ex.length} 筆${twd?'；台幣換算約 TWD '+Math.round(twd).toLocaleString():''}）</div>
 <div class="tabs">${[['itinerary','行程'],['expenses','花費'],['media','照片（'+tripMedia(t.id).length+'）'],['notes','備註']].map(x=>`<button class="chip ${detailTab===x[0]?'active':''}" data-tab="${x[0]}">${x[1]}</button>`).join('')}</div>${tab}`;
 $('#back').onclick=()=>{currentTripId=null;render();};
 $('#edit-trip').onclick=()=>tripForm(t);
 $('#edit-cover').onclick=()=>coverEditor(t);
 $$('#app [data-tab]').forEach(b=>b.onclick=()=>{detailTab=b.dataset.tab;render();});
 const ai=$('#add-itin');if(ai)ai.onclick=()=>{modal(`<h2>每日行程項目</h2><label>日期</label><input id="i-date" type="date"><label>標題</label><input id="i-title"><label>備註</label><textarea id="i-notes" rows="2"></textarea><div class="row"><button class="btn primary" id="i-save">儲存</button><button class="btn" onclick="closeModal()">取消</button></div>`);$('#i-save').onclick=()=>{t.itinerary=t.itinerary||[];t.itinerary.push({date:$('#i-date').value,title:$('#i-title').value,notes:$('#i-notes').value});saveState();closeModal();render();};};
 $$('#app [data-del-itin]').forEach(b=>b.onclick=()=>{t.itinerary.splice(+b.dataset.delItin,1);saveState();render();});
 const ae=$('#add-exp');if(ae)ae.onclick=()=>expenseForm(t.id);
 $$('#app [data-del-exp]').forEach(b=>b.onclick=()=>{state.expenses=state.expenses.filter(e=>e.id!==b.dataset.delExp);saveState();render();});
 const mu=$('#media-up');if(mu)mu.onchange=async()=>{for(const f of mu.files){state.media.push({id:uid(),tripId:t.id,kind:'照片',caption:f.name,dataUrl:await fileToDataURL(f)});}saveState();render();toast('已上傳');};}
function expenseForm(tripId,preset={}){modal(`<h2>新增花費</h2><label>項目</label><input id="e-title" value="${esc(preset.title||'')}"><label>日期</label><input id="e-date" type="date" value="${preset.date||''}">
 <div class="row"><div style="flex:1"><label>金額</label><input id="e-amount" type="number" step="any" value="${preset.amount??''}"></div><div style="width:120px"><label>幣別</label><input id="e-cur" value="${preset.currency||'JPY'}"></div></div>
 <label>分類</label><select id="e-cat">${CATEGORIES.map(c=>`<option ${preset.category===c?'selected':''}>${c}</option>`).join('')}</select>
 <div class="row"><div style="flex:1"><label>實際台幣金額（選填，優先）</label><input id="e-twd" type="number" step="any"></div><div style="flex:1"><label>固定匯率（選填）</label><input id="e-fx" type="number" step="any"></div></div>
 <label>備註</label><input id="e-notes"><div class="row"><button class="btn primary" id="e-save">儲存</button><button class="btn" onclick="closeModal()">取消</button></div>`);
 $('#e-save').onclick=async()=>{const e={id:uid(),tripId,title:$('#e-title').value||'花費',date:$('#e-date').value||null,amount:parseFloat($('#e-amount').value)||0,currency:$('#e-cur').value.toUpperCase()||'TWD',category:$('#e-cat').value,twdAmount:parseFloat($('#e-twd').value)||null,fxRate:parseFloat($('#e-fx').value)||null,fxSource:$('#e-fx').value?'手動':'' ,notes:$('#e-notes').value};
  if(!e.twdAmount&&!e.fxRate&&e.currency!=='TWD'&&e.date){try{const r=await (await fetch(`https://api.frankfurter.dev/v2/rate/${e.currency}/TWD?date=${e.date}`)).json();if(r.rate){e.fxRate=r.rate;e.fxDate=r.date||e.date;e.fxSource='Frankfurter 每日參考匯率';}}catch(_){}}
  state.expenses.push(e);saveState();closeModal();render();toast('已新增花費');};}

/* ---------- 封面編輯與裁切（拖曳＋手勢縮放，無滑桿） ---------- */
function coverEditor(t){const media=tripMedia(t.id);
 modal(`<h2>編輯封面</h2><div class="row"><label class="btn primary">上傳新照片<input type="file" id="cover-up" accept="image/*" hidden></label><button class="btn" id="cover-remove">移除封面（回到預設）</button></div>
 <div class="media-grid" style="margin-top:14px">${media.map(m=>`<figure><img src="${m.dataUrl}" data-cover-pick="${m.id}" style="cursor:pointer;${t.coverMediaId===m.id?'outline:3px solid var(--accent)':''}" alt=""><figcaption>${esc(m.kind)}${t.coverMediaId===m.id?' · 目前封面':''}</figcaption></figure>`).join('')||'<p class="muted">這趟行程還沒有照片，先上傳一張。</p>'}</div>`);
 $$('#modal-root [data-cover-pick]').forEach(img=>img.onclick=()=>cropEditor(t,state.media.find(m=>m.id===img.dataset.coverPick)));
 $('#cover-remove').onclick=()=>{t.coverMediaId=null;t.coverCrop={x:50,y:50,scale:1};saveState();closeModal();render();toast('已移除封面');};
 $('#cover-up').onchange=async e=>{const f=e.target.files[0];if(!f)return;const m={id:uid(),tripId:t.id,kind:'照片',caption:f.name,dataUrl:await fileToDataURL(f)};state.media.push(m);saveState();cropEditor(t,m);};}
function cropEditor(t,m){let crop={...(t.coverMediaId===m.id?t.coverCrop:{x:50,y:50,scale:1})};
 modal(`<h2>封面裁切</h2><p class="muted">拖曳移動焦點，雙指捏合縮放（桌面滾輪）。</p>
 <div class="crop-stage" id="crop-stage"><img id="crop-img" src="${m.dataUrl}" alt=""></div>
 <div class="crop-previews">${[['封面牆 4:3','4/3'],['行程卡片 2:1','2/1']].map(p=>`<div><div class="pv" style="aspect-ratio:${p[1]}"><img class="crop-pv" src="${m.dataUrl}" alt=""></div><div class="muted">${p[0]}</div></div>`).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn primary" id="crop-save">儲存封面</button><button class="btn" id="crop-reset">重置置中</button><button class="btn" onclick="closeModal()">取消</button></div>`);
 const stage=$('#crop-stage');
 function apply(){const s=`object-position:${crop.x}% ${crop.y}%;transform:scale(${crop.scale});transform-origin:${crop.x}% ${crop.y}%`;$('#crop-img').style.cssText=s;$$('.crop-pv').forEach(i=>i.style.cssText=s);}
 apply();
 let drag=null,pinch=0;
 stage.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,cx:crop.x,cy:crop.y};stage.setPointerCapture(e.pointerId);});
 stage.addEventListener('pointermove',e=>{if(!drag)return;const r=stage.getBoundingClientRect();crop.x=Math.max(0,Math.min(100,drag.cx-(e.clientX-drag.x)/r.width*100));crop.y=Math.max(0,Math.min(100,drag.cy-(e.clientY-drag.y)/r.height*100));apply();});
 stage.addEventListener('pointerup',()=>drag=null);
 stage.addEventListener('touchmove',e=>{if(e.touches.length===2){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinch)crop.scale=Math.max(1,Math.min(3,crop.scale*d/pinch));pinch=d;apply();}},{passive:false});
 stage.addEventListener('touchend',()=>pinch=0);
 stage.addEventListener('wheel',e=>{e.preventDefault();crop.scale=Math.max(1,Math.min(3,crop.scale*(e.deltaY>0?.92:1.08)));apply();},{passive:false});
 $('#crop-reset').onclick=()=>{crop={x:50,y:50,scale:1};apply();};
 $('#crop-save').onclick=()=>{t.coverMediaId=m.id;t.coverCrop=crop;saveState();closeModal();render();toast('已更新封面照片');};}

/* ---------- EXIF（JPEG APP1：拍攝日期＋GPS） ---------- */
async function readExif(file){try{const buf=await file.arrayBuffer();const v=new DataView(buf);if(v.getUint16(0)!==0xFFD8)return{};
 let off=2;while(off<v.byteLength-4){const marker=v.getUint16(off);const len=v.getUint16(off+2);if(marker===0xFFE1&&v.getUint32(off+4)===0x45786966){return parseTiff(v,off+10);}off+=2+len;}}catch(e){}return{};}
function parseTiff(v,base){const le=v.getUint16(base)===0x4949;const u16=o=>v.getUint16(base+o,le),u32=o=>v.getUint32(base+o,le);
 const typeSize={1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8};
 function entries(ifdOff){const n=u16(ifdOff),out={};for(let i=0;i<n;i++){const e=ifdOff+2+i*12;out[u16(e)]={type:u16(e+2),count:u32(e+4),valOff:e+8};}return out;}
 function value(ent){const size=(typeSize[ent.type]||1)*ent.count;const off=size<=4?ent.valOff:u32(ent.valOff);
  if(ent.type===2){let s='';for(let i=0;i<ent.count-1;i++)s+=String.fromCharCode(v.getUint8(base+off+i));return s;}
  if(ent.type===3)return u16(off);if(ent.type===4)return u32(off);
  if(ent.type===5){const a=[];for(let i=0;i<ent.count;i++){const num=u32(off+i*8),den=u32(off+i*8+4);a.push(den?num/den:0);}return a;}
  return null;}
 const ifd0=entries(u32(4));let date=null,lat=null,lng=null;
 if(ifd0[0x8769]){const ex=entries(value(ifd0[0x8769]));if(ex[0x9003])date=value(ex[0x9003]);}
 if(!date&&ifd0[0x0132])date=value(ifd0[0x0132]);
 if(ifd0[0x8825]){const gps=entries(value(ifd0[0x8825]));
  const dms=a=>Array.isArray(a)?a[0]+a[1]/60+a[2]/3600:null;
  if(gps[2])lat=dms(value(gps[2]))*(gps[1]&&value(gps[1])==='S'?-1:1);
  if(gps[4])lng=dms(value(gps[4]))*(gps[3]&&value(gps[3])==='W'?-1:1);}
 const m=date&&String(date).match(/(\d{4}):(\d{2}):(\d{2})/);
 return{date:m?`${m[1]}-${m[2]}-${m[3]}`:null,lat:lat!=null?Math.round(lat*1000)/1000:null,lng:lng!=null?Math.round(lng*1000)/1000:null};}
function haversine(a,b,c,d){const R=6371,t=x=>x*Math.PI/180;const h=Math.sin(t(c-a)/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(t(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function suggestTrip(exif){let best=null;
 for(const t of state.trips){const inRange=exif.date&&t.startDate&&t.endDate&&exif.date>=t.startDate&&exif.date<=t.endDate;
  for(const d of t.destinations||[]){const dist=(exif.lat!=null&&d.lat!=null)?haversine(exif.lat,exif.lng,d.lat,d.lng):null;
   const score=(inRange?0:10000)+(dist??5000);if(!best||score<best.score)best={trip:t,dest:d,dist,inRange,score};}}
 if(best&&(best.inRange||(best.dist!=null&&best.dist<300)))return best;return null;}

/* ---------- 待整理 ---------- */
function problemGroup(p){if(!p.date)return'日期不清楚';if(!p.cityName)return'城市待確認';if(p.kind!=='照片'&&p.amount==null)return'金額缺漏';return'資料完整';}
function renderPending(){const list=state.pending;
 $('#app').innerHTML=`<h2>待整理</h2><p class="muted">每張都要逐張確認，才歸入行程與統計。已完成進度：${list.length?0:0}／${list.length} 待確認。</p>
 <div class="card"><div class="row"><select id="up-kind" style="width:150px;margin:0"><option>收據</option><option>票根</option><option>照片</option></select>
 <label class="btn primary">上傳<input type="file" id="pending-up" accept="image/*" multiple hidden></label>
 <button class="btn" id="pending-manual">手動輸入</button></div>
 <p class="muted">照片會讀 EXIF 拍攝日期與 GPS 建議歸入行程；收據／票根上傳後逐張填確認欄位。</p></div>
 ${list.map(p=>`<div class="card"><div class="row" style="align-items:flex-start">${p.dataUrl?`<img src="${p.dataUrl}" style="width:90px;height:90px;object-fit:cover;border-radius:10px" alt="">`:''}<div style="flex:1"><b>${esc(p.title||p.kind)}</b><div class="muted">${problemGroup(p)} · ${p.date||'日期待確認'} · ${esc(p.countryName||'')}${p.cityName?' · '+esc(p.cityName):''}${p.amount!=null?' · '+fmtMoney(p.amount,p.currency):''}</div>${p.suggestion?`<div>建議歸入「${esc(p.suggestion)}」</div>`:'<div class="muted">待確認：請手動選擇行程與城市</div>'}</div><button class="btn primary" data-confirm="${p.id}">逐張確認</button><button class="chip" data-del-pending="${p.id}">刪除</button></div></div>`).join('')||'<div class="card empty">待整理是空的。</div>'}`;
 $('#pending-up').onchange=async e=>{const kind=$('#up-kind').value;
  for(const f of e.target.files){const exif=kind==='照片'?await readExif(f):{};const sug=suggestTrip(exif);
   state.pending.push({id:uid(),kind,title:f.name.replace(/\.[^.]+$/,''),dataUrl:await fileToDataURL(f),date:exif.date||null,lat:exif.lat??null,lng:exif.lng??null,
    countryName:sug?sug.dest.countryName:'',cityName:sug?sug.dest.cityName:'',amount:null,currency:'JPY',category:'其他',
    suggestion:sug?`${sug.trip.title}${sug.dest.cityName?'・'+sug.dest.cityName:''}${sug.dist!=null?'（距 '+Math.round(sug.dist)+' 公里）':''}`:null,suggestedTripId:sug?sug.trip.id:null});}
  saveState();render();toast('已加入待整理');};
 $('#pending-manual').onclick=()=>{state.pending.push({id:uid(),kind:'收據',title:'',dataUrl:null,date:null,countryName:'',cityName:'',amount:null,currency:'JPY',category:'其他',suggestion:null});saveState();render();};
 $$('#app [data-del-pending]').forEach(b=>b.onclick=()=>{state.pending=state.pending.filter(p=>p.id!==b.dataset.delPending);saveState();render();});
 $$('#app [data-confirm]').forEach(b=>b.onclick=()=>confirmPending(state.pending.find(p=>p.id===b.dataset.confirm)));}
function confirmPending(p){modal(`<h2>逐張確認</h2>${p.dataUrl?`<img src="${p.dataUrl}" style="width:100%;max-height:320px;object-fit:contain;border-radius:12px" alt="">`:''}
 ${p.suggestion?`<p>建議歸入「${esc(p.suggestion)}」</p>`:'<p class="muted">待確認：請手動選擇行程與城市</p>'}
 <label>名稱</label><input id="p-title" value="${esc(p.title||'')}">
 <div class="row"><div style="flex:1"><label>國家</label><input id="p-country" list="country-list" value="${esc(p.countryName||'')}"><datalist id="country-list">${COUNTRIES.map(c=>`<option value="${c[0]}">`).join('')}</datalist></div><div style="flex:1"><label>城市</label><input id="p-city" value="${esc(p.cityName||'')}"></div></div>
 <label>日期</label><input id="p-date" type="date" value="${p.date||''}">
 ${p.kind==='照片'?'':`<div class="row"><div style="flex:1"><label>金額（不清楚可留空）</label><input id="p-amount" type="number" step="any" value="${p.amount??''}"></div><div style="width:120px"><label>幣別</label><input id="p-cur" value="${p.currency||'JPY'}"></div></div><label>分類</label><select id="p-cat">${CATEGORIES.map(c=>`<option ${p.category===c?'selected':''}>${c}</option>`).join('')}</select>`}
 <label>歸入行程</label><select id="p-trip"><option value="">（請選擇）</option>${state.trips.map(t=>`<option value="${t.id}" ${p.suggestedTripId===t.id?'selected':''}>${esc(t.title)}</option>`).join('')}<option value="__new">建立新行程</option></select>
 <div class="row"><button class="btn primary" id="p-save">確認歸入</button><button class="btn" onclick="closeModal()">稍後再說</button></div>`);
 $('#p-save').onclick=async()=>{let tripId=$('#p-trip').value;if(!tripId)return toast('請先選擇歸入行程');
  const countryName=$('#p-country').value.trim(),cityName=$('#p-city').value.trim(),info=countryInfo(countryName);
  if(tripId==='__new'){const t={id:uid(),title:$('#p-title').value||(countryName+cityName),startDate:$('#p-date').value||null,endDate:$('#p-date').value||null,status:'confirmed',summary:'',notes:'',coverMediaId:null,coverCrop:{x:50,y:50,scale:1},itinerary:[],destinations:countryName?[{countryName,countryCode:info?info[2]:'',cityName,lat:p.lat??(info?info[3]:null),lng:p.lng??(info?info[4]:null)}]:[]};state.trips.push(t);tripId=t.id;}
  const t=tripById(tripId);
  if(countryName&&!(t.destinations||[]).some(d=>d.countryName===countryName&&d.cityName===cityName)){t.destinations=t.destinations||[];t.destinations.push({countryName,countryCode:info?info[2]:'',cityName,lat:p.lat??(info?info[3]:null),lng:p.lng??(info?info[4]:null)});}
  if(p.dataUrl)state.media.push({id:uid(),tripId,kind:p.kind,caption:$('#p-title').value,dataUrl:p.dataUrl});
  if(p.kind!=='照片'){const amount=parseFloat($('#p-amount').value);if(!isNaN(amount)){const e={id:uid(),tripId,title:$('#p-title').value||p.kind,date:$('#p-date').value||null,amount,currency:$('#p-cur').value.toUpperCase()||'JPY',category:$('#p-cat').value,notes:cityName?countryName+' '+cityName:''};
   if(e.currency!=='TWD'&&e.date){try{const r=await (await fetch(`https://api.frankfurter.dev/v2/rate/${e.currency}/TWD?date=${e.date}`)).json();if(r.rate){e.fxRate=r.rate;e.fxDate=r.date||e.date;e.fxSource='Frankfurter 每日參考匯率';}}catch(_){}}
   state.expenses.push(e);}}
  state.pending=state.pending.filter(x=>x.id!==p.id);saveState();closeModal();render();toast('已確認歸入');};}

/* ---------- 統計 ---------- */
function renderStats(){let body='';
 if(statsTab==='expense'){const byCur={},byCat={};let twd=0,missing=0;
  for(const e of state.expenses){byCur[e.currency]=(byCur[e.currency]||0)+e.amount;byCat[e.category]=(byCat[e.category]||0)+(e.twdAmount||(e.fxRate?e.amount*e.fxRate:0));if(e.twdAmount)twd+=e.twdAmount;else if(e.fxRate)twd+=e.amount*e.fxRate;else if(e.currency!=='TWD')missing++;}
  body=`<div class="card"><h3>原幣別總額</h3>${Object.entries(byCur).map(([c,v])=>`<p>${fmtMoney(v,c)}</p>`).join('')||'<p class="muted">尚無花費。</p>'}<p><b>台幣換算約 TWD ${Math.round(twd).toLocaleString()}</b>${missing?`（${missing} 筆匯率待確認未計）`:''}</p></div>
  <div class="card"><h3>分類（台幣換算）</h3>${CATEGORIES.map(c=>`<p>${c}：TWD ${Math.round(byCat[c]||0).toLocaleString()}</p>`).join('')}</div>`;}
 else{body=years().map(y=>{const ts=state.trips.filter(t=>(t.startDate||'').startsWith(y));const vs=visits().filter(v=>(v.startDate||'').startsWith(y));
  return `<div class="card"><h3>${y}</h3><p>${ts.length} 趟行程 · ${ts.reduce((s,t)=>s+tripDays(t),0)} 天 · ${new Set(vs.map(v=>v.countryName)).size} 個國家 · ${new Set(vs.map(v=>v.cityName)).size} 座城市</p>${ts.map(t=>`<button class="country-row" data-trip="${t.id}"><span>${esc(t.title)}</span><span class="muted">${t.startDate||''}</span></button>`).join('')}</div>`;}).join('')||'<div class="card empty">尚無年度紀錄。</div>';}
 $('#app').innerHTML=`<h2>統計</h2><div class="tabs"><button class="chip ${statsTab==='expense'?'active':''}" data-stats="expense">花費分析</button><button class="chip ${statsTab==='year'?'active':''}" data-stats="year">年度回顧</button></div>${body}
 <div class="card"><h3>匯出</h3><div class="row"><button class="btn" id="csv-trips">CSV 行程清單</button><button class="btn" id="csv-exp">CSV 花費明細</button><button class="btn" id="csv-places">CSV 國家城市統計</button></div></div>`;
 $$('#app [data-stats]').forEach(b=>b.onclick=()=>{statsTab=b.dataset.stats;render();});
 $$('#app [data-trip]').forEach(b=>b.onclick=()=>{currentTripId=b.dataset.trip;page='trips';render();});
 const csv=(name,rows)=>download(name,new Blob(['\ufeff'+rows.map(r=>r.map(x=>`"${String(x??'').replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}));
 $('#csv-trips').onclick=()=>csv('行程清單.csv',[['名稱','開始','結束','天數','國家城市'],...state.trips.map(t=>[t.title,t.startDate,t.endDate,tripDays(t),(t.destinations||[]).map(d=>d.countryName+' '+d.cityName).join('、')])]);
 $('#csv-exp').onclick=()=>csv('花費明細.csv',[['行程','日期','項目','分類','金額','幣別','匯率','台幣換算'],...state.expenses.map(e=>[tripById(e.tripId)?.title||'',e.date,e.title,e.category,e.amount,e.currency,e.fxRate||'',e.twdAmount||(e.fxRate?Math.round(e.amount*e.fxRate):'')])]);
 $('#csv-places').onclick=()=>{const g={};for(const v of visits()){const k=v.countryName+'/'+v.cityName;g[k]=(g[k]||0)+1;}csv('國家城市統計.csv',[['國家','城市','造訪次數'],...Object.entries(g).map(([k,n])=>[...k.split('/'),n])]);};}

/* ---------- 主題與備份 ---------- */
function renderTheme(){$('#app').innerHTML=`<h2>主題</h2><div class="theme-grid">${Object.entries(THEMES).map(([k,t])=>`<button class="theme-card ${settings().theme===k?'active':''}" data-theme="${k}"><span class="swatches"><i style="background:${t.bg}"></i><i style="background:${t.visited}"></i><i style="background:${t.city}"></i></span>${t.name}${settings().theme===k?' · 使用中':''}</button>`).join('')}</div>
 <div class="card" style="margin-top:14px"><h3>地球轉動速度</h3><p class="muted">目前速度為 1.0 倍（最慢），可調到 10.0 倍。</p><input type="range" id="speed" min="1" max="10" step="0.1" value="${settings().globeSpeed||1}"><p><b id="speed-val">${(settings().globeSpeed||1).toFixed(1)} 倍</b></p></div>
 <div class="card"><h3>備份與還原</h3><p class="muted">ZIP 完整包：data.json＋media/ 原圖＋manifest.json，可與 Muse 版互相搬移。資料只存在這台裝置，建議定期備份。</p>
 <div class="row"><button class="btn primary" id="backup">匯出 ZIP 備份</button><label class="btn">還原 ZIP 備份<input type="file" id="restore" accept=".zip" hidden></label></div></div>`;
 $$('#app [data-theme]').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.theme,true);renderTheme();});
 $('#speed').oninput=e=>{settings().globeSpeed=parseFloat(e.target.value);$('#speed-val').textContent=settings().globeSpeed.toFixed(1)+' 倍';saveState();};
 $('#backup').onclick=exportBackup;
 $('#restore').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);};}
async function sha256(buf){const h=await crypto.subtle.digest('SHA-256',buf);return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function exportBackup(){if(typeof JSZip==='undefined')return toast('備份元件尚未載入，請連網後再試');
 const zip=new JSZip();const mediaMeta=[];
 for(const m of state.media){const blob=await (await fetch(m.dataUrl)).blob();const ext=(blob.type.split('/')[1]||'jpg').replace('jpeg','jpg');const path=`media/${m.id}.${ext}`;zip.file(path,blob);mediaMeta.push({id:m.id,path,sha256:await sha256(await blob.arrayBuffer())});}
 const data={format:'travel-record-backup',version:1,trips:state.trips,expenses:state.expenses,media:state.media.map(({dataUrl,...m})=>m),pending:state.pending.map(({dataUrl,...p})=>p),settings:state.settings};
 zip.file('data.json',JSON.stringify(data,null,2));
 zip.file('manifest.json',JSON.stringify({format:'travel-record-backup',version:1,createdAt:new Date().toISOString(),media:mediaMeta},null,2));
 download('旅遊紀錄備份.zip',await zip.generateAsync({type:'blob'}));toast('已匯出備份');}
async function importBackup(file){if(typeof JSZip==='undefined')return toast('備份元件尚未載入，請連網後再試');
 try{const zip=await JSZip.loadAsync(file);const dataFile=zip.file('data.json');if(!dataFile)throw new Error('找不到 data.json');
  const data=JSON.parse(await dataFile.async('string'));const manifest=zip.file('manifest.json')?JSON.parse(await zip.file('manifest.json').async('string')):null;
  if(!confirm(`還原預覽：${data.trips?.length||0} 趟行程、${data.expenses?.length||0} 筆花費、${data.media?.length||0} 張媒體，格式版本 ${data.version||manifest?.version||'?'}。\n還原會取代目前資料，確定嗎？`))return;
  const media=[];for(const m of data.media||[]){const meta=manifest?.media?.find(x=>x.id===m.id);const f=meta?zip.file(meta.path):Object.values(zip.files).find(x=>x.name.startsWith('media/'+m.id+'.'));
   let dataUrl=m.dataUrl||null;if(f){const blob=await f.async('blob');dataUrl=await fileToDataURL(new File([blob],'media',{type:blob.type||'image/jpeg'}));}
   if(dataUrl)media.push({...m,dataUrl});}
  state={trips:data.trips||[],expenses:data.expenses||[],media,pending:data.pending||[],settings:Object.assign({theme:'minimal',globeSpeed:1,tripView:'yearCards'},data.settings)};
  await saveState();applyTheme(settings().theme);render();toast('已還原備份');
 }catch(e){toast('還原失敗：'+e.message,4000);}}

/* ---------- 導覽與啟動 ---------- */
function go(p){page=p;currentTripId=null;render();}
window.go=go;window.closeModal=closeModal;
function render(){$$('#tabbar button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 const badge=$('#pending-badge');badge.hidden=!state.pending.length;badge.textContent=state.pending.length;
 if(globe&&page!=='footprint'){globe.dispose();globe=null;}
 if(page==='footprint')renderFootprint();
 else if(page==='trips'){currentTripId&&tripById(currentTripId)?renderTripDetail(tripById(currentTripId)):renderTrips();}
 else if(page==='pending')renderPending();
 else if(page==='stats')renderStats();
 else renderTheme();window.scrollTo(0,0);}
$$('#tabbar button').forEach(b=>b.onclick=()=>go(b.dataset.page));
$('#btn-search').onclick=()=>{modal(`<h2>搜尋</h2><input id="q" placeholder="搜行程、國家、城市、備註" value="${esc(searchQuery)}"><div class="row"><button class="btn primary" id="q-go">搜尋行程</button><button class="btn" id="q-clear">清除</button></div>`);
 $('#q-go').onclick=()=>{searchQuery=$('#q').value;closeModal();go('trips');};
 $('#q-clear').onclick=()=>{searchQuery='';closeModal();render();};};
(async()=>{await loadState();document.body.dataset.theme=settings().theme||'minimal';render();
 if('serviceWorker' in navigator){try{await navigator.serviceWorker.register('sw.js');}catch(e){console.warn(e);}}})();
