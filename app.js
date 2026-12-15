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

/* ---------- 語言（繁體中文／English；使用者資料不翻譯） ---------- */
const STR={
zh:{appTitle:'旅遊紀錄',search:'搜尋',navFootprint:'足跡',navTrips:'行程',navPending:'待整理',navStats:'統計',navTheme:'主題',
countriesUnit:'個國家',citiesUnit:'座城市',tripsUnit:'趟行程',daysUnit:'天',allYears:'全部年份',
zoomIn:'放大地球',zoomOut:'縮小地球',resetGlobe:'回到完整地球',
regionAsia:'亞洲',regionEurope:'歐洲',regionNorthAmerica:'北美洲',regionSouthAmerica:'南美洲',regionAfrica:'非洲',regionOceania:'大洋洲',
emptyTitle:'看足跡亮起來',emptySteps:'1. 拍下收據票根　2. 逐張確認　3. 看足跡亮起來',uploadFirst:'上傳第一張收據／票根',addFirstTrip:'新增第一趟行程',
visitedCountries:'去過的國家',timesUnit:'次',noRecords:'尚無紀錄。',
dateTbd:'日期未定',tripFallback:'旅',
viewYearCards:'依年份卡片',viewTimeline:'時間軸列表',viewByCountry:'依國家分組',viewCoverWall:'封面牆',addTrip:'＋ 新增行程',noTrips:'尚無行程，新增第一趟吧。',
country:'國家',city:'城市',latOpt:'緯度（選填）',lngOpt:'經度（選填）',egJapan:'例如：日本',egOsaka:'例如：大阪',
editTrip:'編輯行程',name:'名稱',startDateOpt:'開始日期（可留空）',endDateOpt:'結束日期（可留空）',status:'狀態',statusConfirmed:'正式行程',statusDraft:'草稿',
destinations:'目的地',addCity:'＋ 加一個城市',summary:'簡介',notesTransit:'備註（只轉機的國家寫這裡，不算去過）',
save:'儲存',cancel:'取消',deleteTrip:'刪除行程',fillTripName:'請填行程名稱',savedTrip:'已儲存行程',
confirmDeleteTrip:'刪除這趟行程？花費與照片會一併刪除。',
addItin:'＋ 每日行程項目',delete:'刪除',noItin:'尚無每日行程。',addExpense:'＋ 新增花費',
thDate:'日期',thItem:'項目',thCategory:'分類',thAmount:'金額',
uploadMedia:'上傳照片／收據／票根',noPhotos:'尚無照片。',summaryH:'簡介',notesH:'備註',
backTrips:'← 行程列表',editCover:'編輯封面',edit:'編輯',
totalExpense:'總花費',noneYet:'尚無',entriesUnit:'筆',twdApprox:'台幣換算約 TWD {n}',
tabItinerary:'行程',tabExpenses:'花費',tabMedia:'照片（{n}）',tabNotes:'備註',
itinItem:'每日行程項目',date:'日期',title:'標題',notes:'備註',
uploaded:'已上傳',
expense:'花費',item:'項目',amount:'金額',currency:'幣別',category:'分類',
twdActualOpt:'實際台幣金額（選填，優先）',fxOpt:'固定匯率（選填）',manual:'手動',fxFrankfurter:'Frankfurter 每日參考匯率',addedExpense:'已新增花費',editExpense:'編輯花費',savedExpense:'已儲存花費',cityPlaceholder:'選擇或輸入城市',
uploadNewPhoto:'上傳新照片',removeCover:'移除封面（回到預設）',currentCover:'目前封面',noTripPhotos:'這趟行程還沒有照片，先上傳一張。',removedCover:'已移除封面',
coverCrop:'封面裁切',cropHint:'拖曳移動焦點，雙指捏合縮放（桌面滾輪）。',coverWall43:'封面牆 4:3',tripCard21:'行程卡片 2:1',
saveCover:'儲存封面',resetCenter:'重置置中',updatedCover:'已更新封面照片',
grpDateUnclear:'日期不清楚',grpCityTbc:'城市待確認',grpAmountMissing:'金額缺漏',grpComplete:'資料完整',
pendingTitle:'待整理',pendingHint:'每張都要逐張確認，才歸入行程與統計。已完成進度：{done}／{total} 待確認。',
upload:'上傳',manualInput:'手動輸入',pendingUploadHint:'照片會讀 EXIF 拍攝日期與 GPS 建議歸入行程；收據／票根上傳後逐張填確認欄位。',
dateTbc:'日期待確認',suggestInto:'建議歸入「{s}」',tbcManual:'待確認：請手動選擇行程與城市',confirmEach:'逐張確認',pendingEmpty:'待整理是空的。',
addedPending:'已加入待整理',kmAway:'（距 {n} 公里）',
confirmTitle:'逐張確認',amountOpt:'金額（不清楚可留空）',intoTrip:'歸入行程',pleaseSelect:'（請選擇）',createNewTrip:'建立新行程',
confirmInto:'確認歸入',later:'稍後再說',selectTripFirst:'請先選擇歸入行程',confirmedInto:'已確認歸入',
stats:'統計',expenseAnalysis:'花費分析',yearReview:'年度回顧',
byCurrency:'原幣別總額',noExpenses:'尚無花費。',twdTotal:'台幣換算約 TWD {n}',fxMissing:'（{n} 筆匯率待確認未計）',
byCategory:'分類（台幣換算）',scopeType:'範圍類型',scopeAll:'全部',scopeTrip:'行程',scopeYear:'年份',scopeCountry:'國家',scopeCity:'城市',scopeSelect:'選擇',scopeAllExpenses:'全部花費',categoryPie:'分類圓餅圖',unassignedPlace:'未分',drillHint:'點圓餅扇形或分類列，看該範圍該分類的花費清單。',noScopeExpenses:'這個範圍尚無花費。',clearDrill:'清除下鑽',drillTitle:'{cat}花費（{n} 筆）',pctTbd:'比例待匯率確認',yearLine:'{trips} 趟行程 · {days} 天 · {countries} 個國家 · {cities} 座城市',noYearRecords:'尚無年度紀錄。',
exportH:'匯出',csvTrips:'CSV 行程清單',csvExpenses:'CSV 花費明細',csvPlaces:'CSV 國家城市統計',
csvTripsFile:'行程清單.csv',csvExpensesFile:'花費明細.csv',csvPlacesFile:'國家城市統計.csv',
csvTripName:'名稱',csvStart:'開始',csvEnd:'結束',csvDays:'天數',csvPlacesCol:'國家城市',csvTrip:'行程',csvFx:'匯率',csvTwd:'台幣換算',csvVisits:'造訪次數',
theme:'主題',inUse:' · 使用中',globeSpeed:'地球轉動速度',speedHint:'目前速度為 1.0 倍（最慢），可調到 10.0 倍。',speedUnit:'倍',
language:'語言',langZh:'繁體中文',langEn:'English',
backupRestore:'備份與還原',backupHint:'ZIP 完整包：data.json＋media/ 原圖＋manifest.json，可與 Muse 版互相搬移。資料只存在這台裝置，建議定期備份。',
exportBackup:'匯出 ZIP 備份',restoreBackup:'還原 ZIP 備份',
backupNotLoaded:'備份元件尚未載入，請連網後再試',backupFile:'旅遊紀錄備份.zip',exportedBackup:'已匯出備份',
noDataJson:'找不到 data.json',restorePreview:'還原預覽：{trips} 趟行程、{expenses} 筆花費、{media} 張媒體，格式版本 {ver}。\n還原會取代目前資料，確定嗎？',
restoredBackup:'已還原備份',restoreFailed:'還原失敗：{msg}',
searchPlaceholder:'搜行程、國家、城市、備註',searchTrips:'搜尋行程',clear:'清除',
searchHint:'搜店名、品項、備註、照片說明、國家城市；支援簡稱與別名（例如唐吉、USJ）。點任何結果直接跳檢視。',
searchKeyword:'關鍵字',searchYear:'年份',searchFrom:'起始日期',searchTo:'結束日期',searchMinAmt:'金額下限',searchMaxAmt:'金額上限',
allCategories:'全部分類',applySearch:'搜尋',clearFilters:'清除條件',noResults:'沒有符合的結果。',
grpTrips:'行程',grpExpenses:'花費',grpMedia:'照片／票根／收據',grpPending:'待整理',grpPlaces:'國家／城市',
expenseSummary:'符合 {n} 筆花費，總額 {total}',viewTrip:'查看行程',close:'關閉',relatedMedia:'對應照片／收據',
expenseDetail:'花費明細',mediaDetail:'照片檢視',prevPhoto:'上一張',nextPhoto:'下一張',
themeSwitched:'已切換為「{name}」主題。',
catTransport:'交通',catStay:'住宿',catFood:'餐飲',catTickets:'門票活動',catShopping:'購物',catOther:'其他',
kindPhoto:'照片',kindReceipt:'收據',kindTicket:'票根',
themeLight:'清爽淺色',themeDarkmap:'深色地圖',themePassport:'護照票根風',themeMinimal:'極簡黑白'},
en:{appTitle:'Travel Record',search:'Search',navFootprint:'Footprint',navTrips:'Trips',navPending:'Inbox',navStats:'Stats',navTheme:'Theme',
countriesUnit:'countries',citiesUnit:'cities',tripsUnit:'trips',daysUnit:'days',allYears:'All years',
zoomIn:'Zoom in',zoomOut:'Zoom out',resetGlobe:'Reset globe',
regionAsia:'Asia',regionEurope:'Europe',regionNorthAmerica:'North America',regionSouthAmerica:'South America',regionAfrica:'Africa',regionOceania:'Oceania',
emptyTitle:'Light up your footprint',emptySteps:'1. Snap receipts & tickets　2. Confirm one by one　3. Watch it light up',uploadFirst:'Upload first receipt / ticket',addFirstTrip:'Add first trip',
visitedCountries:'Countries visited',timesUnit:'visits',noRecords:'No records yet.',
dateTbd:'Date TBD',tripFallback:'Trip',
viewYearCards:'Year cards',viewTimeline:'Timeline',viewByCountry:'By country',viewCoverWall:'Cover wall',addTrip:'+ Add trip',noTrips:'No trips yet. Add your first one.',
country:'Country',city:'City',latOpt:'Latitude (optional)',lngOpt:'Longitude (optional)',egJapan:'e.g. Japan',egOsaka:'e.g. Osaka',
editTrip:'Edit trip',name:'Name',startDateOpt:'Start date (optional)',endDateOpt:'End date (optional)',status:'Status',statusConfirmed:'Confirmed trip',statusDraft:'Draft',
destinations:'Destinations',addCity:'+ Add a city',summary:'Summary',notesTransit:'Notes (transit-only countries go here; they do not count as visited)',
save:'Save',cancel:'Cancel',deleteTrip:'Delete trip',fillTripName:'Please enter a trip name',savedTrip:'Trip saved',
confirmDeleteTrip:'Delete this trip? Its expenses and photos will be deleted too.',
addItin:'+ Daily itinerary item',delete:'Delete',noItin:'No daily itinerary yet.',addExpense:'+ Add expense',
thDate:'Date',thItem:'Item',thCategory:'Category',thAmount:'Amount',
uploadMedia:'Upload photos / receipts / tickets',noPhotos:'No photos yet.',summaryH:'Summary',notesH:'Notes',
backTrips:'← Trip list',editCover:'Edit cover',edit:'Edit',
totalExpense:'Total spent',noneYet:'None yet',entriesUnit:'entries',twdApprox:'≈ TWD {n}',
tabItinerary:'Itinerary',tabExpenses:'Expenses',tabMedia:'Photos ({n})',tabNotes:'Notes',
itinItem:'Daily itinerary item',date:'Date',title:'Title',notes:'Notes',
uploaded:'Uploaded',
expense:'Expense',item:'Item',amount:'Amount',currency:'Currency',category:'Category',
twdActualOpt:'Actual TWD amount (optional, takes priority)',fxOpt:'Fixed exchange rate (optional)',manual:'Manual',fxFrankfurter:'Frankfurter daily reference rate',addedExpense:'Expense added',editExpense:'Edit expense',savedExpense:'Expense saved',cityPlaceholder:'Select or type a city',
uploadNewPhoto:'Upload new photo',removeCover:'Remove cover (back to default)',currentCover:'Current cover',noTripPhotos:'No photos for this trip yet. Upload one first.',removedCover:'Cover removed',
coverCrop:'Cover crop',cropHint:'Drag to move the focal point; pinch to zoom (scroll wheel on desktop).',coverWall43:'Cover wall 4:3',tripCard21:'Trip card 2:1',
saveCover:'Save cover',resetCenter:'Reset to center',updatedCover:'Cover photo updated',
grpDateUnclear:'Date unclear',grpCityTbc:'City to confirm',grpAmountMissing:'Amount missing',grpComplete:'Complete',
pendingTitle:'Inbox',pendingHint:'Confirm each item one by one before it joins a trip and the stats. Progress: {done} / {total} to confirm.',
upload:'Upload',manualInput:'Manual entry',pendingUploadHint:'Photos use EXIF date and GPS to suggest a trip; receipts / tickets are filled in during confirmation.',
dateTbc:'Date to confirm',suggestInto:'Suggested: "{s}"',tbcManual:'To confirm: pick a trip and city manually',confirmEach:'Confirm',pendingEmpty:'Inbox is empty.',
addedPending:'Added to inbox',kmAway:' ({n} km away)',
confirmTitle:'Confirm item',amountOpt:'Amount (leave blank if unclear)',intoTrip:'Add to trip',pleaseSelect:'(Please select)',createNewTrip:'Create new trip',
confirmInto:'Confirm',later:'Later',selectTripFirst:'Please select a trip first',confirmedInto:'Confirmed and added',
stats:'Stats',expenseAnalysis:'Spending',yearReview:'Year in review',
byCurrency:'Totals by currency',noExpenses:'No expenses yet.',twdTotal:'≈ TWD {n} total',fxMissing:' ({n} entries excluded: rate to confirm)',
byCategory:'By category (TWD)',scopeType:'Scope type',scopeAll:'All',scopeTrip:'Trip',scopeYear:'Year',scopeCountry:'Country',scopeCity:'City',scopeSelect:'Select',scopeAllExpenses:'All expenses',categoryPie:'Spending by category',unassignedPlace:'Unassigned',drillHint:'Tap a pie slice or category row to list expenses in this scope and category.',noScopeExpenses:'No expenses in this scope yet.',clearDrill:'Clear drill-down',drillTitle:'{cat} expenses ({n})',pctTbd:'Share pending exchange rate',yearLine:'{trips} trips · {days} days · {countries} countries · {cities} cities',noYearRecords:'No yearly records yet.',
exportH:'Export',csvTrips:'CSV trip list',csvExpenses:'CSV expenses',csvPlaces:'CSV countries & cities',
csvTripsFile:'trips.csv',csvExpensesFile:'expenses.csv',csvPlacesFile:'countries-cities.csv',
csvTripName:'Name',csvStart:'Start',csvEnd:'End',csvDays:'Days',csvPlacesCol:'Countries & cities',csvTrip:'Trip',csvFx:'Exchange rate',csvTwd:'TWD equivalent',csvVisits:'Visits',
theme:'Theme',inUse:' · In use',globeSpeed:'Globe rotation speed',speedHint:'Current speed is 1.0x (slowest), adjustable up to 10.0x.',speedUnit:'x',
language:'Language',langZh:'繁體中文',langEn:'English',
backupRestore:'Backup & restore',backupHint:'Full ZIP: data.json + media/ originals + manifest.json; can move data to and from the Muse version. Data lives only on this device, so back up regularly.',
exportBackup:'Export ZIP backup',restoreBackup:'Restore ZIP backup',
backupNotLoaded:'Backup library not loaded yet. Please reconnect and retry.',backupFile:'travel-record-backup.zip',exportedBackup:'Backup exported',
noDataJson:'data.json not found',restorePreview:'Restore preview: {trips} trips, {expenses} expenses, {media} media items, format version {ver}.\nRestoring replaces current data. Continue?',
restoredBackup:'Backup restored',restoreFailed:'Restore failed: {msg}',
searchPlaceholder:'Search trips, countries, cities, notes',searchTrips:'Search trips',clear:'Clear',
searchHint:'Search shops, items, notes, photo captions, countries and cities; abbreviations and aliases work (e.g. USJ). Tap any result to open it.',
searchKeyword:'Keyword',searchYear:'Year',searchFrom:'From date',searchTo:'To date',searchMinAmt:'Min amount',searchMaxAmt:'Max amount',
allCategories:'All categories',applySearch:'Search',clearFilters:'Clear filters',noResults:'No matching results.',
grpTrips:'Trips',grpExpenses:'Expenses',grpMedia:'Photos / tickets / receipts',grpPending:'Inbox',grpPlaces:'Countries / cities',
expenseSummary:'{n} matching expenses, total {total}',viewTrip:'View trip',close:'Close',relatedMedia:'Related photos / receipts',
expenseDetail:'Expense detail',mediaDetail:'Photo viewer',prevPhoto:'Previous',nextPhoto:'Next',
themeSwitched:'Switched to the "{name}" theme.',
catTransport:'Transport',catStay:'Stay',catFood:'Food',catTickets:'Tickets & activities',catShopping:'Shopping',catOther:'Other',
kindPhoto:'Photo',kindReceipt:'Receipt',kindTicket:'Ticket',
themeLight:'Fresh light',themeDarkmap:'Dark map',themePassport:'Passport & tickets',themeMinimal:'Minimal B&W'}};
const CAT_KEYS={'交通':'catTransport','住宿':'catStay','餐飲':'catFood','門票活動':'catTickets','購物':'catShopping','其他':'catOther'};
const KIND_KEYS={'照片':'kindPhoto','收據':'kindReceipt','票根':'kindTicket'};
const THEME_KEYS={light:'themeLight',darkmap:'themeDarkmap',passport:'themePassport',minimal:'themeMinimal'};
const lang=()=>settings().lang==='en'?'en':'zh';
const t=(k,vars)=>{let str=(STR[lang()]&&STR[lang()][k])||STR.zh[k]||k;if(vars)for(const key in vars)str=str.split('{'+key+'}').join(vars[key]);return str;};
const locale=()=>lang()==='en'?'en-US':'zh-Hant';
const num=n=>Math.round(n).toLocaleString(locale());
const catName=c=>CAT_KEYS[c]?t(CAT_KEYS[c]):c;
const kindName=k=>KIND_KEYS[k]?t(KIND_KEYS[k]):k;
const themeName=k=>t(THEME_KEYS[k]||'themeMinimal');
const countryDisplay=name=>{if(lang()!=='en')return name;const info=countryInfo(name);return info?info[1]:name;};
function applyStaticLang(){document.documentElement.lang=lang()==='en'?'en':'zh-Hant';document.title=t('appTitle');
 const h=$('#app-title');if(h)h.textContent=t('appTitle');
 const sb=$('#btn-search');if(sb)sb.textContent=t('search');
 const lb=$('#btn-lang');if(lb)lb.textContent=lang()==='en'?'繁中':'EN';
 const nav={footprint:'navFootprint',trips:'navTrips',pending:'navPending',stats:'navStats',theme:'navTheme'};
 $$('#tabbar button').forEach(b=>{const label=b.querySelector('.nav-label');if(label)label.textContent=t(nav[b.dataset.page]);});
 const tb=$('#tabbar');if(tb)tb.setAttribute('aria-label',lang()==='en'?'Main navigation':'主導覽');}
function setLang(l){settings().lang=l==='en'?'en':'zh';saveState();applyStaticLang();render();}


let state={trips:[],expenses:[],media:[],pending:[],settings:{theme:'minimal',globeSpeed:1,tripView:'yearCards',lang:'zh'}};
let page='footprint', currentTripId=null, detailTab='itinerary', statsTab='expense', yearFilter='all', searchQuery='';
let searchFilters={q:'',year:'all',from:'',to:'',category:'all',min:'',max:''}, pendingGlobeFocus=null;

/* ---------- IndexedDB ---------- */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('travel-record',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function loadState(){try{const db=await idb();const v=await new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});if(v)state=Object.assign(state,v);}catch(e){console.warn(e);}}
async function saveState(){try{const db=await idb();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(JSON.parse(JSON.stringify(state)),'state');tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});}catch(e){console.warn(e);}}
const settings=()=>state.settings;
function toast(msg,ms=2500){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,ms);}
function applyTheme(name,announce){settings().theme=name;document.body.dataset.theme=name;document.querySelector('meta[name=theme-color]').content=THEMES[name].bg;if(announce)toast(t('themeSwitched',{name:themeName(name)}),800);saveState();if(page==='footprint')initGlobe();}

/* ---------- 衍生資料 ---------- */
const tripById=id=>state.trips.find(t=>t.id===id);
const tripExpenses=id=>state.expenses.filter(e=>e.tripId===id);
const tripMedia=id=>state.media.filter(m=>m.tripId===id);
const tripCities=id=>[...new Set(((tripById(id)||{}).destinations||[]).map(d=>d.cityName).filter(Boolean))];
const expenseCity=e=>String(e.city||e.cityName||'').trim();
function visits(){const out=[];for(const t of state.trips)for(const d of (t.destinations||[]))out.push({...d,tripId:t.id,startDate:t.startDate,endDate:t.endDate});return out;}
function tripDays(t){if(!t.startDate||!t.endDate)return 0;return Math.max(0,Math.round((new Date(t.endDate)-new Date(t.startDate))/864e5)+1);}
function years(){const s=new Set();for(const t of state.trips)if(t.startDate)s.add(t.startDate.slice(0,4));return [...s].sort().reverse();}
function filteredVisits(){return visits().filter(v=>yearFilter==='all'||(v.startDate||'').startsWith(yearFilter));}
function fmtMoney(amount,currency){return currency+' '+Number(amount||0).toLocaleString(locale(),{maximumFractionDigits:2});}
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
 let rotY=(-90-121)*Math.PI/180,rotX=23.7*Math.PI/180,targetRotY=null,targetRotX=null,dragging=false,lastInteract=0,px0=0,py0=0,pinch0=0,raf=0,alive=true;
 const el=renderer.domElement;const pointers=new Map();
 el.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId);}catch(_){} dragging=pointers.size===1;px0=e.clientX;py0=e.clientY;pinch0=0;lastInteract=Date.now();});
 el.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const[a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0&&d>0)targetDist=Math.max(1.6,Math.min(4.2,targetDist*pinch0/d));pinch0=d;dragging=false;lastInteract=Date.now();return;}
  if(!dragging)return;const dx=e.clientX-px0,dy=e.clientY-py0;if(Math.abs(dx)>80||Math.abs(dy)>80){px0=e.clientX;py0=e.clientY;return;}rotY+=dx*.0025;rotX=Math.max(-1.2,Math.min(1.2,rotX+dy*.0025));px0=e.clientX;py0=e.clientY;lastInteract=Date.now();targetRotY=null;});
 const endPointer=e=>{pointers.delete(e.pointerId);pinch0=0;dragging=false;if(pointers.size===1){const[a]=[...pointers.values()];px0=a.x;py0=a.y;dragging=true;}lastInteract=Date.now();};
 el.addEventListener('pointerup',endPointer);el.addEventListener('pointercancel',endPointer);
 el.addEventListener('wheel',e=>{e.preventDefault();targetDist=Math.max(1.6,Math.min(4.2,targetDist*(e.deltaY>0?1.1:.9)));lastInteract=Date.now();},{passive:false});
 function tick(){if(!alive)return;raf=requestAnimationFrame(tick);
  if(targetRotY!=null){let diff=targetRotY-rotY;diff=Math.atan2(Math.sin(diff),Math.cos(diff));rotY+=diff*.06;rotX+=(targetRotX-rotX)*.06;if(Math.abs(diff)<.002)targetRotY=null;}
  else if(!dragging&&Date.now()-lastInteract>5000&&targetDist>2.4){rotY+=.0011*(settings().globeSpeed||1);}
  camDist+=(targetDist-camDist)*.08;camera.position.z=camDist;group.rotation.set(rotX,rotY,0);renderer.render(scene,camera);}
 tick();
 globe={dispose(){alive=false;cancelAnimationFrame(raf);renderer.dispose();el.remove();},
  focus(lat,lng,dist){targetRotY=(-90-lng)*Math.PI/180;targetRotX=Math.max(-1.1,Math.min(1.1,lat*Math.PI/180));if(dist)targetDist=dist;lastInteract=Date.now();},
  zoom(f){targetDist=Math.max(1.6,Math.min(4.2,targetDist*f));lastInteract=Date.now();},
  reset(){this.focus(23.7,121,3.1);}};}

function renderFootprint(){const vs=filteredVisits();const countries={};for(const v of vs){(countries[v.countryName]=countries[v.countryName]||{count:0,cities:new Set()});countries[v.countryName].count++;if(v.cityName)countries[v.countryName].cities.add(v.cityName);}
 const cityCount=new Set(vs.map(v=>v.countryName+'/'+v.cityName)).size;const totalDays=state.trips.reduce((s,t)=>s+tripDays(t),0);
 $('#app').innerHTML=`
 <div class="big-stats"><span><b>${Object.keys(countries).length}</b> ${t('countriesUnit')}</span><span><b>${cityCount}</b> ${t('citiesUnit')}</span><span><b>${state.trips.length}</b> ${t('tripsUnit')}</span><span><b>${totalDays}</b> ${t('daysUnit')}</span></div>
 <div class="row" style="margin-bottom:10px"><button class="chip ${yearFilter==='all'?'active':''}" data-year="all">${t('allYears')}</button>${years().map(y=>`<button class="chip ${yearFilter===y?'active':''}" data-year="${y}">${y}</button>`).join('')}</div>
 <div id="globe-wrap"><div class="globe-tools"><button id="g-in" aria-label="${t('zoomIn')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg></button><button id="g-out" aria-label="${t('zoomOut')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/></svg></button><button id="g-reset" aria-label="${t('resetGlobe')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button></div></div>
 <div class="row" style="justify-content:center;margin:8px 0 16px">${[['regionAsia',30,100],['regionEurope',50,15],['regionNorthAmerica',45,-100],['regionSouthAmerica',-15,-60],['regionAfrica',5,20],['regionOceania',-25,140]].map(r=>`<button class="chip" data-region="${r[1]},${r[2]}">${t(r[0])}</button>`).join('')}</div>
 ${state.trips.length===0?`<div class="card empty"><h3>${t('emptyTitle')}</h3><p>${t('emptySteps')}</p><div class="row" style="justify-content:center"><button class="btn primary" onclick="go('pending')">${t('uploadFirst')}</button><button class="btn" onclick="go('trips')">${t('addFirstTrip')}</button></div></div>`:''}
 <h3>${t('visitedCountries')}</h3>
 ${Object.entries(countries).map(([name,c])=>`<button class="country-row" data-country="${esc(name)}"><span>${esc(countryDisplay(name))}<span class="muted">　${[...c.cities].map(esc).join(lang()==='en'?', ':'、')}</span></span><span class="muted">${c.count} ${t('timesUnit')}</span></button>`).join('')||`<p class="muted">${t('noRecords')}</p>`}`;
 $$('#app [data-year]').forEach(b=>b.onclick=()=>{yearFilter=b.dataset.year;render();});
 $$('#app [data-region]').forEach(b=>b.onclick=()=>{const[la,ln]=b.dataset.region.split(',').map(Number);globe&&globe.focus(la,ln,2.7);});
 $$('#app [data-country]').forEach(b=>b.onclick=()=>{const v=vs.find(x=>x.countryName===b.dataset.country);if(v&&v.lat!=null&&globe)globe.focus(v.lat,v.lng,2.0);});
 $('#g-in').onclick=()=>globe&&globe.zoom(.8);$('#g-out').onclick=()=>globe&&globe.zoom(1.25);$('#g-reset').onclick=()=>globe&&globe.reset();
 initGlobe();if(pendingGlobeFocus&&globe){globe.focus(pendingGlobeFocus.lat,pendingGlobeFocus.lng,2.0);pendingGlobeFocus=null;}}

/* ---------- 行程 ---------- */
function tripCard(tr){const c=coverOf(tr);return `<button class="trip-card" data-trip="${tr.id}"><div class="cover">${c?`<img src="${c.dataUrl}" style="${coverStyle(tr)}" alt="">`:esc(countryDisplay(tr.destinations?.[0]?.countryName||'')||t('tripFallback'))}</div><div class="body"><b>${esc(tr.title)}</b><div class="muted">${tr.startDate||t('dateTbd')}${tr.endDate?' – '+tr.endDate:''} · ${tripDays(tr)} ${t('daysUnit')}</div><div class="muted">${(tr.destinations||[]).map(d=>esc(countryDisplay(d.countryName))+(d.cityName?' · '+esc(d.cityName):'')).join(lang()==='en'?', ':'、')}</div></div></button>`;}
function renderTrips(){const view=settings().tripView||'yearCards';let list=[...state.trips].sort((a,b)=>(b.startDate||'').localeCompare(a.startDate||''));
 if(searchQuery)list=list.filter(t=>JSON.stringify(t).toLowerCase().includes(searchQuery.toLowerCase()));
 let body='';
 if(view==='timeline')body=list.map(t=>`<button class="country-row" data-trip="${t.id}"><span>${esc(t.title)}<span class="muted">　${t.startDate||t('dateTbd')}</span></span><span class="muted">${(t.destinations||[]).map(d=>esc(d.cityName||countryDisplay(d.countryName))).join(lang()==='en'?', ':'、')}</span></button>`).join('');
 else if(view==='byCountry'){const g={};for(const t of list)for(const d of t.destinations||[])(g[d.countryName]=g[d.countryName]||[]).push(t);body=Object.entries(g).map(([c,ts])=>`<h3>${esc(countryDisplay(c))}</h3><div class="grid">${[...new Set(ts)].map(tripCard).join('')}</div>`).join('');}
 else if(view==='yearCards'){const g={};for(const t of list)(g[(t.startDate||t('dateTbd')).slice(0,4)]=g[(t.startDate||t('dateTbd')).slice(0,4)]||[]).push(t);body=Object.entries(g).sort().reverse().map(([y,ts])=>`<h3>${y}</h3><div class="grid">${ts.map(tripCard).join('')}</div>`).join('');}
 else body=`<div class="grid">${list.map(tripCard).join('')}</div>`;
 $('#app').innerHTML=`<div class="row" style="margin-bottom:12px">${[['yearCards','viewYearCards'],['timeline','viewTimeline'],['byCountry','viewByCountry'],['coverWall','viewCoverWall']].map(v=>`<button class="chip ${view===v[0]?'active':''}" data-view="${v[0]}">${t(v[1])}</button>`).join('')}<button class="btn primary" id="add-trip">${t('addTrip')}</button></div>
 ${list.length?body:`<div class="card empty">${t('noTrips')}</div>`}`;
 $$('#app [data-view]').forEach(b=>b.onclick=()=>{settings().tripView=b.dataset.view;saveState();render();});
 $$('#app [data-trip]').forEach(b=>b.onclick=()=>{currentTripId=b.dataset.trip;detailTab='itinerary';render();});
 $('#add-trip').onclick=()=>tripForm();}
function destFields(d={}){return `<div class="dest row" style="align-items:flex-end"><div style="flex:1"><label>${t('country')}</label><input class="d-country" list="country-list" value="${esc(d.countryName||'')}" placeholder="${t('egJapan')}"></div><div style="flex:1"><label>${t('city')}</label><input class="d-city" value="${esc(d.cityName||'')}" placeholder="${t('egOsaka')}"></div><div style="width:110px"><label>${t('latOpt')}</label><input class="d-lat" type="number" step="any" value="${d.lat??''}"></div><div style="width:110px"><label>${t('lngOpt')}</label><input class="d-lng" type="number" step="any" value="${d.lng??''}"></div></div>`;}
function modal(html){$('#modal-root').innerHTML=`<div class="modal-back"><div class="modal">${html}</div></div>`;$('.modal-back').addEventListener('click',e=>{if(e.target.classList.contains('modal-back'))closeModal();});}
function closeModal(){$('#modal-root').innerHTML='';}
function tripForm(tr){const isNew=!tr;tr=tr||{title:'',startDate:'',endDate:'',summary:'',notes:'',status:'confirmed',destinations:[{}]};
 modal(`<h2>${isNew?t('addTrip').replace('＋ ','').replace('+ ',''):t('editTrip')}</h2>
 <label>${t('name')}</label><input id="f-title" value="${esc(tr.title)}">
 <div class="row"><div style="flex:1"><label>${t('startDateOpt')}</label><input id="f-start" type="date" value="${tr.startDate||''}"></div><div style="flex:1"><label>${t('endDateOpt')}</label><input id="f-end" type="date" value="${tr.endDate||''}"></div></div>
 <label>${t('status')}</label><select id="f-status"><option value="confirmed" ${tr.status!=='draft'?'selected':''}>${t('statusConfirmed')}</option><option value="draft" ${tr.status==='draft'?'selected':''}>${t('statusDraft')}</option></select>
 <h3>${t('destinations')}</h3><datalist id="country-list">${COUNTRIES.map(c=>`<option value="${c[0]}">`).join('')}</datalist>
 <div id="dests">${(tr.destinations?.length?tr.destinations:[{}]).map(destFields).join('')}</div>
 <button class="chip" id="add-dest" type="button">${t('addCity')}</button>
 <label>${t('summary')}</label><input id="f-summary" value="${esc(tr.summary||'')}">
 <label>${t('notesTransit')}</label><textarea id="f-notes" rows="3">${esc(tr.notes||'')}</textarea>
 <div class="row"><button class="btn primary" id="f-save">${t('save')}</button><button class="btn" onclick="closeModal()">${t('cancel')}</button>${isNew?'':`<button class="btn" id="f-delete" style="color:var(--city)">${t('deleteTrip')}</button>`}</div>`);
 $('#add-dest').onclick=()=>$('#dests').insertAdjacentHTML('beforeend',destFields());
 $('#f-save').onclick=()=>{const title=$('#f-title').value.trim();if(!title)return toast(t('fillTripName'));
  const destinations=$$('#dests .dest').map(el=>{const countryName=el.querySelector('.d-country').value.trim();const info=countryInfo(countryName);let lat=parseFloat(el.querySelector('.d-lat').value),lng=parseFloat(el.querySelector('.d-lng').value);if(isNaN(lat)&&info)lat=info[3];if(isNaN(lng)&&info)lng=info[4];return{countryName,countryCode:info?info[2]:'',cityName:el.querySelector('.d-city').value.trim(),lat:isNaN(lat)?null:lat,lng:isNaN(lng)?null:lng};}).filter(d=>d.countryName);
  Object.assign(tr,{title,startDate:$('#f-start').value||null,endDate:$('#f-end').value||null,status:$('#f-status').value,summary:$('#f-summary').value,notes:$('#f-notes').value,destinations});
  if(isNew){tr.id=uid();tr.coverMediaId=null;tr.coverCrop={x:50,y:50,scale:1};tr.itinerary=[];state.trips.push(tr);currentTripId=tr.id;}
  saveState();closeModal();render();toast(t('savedTrip'));};
 const del=$('#f-delete');if(del)del.onclick=()=>{if(!confirm(t('confirmDeleteTrip')))return;state.trips=state.trips.filter(x=>x.id!==tr.id);state.expenses=state.expenses.filter(e=>e.tripId!==tr.id);state.media=state.media.filter(m=>m.tripId!==tr.id);currentTripId=null;saveState();closeModal();render();};}

function renderTripDetail(tr){const c=coverOf(tr);const ex=tripExpenses(tr.id);const byCur={};for(const e of ex)byCur[e.currency]=(byCur[e.currency]||0)+e.amount;const twd=ex.reduce((s,e)=>s+(e.twdAmount||(e.fxRate?e.amount*e.fxRate:0)),0);
 let tab='';
 if(detailTab==='itinerary'){tab=`<div class="row"><button class="btn" id="add-itin">${t('addItin')}</button></div>${(tr.itinerary||[]).map((i,idx)=>`<div class="card"><b>${esc(i.date||'')}</b> ${esc(i.title)}<div class="muted">${esc(i.notes||'')}</div><button class="chip" data-del-itin="${idx}">${t('delete')}</button></div>`).join('')||`<p class="muted">${t('noItin')}</p>`}`;}
 else if(detailTab==='expenses'){tab=`<div class="row"><button class="btn primary" id="add-exp">${t('addExpense')}</button></div><table><tr><th>${t('thDate')}</th><th>${t('thItem')}</th><th>${t('thCategory')}</th><th>${t('thAmount')}</th><th></th></tr>${ex.sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(e=>`<tr><td>${e.date||''}</td><td>${esc(e.title)}<div class="muted">${[expenseCity(e),e.notes].filter(Boolean).map(esc).join(' · ')}</div></td><td>${esc(catName(e.category))}</td><td>${fmtMoney(e.amount,e.currency)}${e.fxRate?`<div class="muted">${t('twdApprox',{n:num(e.amount*e.fxRate)})}</div>`:''}</td><td><button class="chip" data-edit-exp="${e.id}">${t('edit')}</button> <button class="chip" data-del-exp="${e.id}">${t('delete')}</button></td></tr>`).join('')}</table>`;}
 else if(detailTab==='media'){tab=`<div class="row"><label class="btn primary">${t('uploadMedia')}<input type="file" id="media-up" accept="image/*" multiple hidden></label></div><div class="media-grid" style="margin-top:12px">${tripMedia(tr.id).map(m=>`<figure><img src="${m.dataUrl}" data-view-media="${m.id}" style="cursor:pointer" alt=""><figcaption>${esc(kindName(m.kind))} · ${esc(m.caption||'')}</figcaption></figure>`).join('')||`<p class="muted">${t('noPhotos')}</p>`}</div>`;}
 else tab=`<div class="card"><h3>${t('summaryH')}</h3><p>${esc(tr.summary||'')}</p><h3>${t('notesH')}</h3><p style="white-space:pre-wrap">${esc(tr.notes||'')}</p></div>`;
 $('#app').innerHTML=`<button class="chip" id="back">${t('backTrips')}</button>
 <div class="detail-cover" style="margin-top:12px">${c?`<img src="${c.dataUrl}" style="${coverStyle(tr)}" alt="">`:esc(countryDisplay(tr.destinations?.[0]?.countryName||'')||t('tripFallback'))}<button class="btn edit-cover" id="edit-cover">${t('editCover')}</button></div>
 <div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(tr.title)}</h2><button class="btn" id="edit-trip">${t('edit')}</button></div>
 <p class="muted">${tr.startDate||t('dateTbd')}${tr.endDate?' – '+tr.endDate:''} · ${tripDays(tr)} ${t('daysUnit')}<br>${(tr.destinations||[]).map(d=>esc(countryDisplay(d.countryName))+(d.cityName?' · '+esc(d.cityName):'')).join(lang()==='en'?', ':'、')}</p>
 <div class="card">${t('totalExpense')}: ${Object.entries(byCur).map(([cur,v])=>fmtMoney(v,cur)).join(lang()==='en'?', ':'、')||t('noneYet')} (${ex.length} ${t('entriesUnit')}${twd?'; '+t('twdApprox',{n:num(twd)}):''})</div>
 <div class="tabs">${[['itinerary',t('tabItinerary')],['expenses',t('tabExpenses')],['media',t('tabMedia',{n:tripMedia(tr.id).length})],['notes',t('tabNotes')]].map(x=>`<button class="chip ${detailTab===x[0]?'active':''}" data-tab="${x[0]}">${x[1]}</button>`).join('')}</div>${tab}`;
 $('#back').onclick=()=>{currentTripId=null;render();};
 $('#edit-trip').onclick=()=>tripForm(tr);
 $('#edit-cover').onclick=()=>coverEditor(tr);
 $$('#app [data-tab]').forEach(b=>b.onclick=()=>{detailTab=b.dataset.tab;render();});
 const ai=$('#add-itin');if(ai)ai.onclick=()=>{modal(`<h2>${t('itinItem')}</h2><label>${t('date')}</label><input id="i-date" type="date"><label>${t('title')}</label><input id="i-title"><label>${t('notes')}</label><textarea id="i-notes" rows="2"></textarea><div class="row"><button class="btn primary" id="i-save">${t('save')}</button><button class="btn" onclick="closeModal()">${t('cancel')}</button></div>`);$('#i-save').onclick=()=>{tr.itinerary=tr.itinerary||[];tr.itinerary.push({date:$('#i-date').value,title:$('#i-title').value,notes:$('#i-notes').value});saveState();closeModal();render();};};
 $$('#app [data-del-itin]').forEach(b=>b.onclick=()=>{tr.itinerary.splice(+b.dataset.delItin,1);saveState();render();});
 const ae=$('#add-exp');if(ae)ae.onclick=()=>expenseForm(tr.id);
 $$('#app [data-edit-exp]').forEach(b=>b.onclick=()=>{const e=state.expenses.find(x=>x.id===b.dataset.editExp);if(e)expenseForm(e.tripId,e,e);});
 $$('#app [data-del-exp]').forEach(b=>b.onclick=()=>{state.expenses=state.expenses.filter(e=>e.id!==b.dataset.delExp);saveState();render();});
 $$('#app [data-view-media]').forEach(img=>img.onclick=()=>openMediaViewer(img.dataset.viewMedia));
 const mu=$('#media-up');if(mu)mu.onchange=async()=>{for(const f of mu.files){state.media.push({id:uid(),tripId:tr.id,kind:'照片',caption:f.name,dataUrl:await fileToDataURL(f)});}saveState();render();toast(t('uploaded'));};}
function expenseForm(tripId,preset={},existing=null){const isEdit=!!existing;
 modal(`<h2>${isEdit?t('editExpense'):t('addExpense').replace('＋ ','').replace('+ ','')}</h2><label>${t('item')}</label><input id="e-title" value="${esc(preset.title||'')}"><label>${t('date')}</label><input id="e-date" type="date" value="${preset.date||''}">
 <div class="row"><div style="flex:1"><label>${t('amount')}</label><input id="e-amount" type="number" step="any" value="${preset.amount??''}"></div><div style="width:120px"><label>${t('currency')}</label><input id="e-cur" value="${esc(preset.currency||'JPY')}"></div></div>
 <div class="row"><div style="flex:1"><label>${t('category')}</label><select id="e-cat">${CATEGORIES.map(c=>`<option value="${c}" ${preset.category===c?'selected':''}>${catName(c)}</option>`).join('')}</select></div><div style="flex:1"><label>${t('city')}</label><input id="e-city" list="e-city-list" value="${esc(expenseCity(preset))}" placeholder="${t('cityPlaceholder')}"><datalist id="e-city-list">${tripCities(tripId).map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div></div>
 <div class="row"><div style="flex:1"><label>${t('twdActualOpt')}</label><input id="e-twd" type="number" step="any" value="${preset.twdAmount??''}"></div><div style="flex:1"><label>${t('fxOpt')}</label><input id="e-fx" type="number" step="any" value="${preset.fxRate??''}"></div></div>
 <label>${t('notes')}</label><input id="e-notes" value="${esc(preset.notes||'')}"><div class="row"><button class="btn primary" id="e-save">${t('save')}</button><button class="btn" onclick="closeModal()">${t('cancel')}</button></div>`);
 $('#e-save').onclick=async()=>{const vals={tripId,title:$('#e-title').value||t('expense'),date:$('#e-date').value||null,amount:parseFloat($('#e-amount').value)||0,currency:$('#e-cur').value.toUpperCase()||'TWD',category:$('#e-cat').value,city:$('#e-city').value.trim(),twdAmount:parseFloat($('#e-twd').value)||null,fxRate:parseFloat($('#e-fx').value)||null,fxSource:$('#e-fx').value?t('manual'):(preset.fxSource||''),fxDate:preset.fxDate||null,notes:$('#e-notes').value};
  if(!vals.twdAmount&&!vals.fxRate&&vals.currency!=='TWD'&&vals.date){try{const r=await (await fetch(`https://api.frankfurter.dev/v2/rate/${vals.currency}/TWD?date=${vals.date}`)).json();if(r.rate){vals.fxRate=r.rate;vals.fxDate=r.date||vals.date;vals.fxSource=t('fxFrankfurter');}}catch(_){}}
  if(isEdit)Object.assign(existing,vals);else state.expenses.push({id:uid(),...vals});
  saveState();closeModal();render();toast(isEdit?t('savedExpense'):t('addedExpense'));};}

/* ---------- 封面編輯與裁切（拖曳＋手勢縮放，無滑桿） ---------- */
function coverEditor(tr){const media=tripMedia(tr.id);
 modal(`<h2>${t('editCover')}</h2><div class="row"><label class="btn primary">${t('uploadNewPhoto')}<input type="file" id="cover-up" accept="image/*" hidden></label><button class="btn" id="cover-remove">${t('removeCover')}</button></div>
 <div class="media-grid" style="margin-top:14px">${media.map(m=>`<figure><img src="${m.dataUrl}" data-cover-pick="${m.id}" style="cursor:pointer;${tr.coverMediaId===m.id?'outline:3px solid var(--accent)':''}" alt=""><figcaption>${esc(kindName(m.kind))}${tr.coverMediaId===m.id?' · '+t('currentCover'):''}</figcaption></figure>`).join('')||`<p class="muted">${t('noTripPhotos')}</p>`}</div>`);
 $$('#modal-root [data-cover-pick]').forEach(img=>img.onclick=()=>cropEditor(tr,state.media.find(m=>m.id===img.dataset.coverPick)));
 $('#cover-remove').onclick=()=>{tr.coverMediaId=null;tr.coverCrop={x:50,y:50,scale:1};saveState();closeModal();render();toast(t('removedCover'));};
 $('#cover-up').onchange=async e=>{const f=e.target.files[0];if(!f)return;const m={id:uid(),tripId:tr.id,kind:'照片',caption:f.name,dataUrl:await fileToDataURL(f)};state.media.push(m);saveState();cropEditor(tr,m);};}
function cropEditor(tr,m){let crop={...(tr.coverMediaId===m.id?tr.coverCrop:{x:50,y:50,scale:1})};
 modal(`<h2>${t('coverCrop')}</h2><p class="muted">${t('cropHint')}</p>
 <div class="crop-stage" id="crop-stage"><img id="crop-img" src="${m.dataUrl}" alt=""></div>
 <div class="crop-previews">${[['coverWall43','4/3'],['tripCard21','2/1']].map(p=>`<div><div class="pv" style="aspect-ratio:${p[1]}"><img class="crop-pv" src="${m.dataUrl}" alt=""></div><div class="muted">${t(p[0])}</div></div>`).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn primary" id="crop-save">${t('saveCover')}</button><button class="btn" id="crop-reset">${t('resetCenter')}</button><button class="btn" onclick="closeModal()">${t('cancel')}</button></div>`);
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
 $('#crop-save').onclick=()=>{tr.coverMediaId=m.id;tr.coverCrop=crop;saveState();closeModal();render();toast(t('updatedCover'));};}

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
function problemGroup(p){if(!p.date)return'grpDateUnclear';if(!p.cityName)return'grpCityTbc';if(p.kind!=='照片'&&p.amount==null)return'grpAmountMissing';return'grpComplete';}
function suggestionText(p){if(p.suggestionTripTitle)return p.suggestionTripTitle+(p.suggestionCity?'・'+p.suggestionCity:'')+(p.suggestionDist!=null?t('kmAway',{n:Math.round(p.suggestionDist)}):'');return p.suggestion||null;}
function renderPending(){const list=state.pending;
 $('#app').innerHTML=`<h2>${t('pendingTitle')}</h2><p class="muted">${t('pendingHint',{done:0,total:list.length})}</p>
 <div class="card"><div class="row"><select id="up-kind" style="width:150px;margin:0">${['收據','票根','照片'].map(k=>`<option value="${k}">${kindName(k)}</option>`).join('')}</select>
 <label class="btn primary">${t('upload')}<input type="file" id="pending-up" accept="image/*" multiple hidden></label>
 <button class="btn" id="pending-manual">${t('manualInput')}</button></div>
 <p class="muted">${t('pendingUploadHint')}</p></div>
 ${list.map(p=>`<div class="card"><div class="row" style="align-items:flex-start">${p.dataUrl?`<img src="${p.dataUrl}" style="width:90px;height:90px;object-fit:cover;border-radius:10px" alt="">`:''}<div style="flex:1"><b>${esc(p.title||kindName(p.kind))}</b><div class="muted">${t(problemGroup(p))} · ${p.date||t('dateTbc')} · ${esc(countryDisplay(p.countryName||''))}${p.cityName?' · '+esc(p.cityName):''}${p.amount!=null?' · '+fmtMoney(p.amount,p.currency):''}</div>${suggestionText(p)?`<div>${t('suggestInto',{s:esc(suggestionText(p))})}</div>`:`<div class="muted">${t('tbcManual')}</div>`}</div><button class="btn primary" data-confirm="${p.id}">${t('confirmEach')}</button><button class="chip" data-del-pending="${p.id}">${t('delete')}</button></div></div>`).join('')||`<div class="card empty">${t('pendingEmpty')}</div>`}`;
 $('#pending-up').onchange=async e=>{const kind=$('#up-kind').value;
  for(const f of e.target.files){const exif=kind==='照片'?await readExif(f):{};const sug=suggestTrip(exif);
   state.pending.push({id:uid(),kind,title:f.name.replace(/\.[^.]+$/,''),dataUrl:await fileToDataURL(f),date:exif.date||null,lat:exif.lat??null,lng:exif.lng??null,
    countryName:sug?sug.dest.countryName:'',cityName:sug?sug.dest.cityName:'',amount:null,currency:'JPY',category:'其他',
    suggestion:null,suggestionTripTitle:sug?sug.trip.title:null,suggestionCity:sug?sug.dest.cityName:'',suggestionDist:sug?sug.dist:null,suggestedTripId:sug?sug.trip.id:null});}
  saveState();render();toast(t('addedPending'));};
 $('#pending-manual').onclick=()=>{state.pending.push({id:uid(),kind:'收據',title:'',dataUrl:null,date:null,countryName:'',cityName:'',amount:null,currency:'JPY',category:'其他',suggestion:null});saveState();render();};
 $$('#app [data-del-pending]').forEach(b=>b.onclick=()=>{state.pending=state.pending.filter(p=>p.id!==b.dataset.delPending);saveState();render();});
 $$('#app [data-confirm]').forEach(b=>b.onclick=()=>confirmPending(state.pending.find(p=>p.id===b.dataset.confirm)));}
function confirmPending(p){modal(`<h2>${t('confirmTitle')}</h2>${p.dataUrl?`<img src="${p.dataUrl}" style="width:100%;max-height:320px;object-fit:contain;border-radius:12px" alt="">`:''}
 ${suggestionText(p)?`<p>${t('suggestInto',{s:esc(suggestionText(p))})}</p>`:`<p class="muted">${t('tbcManual')}</p>`}
 <label>${t('name')}</label><input id="p-title" value="${esc(p.title||'')}">
 <div class="row"><div style="flex:1"><label>${t('country')}</label><input id="p-country" list="country-list" value="${esc(p.countryName||'')}"><datalist id="country-list">${COUNTRIES.map(c=>`<option value="${c[0]}">`).join('')}</datalist></div><div style="flex:1"><label>${t('city')}</label><input id="p-city" list="p-city-list" value="${esc(p.cityName||'')}" placeholder="${t('cityPlaceholder')}"><datalist id="p-city-list">${tripCities(p.suggestedTripId).map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div></div>
 <label>${t('date')}</label><input id="p-date" type="date" value="${p.date||''}">
 ${p.kind==='照片'?'':`<div class="row"><div style="flex:1"><label>${t('amountOpt')}</label><input id="p-amount" type="number" step="any" value="${p.amount??''}"></div><div style="width:120px"><label>${t('currency')}</label><input id="p-cur" value="${p.currency||'JPY'}"></div></div><label>${t('category')}</label><select id="p-cat">${CATEGORIES.map(c=>`<option value="${c}" ${p.category===c?'selected':''}>${catName(c)}</option>`).join('')}</select>`}
 <label>${t('intoTrip')}</label><select id="p-trip"><option value="">${t('pleaseSelect')}</option>${state.trips.map(t=>`<option value="${t.id}" ${p.suggestedTripId===t.id?'selected':''}>${esc(t.title)}</option>`).join('')}<option value="__new">${t('createNewTrip')}</option></select>
 <div class="row"><button class="btn primary" id="p-save">${t('confirmInto')}</button><button class="btn" onclick="closeModal()">${t('later')}</button></div>`);
 $('#p-trip').onchange=()=>{$('#p-city-list').innerHTML=tripCities($('#p-trip').value).map(c=>`<option value="${esc(c)}">`).join('');};
 $('#p-save').onclick=async()=>{let tripId=$('#p-trip').value;if(!tripId)return toast(t('selectTripFirst'));
  const countryName=$('#p-country').value.trim(),cityName=$('#p-city').value.trim(),info=countryInfo(countryName);
  if(tripId==='__new'){const nt={id:uid(),title:$('#p-title').value||(countryName+cityName),startDate:$('#p-date').value||null,endDate:$('#p-date').value||null,status:'confirmed',summary:'',notes:'',coverMediaId:null,coverCrop:{x:50,y:50,scale:1},itinerary:[],destinations:countryName?[{countryName,countryCode:info?info[2]:'',cityName,lat:p.lat??(info?info[3]:null),lng:p.lng??(info?info[4]:null)}]:[]};state.trips.push(nt);tripId=nt.id;}
  const tr=tripById(tripId);
  if(countryName&&!(tr.destinations||[]).some(d=>d.countryName===countryName&&d.cityName===cityName)){tr.destinations=tr.destinations||[];tr.destinations.push({countryName,countryCode:info?info[2]:'',cityName,lat:p.lat??(info?info[3]:null),lng:p.lng??(info?info[4]:null)});}
  if(p.dataUrl)state.media.push({id:uid(),tripId,kind:p.kind,caption:$('#p-title').value,dataUrl:p.dataUrl});
  if(p.kind!=='照片'){const amount=parseFloat($('#p-amount').value);if(!isNaN(amount)){const e={id:uid(),tripId,title:$('#p-title').value||kindName(p.kind),date:$('#p-date').value||null,amount,currency:$('#p-cur').value.toUpperCase()||'JPY',category:$('#p-cat').value,city:cityName,notes:''};
   if(e.currency!=='TWD'&&e.date){try{const r=await (await fetch(`https://api.frankfurter.dev/v2/rate/${e.currency}/TWD?date=${e.date}`)).json();if(r.rate){e.fxRate=r.rate;e.fxDate=r.date||e.date;e.fxSource=t('fxFrankfurter');}}catch(_){}}
   state.expenses.push(e);}}
  state.pending=state.pending.filter(x=>x.id!==p.id);saveState();closeModal();render();toast(t('confirmedInto'));};}

/* ---------- 統計：分類圓餅圖＋A 下拉選單選範圍 ---------- */
const CAT_COLORS={'交通':'#2563eb','住宿':'#7c3aed','餐飲':'#f59e0b','門票活動':'#16a34a','購物':'#e11d48','其他':'#64748b'};
let statsScope={type:'all',value:''}, statsDrillCategory=null;
const expenseTwd=e=>e.twdAmount!=null?e.twdAmount:(e.fxRate?e.amount*e.fxRate:(e.currency==='TWD'?e.amount:null));
const expenseYear=e=>(e.date||tripById(e.tripId)?.startDate||'').slice(0,4);
function expensePlace(e){const tr=tripById(e.tripId);const dests=(tr&&tr.destinations)||[];const text=((e.title||'')+' '+(e.notes||'')).toLowerCase();
 const countries=[...new Set(dests.map(d=>d.countryName).filter(Boolean))];
 const matchedCountries=countries.filter(c=>text.includes(c.toLowerCase())||(countryInfo(c)&&text.includes(countryInfo(c)[1].toLowerCase())));
 const cityField=expenseCity(e);
 if(cityField){const dest=dests.find(d=>d.cityName===cityField);
  const country=dest?dest.countryName:(countries.length===1?countries[0]:(matchedCountries.length===1?matchedCountries[0]:'__unassigned__'));
  return{country,cityKey:country==='__unassigned__'?'__unassigned__/'+cityField:country+'/'+cityField};}
 const country=countries.length===1?countries[0]:(matchedCountries.length===1?matchedCountries[0]:'__unassigned__');
 const cityDests=dests.filter(d=>d.cityName&&(country==='__unassigned__'||d.countryName===country));
 const cities=[...new Map(cityDests.map(d=>[d.countryName+'/'+d.cityName,d])).values()];
 const matchedCities=cities.filter(d=>text.includes(d.cityName.toLowerCase()));
 const city=cities.length===1?cities[0]:(matchedCities.length===1?matchedCities[0]:null);
 return{country,cityKey:city?city.countryName+'/'+city.cityName:'__unassigned__'};}

function scopeOptions(type){
 if(type==='trip')return state.trips.map(tr=>({value:tr.id,label:tr.title}));
 if(type==='year')return [...new Set([...years(),...state.expenses.map(expenseYear).filter(Boolean)])].sort().reverse().map(y=>({value:y,label:y}));
 if(type==='country'){const names=[...new Set(visits().map(v=>v.countryName).filter(Boolean))];
  if(state.expenses.some(e=>expensePlace(e).country==='__unassigned__'))names.push('__unassigned__');
  return names.map(c=>({value:c,label:c==='__unassigned__'?t('unassignedPlace'):countryDisplay(c)}));}
 if(type==='city'){const map=new Map();for(const v of visits())if(v.cityName)map.set(v.countryName+'/'+v.cityName,{value:v.countryName+'/'+v.cityName,label:v.cityName+'（'+countryDisplay(v.countryName)+'）'});
  for(const e of state.expenses){const key=expensePlace(e).cityKey;if(key==='__unassigned__'||map.has(key))continue;
   const slash=key.indexOf('/');const ctry=key.slice(0,slash),city=key.slice(slash+1);
   map.set(key,{value:key,label:city+'（'+(ctry==='__unassigned__'?t('unassignedPlace'):countryDisplay(ctry))+'）'});}
  if(state.expenses.some(e=>expensePlace(e).cityKey==='__unassigned__'))map.set('__unassigned__',{value:'__unassigned__',label:t('unassignedPlace')});
  return [...map.values()];}
 return[];}
function scopedExpenses(){const{type,value}=statsScope;
 if(type==='all')return state.expenses;
 if(type==='trip')return state.expenses.filter(e=>e.tripId===value);
 if(type==='year')return state.expenses.filter(e=>expenseYear(e)===value);
 if(type==='country')return state.expenses.filter(e=>expensePlace(e).country===value);
 if(type==='city')return state.expenses.filter(e=>expensePlace(e).cityKey===value);
 return state.expenses;}
function renderStats(){let body='';
 if(statsTab==='expense'){
  const options=scopeOptions(statsScope.type);
  if(statsScope.type!=='all'&&!options.some(o=>o.value===statsScope.value))statsScope.value=options.length?options[0].value:'';
  const list=scopedExpenses();
  const byCur={},byCat={};let twd=0,missing=0;
  for(const c of CATEGORIES)byCat[c]={twd:0,count:0,byCur:{}};
  for(const e of list){byCur[e.currency]=(byCur[e.currency]||0)+e.amount;
   const cat=byCat[e.category]||(byCat[e.category]={twd:0,count:0,byCur:{}});
   cat.count++;cat.byCur[e.currency]=(cat.byCur[e.currency]||0)+e.amount;
   const v=expenseTwd(e);if(v!=null){cat.twd+=v;twd+=v;}else missing++;}
  const cats=CATEGORIES.filter(c=>byCat[c].count>0).sort((a,b)=>byCat[b].twd-byCat[a].twd);
  const R=78,CIRC=2*Math.PI*R;let acc=0;
  const slices=cats.filter(c=>byCat[c].twd>0&&twd>0).map(c=>{const frac=byCat[c].twd/twd;const len=frac*CIRC;const start=acc;acc+=frac;
   return `<circle class="pie-slice" data-drill-cat="${c}" cx="110" cy="110" r="${R}" fill="none" stroke="${CAT_COLORS[c]}" stroke-width="36" stroke-dasharray="${Math.max(0,len-1.5)} ${CIRC-len+1.5}" transform="rotate(${-90+start*360} 110 110)"><title>${esc(catName(c))} ${Math.round(frac*100)}%</title></circle>`;}).join('');
  const pie=list.length?`<div class="pie-wrap"><svg class="pie-svg" viewBox="0 0 220 220" role="img" aria-label="${t('categoryPie')}">${twd>0?slices:`<circle cx="110" cy="110" r="${R}" fill="none" stroke="var(--border)" stroke-width="36"/>`}</svg><div class="pie-center"><span class="muted">${t('byCategory')}</span><b>TWD ${num(twd)}</b>${missing?`<span class="muted">${t('fxMissing',{n:missing})}</span>`:''}</div></div>`
   :`<p class="muted" style="text-align:center">${t('noScopeExpenses')}</p>`;
  const ranking=cats.map(c=>{const pct=twd>0?Math.round(byCat[c].twd/twd*100)+'%':t('pctTbd');
   const orig=Object.entries(byCat[c].byCur).map(([cur,v])=>fmtMoney(v,cur)).join(lang()==='en'?', ':'、');
   return `<button class="country-row pie-row ${statsDrillCategory===c?'active':''}" data-drill-cat="${c}"><span><i class="pie-dot" style="background:${CAT_COLORS[c]}"></i>${esc(catName(c))}<span class="muted">　${byCat[c].count} ${t('entriesUnit')} · ${esc(orig)}</span></span><span><b>${pct}</b><span class="muted">　TWD ${num(byCat[c].twd)}</span></span></button>`;}).join('');
  const drill=statsDrillCategory&&byCat[statsDrillCategory]?list.filter(e=>e.category===statsDrillCategory).sort((a,b)=>(a.date||'').localeCompare(b.date||'')):[];
  body=`<div class="card"><div class="scope-grid">
   <div><label>${t('scopeType')}</label><select id="scope-type">${[['all','scopeAll'],['trip','scopeTrip'],['year','scopeYear'],['country','scopeCountry'],['city','scopeCity']].map(x=>`<option value="${x[0]}" ${statsScope.type===x[0]?'selected':''}>${t(x[1])}</option>`).join('')}</select></div>
   <div><label>${t('scopeSelect')}</label><select id="scope-value" ${statsScope.type==='all'?'disabled':''}>${statsScope.type==='all'?`<option value="">${t('scopeAllExpenses')}</option>`:options.map(o=>`<option value="${esc(o.value)}" ${o.value===statsScope.value?'selected':''}>${esc(o.label)}</option>`).join('')}</select></div>
  </div>
  <h3>${t('categoryPie')}</h3>${pie}<p class="muted">${t('drillHint')}</p>${ranking}</div>
  ${statsDrillCategory?`<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${t('drillTitle',{cat:catName(statsDrillCategory),n:drill.length})}</h3><button class="chip" id="drill-clear">${t('clearDrill')}</button></div>
   ${drill.map(e=>`<button class="country-row" data-open-exp="${e.id}"><span>${esc(e.title)}<span class="muted">　${e.date||''}${expenseCity(e)?' · '+esc(expenseCity(e)):''}${e.notes?' · '+esc(e.notes):''}</span></span><span>${fmtMoney(e.amount,e.currency)}</span></button>`).join('')||`<p class="muted">${t('noScopeExpenses')}</p>`}</div>`:''}
  <div class="card"><h3>${t('byCurrency')}</h3>${Object.entries(byCur).map(([c,v])=>`<p>${fmtMoney(v,c)}</p>`).join('')||`<p class="muted">${t('noExpenses')}</p>`}<p><b>${t('twdTotal',{n:num(twd)})}</b>${missing?t('fxMissing',{n:missing}):''}</p></div>`;}
 else{body=years().map(y=>{const ts=state.trips.filter(tr=>(tr.startDate||'').startsWith(y));const vs=visits().filter(v=>(v.startDate||'').startsWith(y));
  return `<div class="card"><h3>${y}</h3><p>${t('yearLine',{trips:ts.length,days:ts.reduce((sum,tr)=>sum+tripDays(tr),0),countries:new Set(vs.map(v=>v.countryName)).size,cities:new Set(vs.map(v=>v.cityName)).size})}</p>${ts.map(tr=>`<button class="country-row" data-trip="${tr.id}"><span>${esc(tr.title)}</span><span class="muted">${tr.startDate||''}</span></button>`).join('')}</div>`;}).join('')||`<div class="card empty">${t('noYearRecords')}</div>`;}
 $('#app').innerHTML=`<h2>${t('stats')}</h2><div class="tabs"><button class="chip ${statsTab==='expense'?'active':''}" data-stats="expense">${t('expenseAnalysis')}</button><button class="chip ${statsTab==='year'?'active':''}" data-stats="year">${t('yearReview')}</button></div>${body}
 <div class="card"><h3>${t('exportH')}</h3><div class="row"><button class="btn" id="csv-trips">${t('csvTrips')}</button><button class="btn" id="csv-exp">${t('csvExpenses')}</button><button class="btn" id="csv-places">${t('csvPlaces')}</button></div></div>`;
 $$('#app [data-stats]').forEach(b=>b.onclick=()=>{statsTab=b.dataset.stats;render();});
 $$('#app [data-trip]').forEach(b=>b.onclick=()=>{currentTripId=b.dataset.trip;page='trips';render();});
 const scopeType=$('#scope-type'),scopeValue=$('#scope-value');
 if(scopeType)scopeType.onchange=()=>{statsScope.type=scopeType.value;const opts=scopeOptions(statsScope.type);statsScope.value=opts.length?opts[0].value:'';statsDrillCategory=null;render();};
 if(scopeValue)scopeValue.onchange=()=>{statsScope.value=scopeValue.value;statsDrillCategory=null;render();};
 $$('#app [data-drill-cat]').forEach(el=>el.onclick=()=>{statsDrillCategory=statsDrillCategory===el.dataset.drillCat?null:el.dataset.drillCat;render();});
 const drillClear=$('#drill-clear');if(drillClear)drillClear.onclick=()=>{statsDrillCategory=null;render();};
 $$('#app [data-open-exp]').forEach(b=>b.onclick=()=>openExpenseDetail(b.dataset.openExp));
 const csv=(name,rows)=>download(name,new Blob(['\ufeff'+rows.map(r=>r.map(x=>`"${String(x??'').replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}));
 $('#csv-trips').onclick=()=>csv(t('csvTripsFile'),[[t('csvTripName'),t('csvStart'),t('csvEnd'),t('csvDays'),t('csvPlacesCol')],...state.trips.map(tr=>[tr.title,tr.startDate,tr.endDate,tripDays(tr),(tr.destinations||[]).map(d=>countryDisplay(d.countryName)+' '+d.cityName).join(lang()==='en'?', ':'、')])]);
 $('#csv-exp').onclick=()=>csv(t('csvExpensesFile'),[[t('csvTrip'),t('thDate'),t('thItem'),t('city'),t('thCategory'),t('thAmount'),t('currency'),t('csvFx'),t('csvTwd')],...state.expenses.map(e=>[tripById(e.tripId)?.title||'',e.date,e.title,expenseCity(e),catName(e.category),e.amount,e.currency,e.fxRate||'',e.twdAmount||(e.fxRate?Math.round(e.amount*e.fxRate):'')])]);
 $('#csv-places').onclick=()=>{const g={};for(const v of visits()){const k=v.countryName+'/'+v.cityName;g[k]=(g[k]||0)+1;}csv(t('csvPlacesFile'),[[t('country'),t('city'),t('csvVisits')],...Object.entries(g).map(([k,n])=>{const parts=k.split('/');return[countryDisplay(parts[0]),parts.slice(1).join('/'),n];})]);};}

/* ---------- 搜尋加強：進階篩選／收據文字／模糊別名／分組跳檢視 ---------- */
const SEARCH_ALIASES=[
 ['唐吉訶德','唐吉','ドン・キホーテ','ドンキ','don quijote','donki'],
 ['日本環球影城','環球影城','usj','ユニバーサル・スタジオ・ジャパン','universal studios japan'],
 ['無印良品','無印','muji'],['唐吉訶德御徒町','御徒町'],
 ['bic camera','ビックカメラ','bic'],['優衣庫','uniqlo','ユニクロ'],
 ['全家','familymart','ファミリーマート'],['羅森','lawson','ローソン'],['7-eleven','711','セブン'],
 ['東京','tokyo','とうきょう'],['大阪','osaka','おおさか'],['京都','kyoto','きょうと'],
 ['河口湖','kawaguchiko'],['富士山','fuji','ふじさん'],['澀谷','shibuya','しぶや'],['淺草','asakusa','あさくさ'],
 ['成田機場','成田','narita'],['關西機場','關空','kansai'],['章魚燒','たこ焼','takoyaki'],
 ['相機','camera','カメラ'],['地鐵','subway','metro','地下鉄'],['巴士','bus','バス'],
 ['日本','japan','にほん'],['台灣','taiwan'],['韓國','korea'],['美國','usa','america']];
const normText=s=>String(s??'').toLowerCase().normalize('NFKC').replace(/[\s\-_・·.,，。:：;；/\\|()（）\[\]【】'"'"'’‘]+/g,'');
function editDist(a,b){if(Math.abs(a.length-b.length)>2)return 99;const dp=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);for(let j=0;j<=b.length;j++)dp[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return dp[a.length][b.length];}
function isSubseq(q,h){let i=0;for(const ch of h)if(ch===q[i])i++;return i>=q.length;}
function queryTerms(q){const nq=normText(q);if(!nq)return[];const terms=new Set([nq]);
 for(const group of SEARCH_ALIASES){const ng=group.map(normText);if(ng.some(a=>a===nq||a.includes(nq)||nq.includes(a)))ng.forEach(a=>terms.add(a));}
 return[...terms];}
function textMatches(haystack,q){const terms=queryTerms(q);if(!terms.length)return true;const h=normText(haystack);if(!h)return false;
 return terms.some(term=>h.includes(term)||(term.length>=3&&isSubseq(term,h))||(term.length>=4&&h.split(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff]+/).some(w=>w.length>=4&&editDist(term,w)<=(term.length>6?2:1))));}
function expensePasses(e,f){if(f.year!=='all'&&!(e.date||'').startsWith(f.year))return false;
 if(f.from&&(!e.date||e.date<f.from))return false;if(f.to&&(!e.date||e.date>f.to))return false;
 if(f.category!=='all'&&e.category!==f.category)return false;
 if(f.min!==''&&e.amount<parseFloat(f.min))return false;if(f.max!==''&&e.amount>parseFloat(f.max))return false;return true;}
function searchAll(f){const q=f.q||'';
 const trips=state.trips.filter(tr=>textMatches([tr.title,tr.summary,tr.notes,tr.startDate,tr.endDate,...(tr.destinations||[]).flatMap(d=>[d.countryName,countryDisplay(d.countryName),d.cityName])].join(' '),q));
 const expenses=state.expenses.filter(e=>expensePasses(e,f)&&textMatches([e.title,e.notes,expenseCity(e),e.category,catName(e.category),e.currency,e.date,tripById(e.tripId)?.title].join(' '),q));
 const media=state.media.filter(m=>textMatches([m.caption,kindName(m.kind),m.kind,tripById(m.tripId)?.title].join(' '),q));
 const pending=state.pending.filter(p=>textMatches([p.title,p.countryName,p.cityName,p.category,p.date,p.amount!=null?String(p.amount):''].join(' '),q));
 const placeMap=new Map();for(const v of visits()){const key=v.countryName+'/'+(v.cityName||'');if(!placeMap.has(key))placeMap.set(key,{...v,count:0});placeMap.get(key).count++;}
 const places=[...placeMap.values()].filter(v=>textMatches([v.countryName,countryDisplay(v.countryName),v.cityName].join(' '),q));
 return{trips,expenses,media,pending,places};}
function openExpenseDetail(id){const e=state.expenses.find(x=>x.id===id);if(!e)return;const tr=tripById(e.tripId);
 const related=state.media.filter(m=>m.id===e.mediaId||(m.tripId===e.tripId&&m.caption&&textMatches(m.caption,e.title)));
 modal(`<h2>${t('expenseDetail')}</h2><div class="card"><b>${esc(e.title)}</b>
 <p>${fmtMoney(e.amount,e.currency)} · ${esc(catName(e.category))} · ${e.date||t('dateTbd')}${expenseCity(e)?' · '+esc(expenseCity(e)):''}</p>
 ${e.twdAmount?`<p>${t('twdApprox',{n:num(e.twdAmount)})}</p>`:e.fxRate?`<p>${t('twdApprox',{n:num(e.amount*e.fxRate)})}</p>`:''}
 ${e.notes?`<p class="muted">${esc(e.notes)}</p>`:''}${tr?`<p class="muted">${esc(tr.title)}</p>`:''}</div>
 ${related.length?`<h3>${t('relatedMedia')}</h3><div class="media-grid">${related.map(m=>`<figure><img src="${m.dataUrl}" data-view-media="${m.id}" style="cursor:pointer" alt=""><figcaption>${esc(kindName(m.kind))} · ${esc(m.caption||'')}</figcaption></figure>`).join('')}</div>`:''}
 <div class="row" style="margin-top:14px"><button class="btn" id="exp-edit">${t('editExpense')}</button>${tr?`<button class="btn primary" id="exp-go-trip">${t('viewTrip')}</button>`:''}<button class="btn" onclick="closeModal()">${t('close')}</button></div>`);
 $('#exp-edit').onclick=()=>expenseForm(e.tripId,e,e);
 $$('#modal-root [data-view-media]').forEach(img=>img.onclick=()=>openMediaViewer(img.dataset.viewMedia));
 const goBtn=$('#exp-go-trip');if(goBtn)goBtn.onclick=()=>{closeModal();currentTripId=e.tripId;detailTab='expenses';page='trips';render();};}
function openMediaViewer(id){const m=state.media.find(x=>x.id===id);if(!m)return;const siblings=tripMedia(m.tripId);const idx=siblings.findIndex(x=>x.id===id);const tr=tripById(m.tripId);
 modal(`<h2>${t('mediaDetail')}</h2><img src="${m.dataUrl}" style="width:100%;max-height:62vh;object-fit:contain;border-radius:12px;background:#000" alt="">
 <p><b>${esc(kindName(m.kind))}</b> · ${esc(m.caption||'')}</p>${tr?`<p class="muted">${esc(tr.title)}</p>`:''}
 <div class="row">${siblings.length>1?`<button class="btn" id="mv-prev">${t('prevPhoto')}</button><button class="btn" id="mv-next">${t('nextPhoto')}</button>`:''}${tr?`<button class="btn primary" id="mv-go-trip">${t('viewTrip')}</button>`:''}<button class="btn" onclick="closeModal()">${t('close')}</button></div>`);
 const prev=$('#mv-prev'),next=$('#mv-next');
 if(prev)prev.onclick=()=>openMediaViewer(siblings[(idx-1+siblings.length)%siblings.length].id);
 if(next)next.onclick=()=>openMediaViewer(siblings[(idx+1)%siblings.length].id);
 const goBtn=$('#mv-go-trip');if(goBtn)goBtn.onclick=()=>{closeModal();currentTripId=m.tripId;detailTab='media';page='trips';render();};}
function renderSearch(){const f=searchFilters;const r=searchAll(f);
 const byCur={};for(const e of r.expenses)byCur[e.currency]=(byCur[e.currency]||0)+e.amount;
 const totalStr=Object.entries(byCur).map(([c,v])=>fmtMoney(v,c)).join(lang()==='en'?', ':'、')||fmtMoney(0,'TWD');
 const expenseYears=[...new Set([...years(),...state.expenses.map(e=>(e.date||'').slice(0,4)).filter(Boolean)])].sort().reverse();
 const group=(title,items,html)=>items.length?`<h3>${title}（${items.length}）</h3>${html}`:'';
 $('#app').innerHTML=`<h2>${t('search')}</h2><p class="muted">${t('searchHint')}</p>
 <div class="card"><label>${t('searchKeyword')}</label><input id="s-q" placeholder="${t('searchPlaceholder')}" value="${esc(f.q)}">
 <div class="search-grid">
 <div><label>${t('searchYear')}</label><select id="s-year"><option value="all" ${f.year==='all'?'selected':''}>${t('allYears')}</option>${expenseYears.map(y=>`<option value="${y}" ${f.year===y?'selected':''}>${y}</option>`).join('')}</select></div>
 <div><label>${t('category')}</label><select id="s-cat"><option value="all" ${f.category==='all'?'selected':''}>${t('allCategories')}</option>${CATEGORIES.map(c=>`<option value="${c}" ${f.category===c?'selected':''}>${catName(c)}</option>`).join('')}</select></div>
 <div><label>${t('searchFrom')}</label><input id="s-from" type="date" value="${f.from}"></div>
 <div><label>${t('searchTo')}</label><input id="s-to" type="date" value="${f.to}"></div>
 <div><label>${t('searchMinAmt')}</label><input id="s-min" type="number" step="any" value="${esc(f.min)}"></div>
 <div><label>${t('searchMaxAmt')}</label><input id="s-max" type="number" step="any" value="${esc(f.max)}"></div>
 </div>
 <div class="row"><button class="btn primary" id="s-go">${t('applySearch')}</button><button class="btn" id="s-clear">${t('clearFilters')}</button></div></div>
 <div class="card"><b>${t('expenseSummary',{n:r.expenses.length,total:totalStr})}</b></div>
 ${group(t('grpTrips'),r.trips,`<div class="grid">${r.trips.map(tripCard).join('')}</div>`)}
 ${group(t('grpExpenses'),r.expenses,r.expenses.map(e=>`<button class="country-row" data-open-exp="${e.id}"><span>${esc(e.title)}<span class="muted">　${e.date||''} · ${esc(catName(e.category))}${expenseCity(e)?' · '+esc(expenseCity(e)):''}${e.notes?' · '+esc(e.notes):''}</span></span><span>${fmtMoney(e.amount,e.currency)}</span></button>`).join(''))}
 ${group(t('grpMedia'),r.media,`<div class="media-grid">${r.media.map(m=>`<figure><img src="${m.dataUrl}" data-view-media="${m.id}" style="cursor:pointer" alt=""><figcaption>${esc(kindName(m.kind))} · ${esc(m.caption||'')}</figcaption></figure>`).join('')}</div>`)}
 ${group(t('grpPending'),r.pending,r.pending.map(p=>`<button class="country-row" data-open-pending="${p.id}"><span>${esc(p.title||kindName(p.kind))}<span class="muted">　${p.date||t('dateTbc')} · ${esc(countryDisplay(p.countryName||''))}${p.cityName?' · '+esc(p.cityName):''}</span></span><span>${p.amount!=null?fmtMoney(p.amount,p.currency):''}</span></button>`).join(''))}
 ${group(t('grpPlaces'),r.places,r.places.map((v,i)=>`<button class="country-row" data-open-place="${i}"><span>${esc(countryDisplay(v.countryName))}${v.cityName?' · '+esc(v.cityName):''}</span><span class="muted">${v.count} ${t('timesUnit')}</span></button>`).join(''))}
 ${(!r.trips.length&&!r.expenses.length&&!r.media.length&&!r.pending.length&&!r.places.length)?`<div class="card empty">${t('noResults')}</div>`:''}`;
 const apply=()=>{searchFilters={q:$('#s-q').value.trim(),year:$('#s-year').value,from:$('#s-from').value,to:$('#s-to').value,category:$('#s-cat').value,min:$('#s-min').value,max:$('#s-max').value};render();};
 $('#s-go').onclick=apply;
 $('#s-q').addEventListener('keydown',e=>{if(e.key==='Enter')apply();});
 ['s-year','s-cat','s-from','s-to'].forEach(id=>$('#'+id).onchange=apply);
 $('#s-clear').onclick=()=>{searchFilters={q:'',year:'all',from:'',to:'',category:'all',min:'',max:''};render();};
 $$('#app [data-trip]').forEach(b=>b.onclick=()=>{currentTripId=b.dataset.trip;detailTab='itinerary';page='trips';render();});
 $$('#app [data-open-exp]').forEach(b=>b.onclick=()=>openExpenseDetail(b.dataset.openExp));
 $$('#app [data-view-media]').forEach(img=>img.onclick=()=>openMediaViewer(img.dataset.viewMedia));
 $$('#app [data-open-pending]').forEach(b=>b.onclick=()=>{page='pending';render();confirmPending(state.pending.find(p=>p.id===b.dataset.openPending));});
 $$('#app [data-open-place]').forEach(b=>b.onclick=()=>{const v=r.places[+b.dataset.openPlace];if(v&&v.lat!=null)pendingGlobeFocus={lat:v.lat,lng:v.lng};page='footprint';render();});}

/* ---------- 主題與備份 ---------- */
function renderTheme(){$('#app').innerHTML=`<h2>${t('theme')}</h2><div class="theme-grid">${Object.entries(THEMES).map(([k,th])=>`<button class="theme-card ${settings().theme===k?'active':''}" data-theme="${k}"><span class="swatches"><i style="background:${th.bg}"></i><i style="background:${th.visited}"></i><i style="background:${th.city}"></i></span>${themeName(k)}${settings().theme===k?t('inUse'):''}</button>`).join('')}</div>
 <div class="card" style="margin-top:14px"><h3>${t('globeSpeed')}</h3><p class="muted">${t('speedHint')}</p><input type="range" id="speed" min="1" max="10" step="0.1" value="${settings().globeSpeed||1}"><p><b id="speed-val">${(settings().globeSpeed||1).toFixed(1)} ${t('speedUnit')}</b></p></div>
 <div class="card"><h3>${t('language')}</h3><div class="row"><button class="chip ${lang()==='zh'?'active':''}" data-lang="zh">${t('langZh')}</button><button class="chip ${lang()==='en'?'active':''}" data-lang="en">${t('langEn')}</button></div></div>
 <div class="card"><h3>${t('backupRestore')}</h3><p class="muted">${t('backupHint')}</p>
 <div class="row"><button class="btn primary" id="backup">${t('exportBackup')}</button><label class="btn">${t('restoreBackup')}<input type="file" id="restore" accept=".zip" hidden></label></div></div>`;
 $$('#app [data-theme]').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.theme,true);renderTheme();});
 $$('#app [data-lang]').forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
 $('#speed').oninput=e=>{settings().globeSpeed=parseFloat(e.target.value);$('#speed-val').textContent=settings().globeSpeed.toFixed(1)+' '+t('speedUnit');saveState();};
 $('#backup').onclick=exportBackup;
 $('#restore').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);};}
async function sha256(buf){const h=await crypto.subtle.digest('SHA-256',buf);return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function exportBackup(){if(typeof JSZip==='undefined')return toast(t('backupNotLoaded'));
 const zip=new JSZip();const mediaMeta=[];
 for(const m of state.media){const blob=await (await fetch(m.dataUrl)).blob();const ext=(blob.type.split('/')[1]||'jpg').replace('jpeg','jpg');const path=`media/${m.id}.${ext}`;zip.file(path,blob);mediaMeta.push({id:m.id,path,sha256:await sha256(await blob.arrayBuffer())});}
 const data={format:'travel-record-backup',version:1,trips:state.trips,expenses:state.expenses,media:state.media.map(({dataUrl,...m})=>m),pending:state.pending.map(({dataUrl,...p})=>p),settings:state.settings};
 zip.file('data.json',JSON.stringify(data,null,2));
 zip.file('manifest.json',JSON.stringify({format:'travel-record-backup',version:1,createdAt:new Date().toISOString(),media:mediaMeta},null,2));
 download(t('backupFile'),await zip.generateAsync({type:'blob'}));toast(t('exportedBackup'));}
async function importBackup(file){if(typeof JSZip==='undefined')return toast(t('backupNotLoaded'));
 try{const zip=await JSZip.loadAsync(file);const dataFile=zip.file('data.json');if(!dataFile)throw new Error(t('noDataJson'));
  const data=JSON.parse(await dataFile.async('string'));const manifest=zip.file('manifest.json')?JSON.parse(await zip.file('manifest.json').async('string')):null;
  if(!confirm(t('restorePreview',{trips:data.trips?.length||0,expenses:data.expenses?.length||0,media:data.media?.length||0,ver:data.version||manifest?.version||'?'})))return;
  const media=[];for(const m of data.media||[]){const meta=manifest?.media?.find(x=>x.id===m.id);const f=meta?zip.file(meta.path):Object.values(zip.files).find(x=>x.name.startsWith('media/'+m.id+'.'));
   let dataUrl=m.dataUrl||null;if(f){const blob=await f.async('blob');dataUrl=await fileToDataURL(new File([blob],'media',{type:blob.type||'image/jpeg'}));}
   if(dataUrl)media.push({...m,dataUrl});}
  state={trips:data.trips||[],expenses:data.expenses||[],media,pending:data.pending||[],settings:Object.assign({theme:'minimal',globeSpeed:1,tripView:'yearCards',lang:'zh'},data.settings)};
  await saveState();applyTheme(settings().theme);render();toast(t('restoredBackup'));
 }catch(e){toast(t('restoreFailed',{msg:e.message}),4000);}}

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
 else if(page==='search')renderSearch();
 else renderTheme();window.scrollTo(0,0);}
$$('#tabbar button').forEach(b=>b.onclick=()=>go(b.dataset.page));
const langBtn=$('#btn-lang');if(langBtn)langBtn.onclick=()=>setLang(lang()==='en'?'zh':'en');
$('#btn-search').onclick=()=>{page='search';currentTripId=null;render();};
(async()=>{await loadState();document.body.dataset.theme=settings().theme||'minimal';applyStaticLang();render();
 if('serviceWorker' in navigator){try{await navigator.serviceWorker.register('sw.js');}catch(e){console.warn(e);}}})();
