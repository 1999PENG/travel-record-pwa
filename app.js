'use strict';
/* 旅遊紀錄 PWA 版：資料只存裝置本機 IndexedDB，首次開啟為空狀態。 */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATEGORIES=['交通','住宿','餐飲','門票活動','購物','其他'];
/* 四套主題（深海行程／鐵道時刻表／山林手帳／城市紅磚）各淺色與深色，色票嚴格照主題規格；元件只引用變數名稱 */
const THEMES={
deepsea:{light:{bg:'#F5F8F8',surface:'#FFFFFF',text:'#14282D',textMuted:'#4F666C',soft:'#DCEBEC',main:'#0E5A6B',onMain:'#FFFFFF',accent:'#FF6B4A',onAccent:'#14282D',ocean:'#D6E7EA',land:'#F9FAF8',mapLine:'#A9BFC3',visit1:'#6FAFB5',visit2:'#2F8190',visit3:'#0E5A6B',city:'#FF6B4A',cityRing:'#FFFFFF',success:'#2F7D4F',warning:'#8F5B0A',danger:'#C53030'},
dark:{bg:'#0F1B1F',surface:'#17282D',text:'#E6F0F1',textMuted:'#9FB5BA',soft:'#22383F',main:'#5FC1CC',onMain:'#0F1B1F',accent:'#FF8A6E',onAccent:'#0F1B1F',ocean:'#163740',land:'#2A4248',mapLine:'#48666D',visit1:'#2F7D87',visit2:'#5FC1CC',visit3:'#A5E3E9',city:'#FF8A6E',cityRing:'#FFFFFF',success:'#7FD3A0',warning:'#F0B95A',danger:'#FF8A8A'}},
rail:{light:{bg:'#F7F8FC',surface:'#FFFFFF',text:'#171A2E',textMuted:'#555A78',soft:'#E6E9F7',main:'#25327A',onMain:'#FFFFFF',accent:'#FFC83D',onAccent:'#171A2E',ocean:'#DDE2F5',land:'#FFFFFF',mapLine:'#AEB6DD',visit1:'#8C97D6',visit2:'#4A58B0',visit3:'#25327A',city:'#FFC83D',cityRing:'#FFFFFF',success:'#2F7D4F',warning:'#8F5B0A',danger:'#C53030'},
dark:{bg:'#10122A',surface:'#1B1E3D',text:'#E8EAF8',textMuted:'#A9AECF',soft:'#2A2E5A',main:'#9AA6F0',onMain:'#10122A',accent:'#FFD466',onAccent:'#10122A',ocean:'#1C2150',land:'#2F3566',mapLine:'#525A96',visit1:'#5560B0',visit2:'#9AA6F0',visit3:'#C9D0FF',city:'#FFD466',cityRing:'#FFFFFF',success:'#7FD3A0',warning:'#F0B95A',danger:'#FF8A8A'}},
forest:{light:{bg:'#F7F9F4',surface:'#FFFFFF',text:'#1E2A22',textMuted:'#546358',soft:'#E4EDD6',main:'#2F5D45',onMain:'#FFFFFF',accent:'#C2356A',onAccent:'#FFFFFF',ocean:'#D9E8E5',land:'#F6F4E6',mapLine:'#B4C2A8',visit1:'#85B597',visit2:'#4F8A66',visit3:'#2F5D45',city:'#C2356A',cityRing:'#FFFFFF',success:'#2F7D4F',warning:'#8F5B0A',danger:'#C53030'},
dark:{bg:'#121C16',surface:'#1C2A21',text:'#E8F0E6',textMuted:'#A5B8A8',soft:'#2A3D30',main:'#8CC9A0',onMain:'#121C16',accent:'#F07AA6',onAccent:'#121C16',ocean:'#183033',land:'#2E4034',mapLine:'#4E6A55',visit1:'#4F8A66',visit2:'#8CC9A0',visit3:'#C4EBD0',city:'#F07AA6',cityRing:'#FFFFFF',success:'#7FD3A0',warning:'#F0B95A',danger:'#FF8A8A'}},
city:{light:{bg:'#F3F3F2',surface:'#FFFFFF',text:'#1F2226',textMuted:'#55595F',soft:'#ECE2E0',main:'#A8322A',onMain:'#FFFFFF',accent:'#24272C',onAccent:'#FFFFFF',ocean:'#DADCDD',land:'#FAFAF9',mapLine:'#AFB2B5',visit1:'#D98C7E',visit2:'#B8483C',visit3:'#7F221C',city:'#24272C',cityRing:'#FFFFFF',success:'#2F7D4F',warning:'#8F5B0A',danger:'#C53030'},
dark:{bg:'#15161A',surface:'#212328',text:'#EDEDEE',textMuted:'#ACAFB5',soft:'#33353B',main:'#E0705F',onMain:'#15161A',accent:'#EDEDEE',onAccent:'#15161A',ocean:'#22252B',land:'#3A3E45',mapLine:'#5A5F68',visit1:'#9A463D',visit2:'#E0705F',visit3:'#F6B3A8',city:'#FFFFFF',cityRing:'#15161A',success:'#7FD3A0',warning:'#F0B95A',danger:'#FF8A8A'}}};
const LEGACY_THEMES={light:['deepsea','light'],darkmap:['deepsea','dark'],passport:['forest','light'],minimal:['rail','light']};
function normalizeThemeSettings(s){s=s||{};if(LEGACY_THEMES[s.theme]){[s.theme,s.mode]=LEGACY_THEMES[s.theme];}if(!THEMES[s.theme])s.theme='deepsea';if(s.mode!=='dark')s.mode='light';return s;}
const currentTheme=()=>{normalizeThemeSettings(settings());return THEMES[settings().theme][settings().mode];};
/* 常見國家：中文名、英文名（對應 Natural Earth）、ISO 代碼、首都座標（城市未填座標時備援） */
const COUNTRIES=[['日本','Japan','JP',35.68,139.69],['台灣','Taiwan','TW',25.03,121.56],['韓國','South Korea','KR',37.57,126.98],['中國','China','CN',39.9,116.4],['香港','Hong Kong','HK',22.32,114.17],['泰國','Thailand','TH',13.76,100.5],['越南','Vietnam','VN',21.03,105.85],['新加坡','Singapore','SG',1.35,103.82],['馬來西亞','Malaysia','MY',3.14,101.69],['印尼','Indonesia','ID',-6.2,106.85],['菲律賓','Philippines','PH',14.6,120.98],['澳洲','Australia','AU',-35.28,149.13],['紐西蘭','New Zealand','NZ',-41.29,174.78],['美國','United States of America','US',38.9,-77.04],['加拿大','Canada','CA',45.42,-75.7],['英國','United Kingdom','GB',51.51,-0.13],['法國','France','FR',48.86,2.35],['德國','Germany','DE',52.52,13.4],['義大利','Italy','IT',41.9,12.5],['西班牙','Spain','ES',40.42,-3.7],['葡萄牙','Portugal','PT',38.72,-9.14],['荷蘭','Netherlands','NL',52.37,4.9],['瑞士','Switzerland','CH',46.95,7.45],['奧地利','Austria','AT',48.21,16.37],['捷克','Czechia','CZ',50.08,14.44],['希臘','Greece','GR',37.98,23.73],['土耳其','Turkey','TR',39.93,32.86],['冰島','Iceland','IS',64.15,-21.94],['挪威','Norway','NO',59.91,10.75],['瑞典','Sweden','SE',59.33,18.07],['芬蘭','Finland','FI',60.17,24.94],['丹麥','Denmark','DK',55.68,12.57],['愛爾蘭','Ireland','IE',53.35,-6.26],['波蘭','Poland','PL',52.23,21.01],['匈牙利','Hungary','HU',47.5,19.04],['克羅埃西亞','Croatia','HR',45.81,15.98],['埃及','Egypt','EG',30.04,31.24],['摩洛哥','Morocco','MA',33.97,-6.85],['南非','South Africa','ZA',-25.75,28.19],['墨西哥','Mexico','MX',19.43,-99.13],['巴西','Brazil','BR',-15.79,-47.88],['阿根廷','Argentina','AR',-34.6,-58.38],['秘魯','Peru','PE',-12.05,-77.04],['智利','Chile','CL',-33.45,-70.67],['印度','India','IN',28.61,77.21],['尼泊爾','Nepal','NP',27.71,85.32],['斯里蘭卡','Sri Lanka','LK',6.93,79.86],['阿拉伯聯合大公國','United Arab Emirates','AE',24.45,54.38],['卡達','Qatar','QA',25.29,51.53]];
const countryInfo=name=>COUNTRIES.find(c=>c[0]===name||c[1]===name||c[2]===name)||null;
/* 各國主要城市（內建離線清單；格式：繁體中文名|English name） */
const CITY_CATALOG_RAW={
JP:'東京|Tokyo;大阪|Osaka;京都|Kyoto;奈良|Nara;神戶|Kobe;札幌|Sapporo;青森|Aomori;盛岡|Morioka;仙台|Sendai;秋田|Akita;山形|Yamagata;福島|Fukushima;水戶|Mito;宇都宮|Utsunomiya;前橋|Maebashi;埼玉|Saitama;千葉|Chiba;橫濱|Yokohama;新潟|Niigata;富山|Toyama;金澤|Kanazawa;福井|Fukui;甲府|Kofu;長野|Nagano;岐阜|Gifu;靜岡|Shizuoka;名古屋|Nagoya;津|Tsu;大津|Otsu;和歌山|Wakayama;鳥取|Tottori;松江|Matsue;岡山|Okayama;廣島|Hiroshima;山口|Yamaguchi;德島|Tokushima;高松|Takamatsu;松山|Matsuyama;高知|Kochi;福岡|Fukuoka;佐賀|Saga;長崎|Nagasaki;熊本|Kumamoto;大分|Oita;宮崎|Miyazaki;鹿兒島|Kagoshima;那霸|Naha;函館|Hakodate;旭川|Asahikawa;小樽|Otaru;釧路|Kushiro;帶廣|Obihiro;會津若松|Aizu-Wakamatsu;日光|Nikko;鎌倉|Kamakura;箱根|Hakone;河口湖|Kawaguchiko;富士吉田|Fujiyoshida;輕井澤|Karuizawa;松本|Matsumoto;高山|Takayama;熱海|Atami;伊東|Ito;下田|Shimoda;伊勢|Ise;宇治|Uji;姬路|Himeji;倉敷|Kurashiki;尾道|Onomichi;廿日市|Hatsukaichi;別府|Beppu;由布院|Yufuin;石垣|Ishigaki;宮古島|Miyakojima',
TW:'台北|Taipei;新北|New Taipei;桃園|Taoyuan;台中|Taichung;台南|Tainan;高雄|Kaohsiung;基隆|Keelung;新竹|Hsinchu;嘉義|Chiayi;宜蘭|Yilan;花蓮|Hualien;台東|Taitung;屏東|Pingtung;南投|Nantou;彰化|Changhua;雲林|Yunlin;苗栗|Miaoli;澎湖|Penghu;金門|Kinmen;連江|Lienchiang',
KR:'首爾|Seoul;釜山|Busan;仁川|Incheon;大邱|Daegu;大田|Daejeon;光州|Gwangju;蔚山|Ulsan;水原|Suwon;濟州|Jeju;慶州|Gyeongju;全州|Jeonju;江陵|Gangneung;束草|Sokcho;麗水|Yeosu;浦項|Pohang;昌原|Changwon;清州|Cheongju',
CN:'北京|Beijing;上海|Shanghai;廣州|Guangzhou;深圳|Shenzhen;成都|Chengdu;重慶|Chongqing;杭州|Hangzhou;南京|Nanjing;武漢|Wuhan;西安|Xian;蘇州|Suzhou;天津|Tianjin;長沙|Changsha;鄭州|Zhengzhou;青島|Qingdao;大連|Dalian;廈門|Xiamen;昆明|Kunming;哈爾濱|Harbin;瀋陽|Shenyang;濟南|Jinan;福州|Fuzhou;合肥|Hefei;南昌|Nanchang;貴陽|Guiyang;南寧|Nanning;太原|Taiyuan;石家莊|Shijiazhuang;長春|Changchun;蘭州|Lanzhou;海口|Haikou;三亞|Sanya;桂林|Guilin;麗江|Lijiang;大理|Dali;張家界|Zhangjiajie',
HK:'香港|Hong Kong;九龍|Kowloon;新界|New Territories',
TH:'曼谷|Bangkok;清邁|Chiang Mai;普吉|Phuket;芭達雅|Pattaya;大城|Ayutthaya;喀比|Krabi;華欣|Hua Hin;蘇美島|Koh Samui;清萊|Chiang Rai;北碧|Kanchanaburi;素可泰|Sukhothai;烏隆他尼|Udon Thani;孔敬|Khon Kaen;合艾|Hat Yai',
VN:'河內|Hanoi;胡志明市|Ho Chi Minh City;峴港|Da Nang;會安|Hoi An;順化|Hue;芽莊|Nha Trang;大叻|Da Lat;富國島|Phu Quoc;芹苴|Can Tho;下龍|Ha Long;沙壩|Sapa;寧平|Ninh Binh;美奈|Mui Ne;頭頓|Vung Tau',
SG:'新加坡|Singapore',
MY:'吉隆坡|Kuala Lumpur;檳城|Penang;新山|Johor Bahru;馬六甲|Malacca;怡保|Ipoh;古晉|Kuching;亞庇|Kota Kinabalu;蘭卡威|Langkawi;布城|Putrajaya;莎阿南|Shah Alam',
ID:'雅加達|Jakarta;登巴薩|Denpasar;日惹|Yogyakarta;泗水|Surabaya;萬隆|Bandung;棉蘭|Medan;望加錫|Makassar;三寶瓏|Semarang;巨港|Palembang;巴淡|Batam;馬塔蘭|Mataram;烏布|Ubud;庫塔|Kuta',
PH:'馬尼拉|Manila;宿霧|Cebu;納卯|Davao;奎松|Quezon City;馬卡蒂|Makati;帕賽|Pasay;克拉克|Clark;碧瑤|Baguio;怡朗|Iloilo;巴科洛德|Bacolod;卡加延德奧羅|Cagayan de Oro;公主港|Puerto Princesa;長灘島|Boracay',
AU:'雪梨|Sydney;墨爾本|Melbourne;布里斯本|Brisbane;伯斯|Perth;阿德雷德|Adelaide;坎培拉|Canberra;黃金海岸|Gold Coast;凱恩斯|Cairns;荷巴特|Hobart;達爾文|Darwin;紐卡索|Newcastle;臥龍崗|Wollongong;吉朗|Geelong;陽光海岸|Sunshine Coast;湯斯維爾|Townsville;愛麗絲泉|Alice Springs;拜倫灣|Byron Bay',
NZ:'奧克蘭|Auckland;威靈頓|Wellington;基督城|Christchurch;漢密爾頓|Hamilton;陶朗加|Tauranga;但尼丁|Dunedin;皇后鎮|Queenstown;羅托魯瓦|Rotorua;納皮爾|Napier;尼爾森|Nelson;因弗卡吉爾|Invercargill',
US:'紐約|New York;洛杉磯|Los Angeles;芝加哥|Chicago;休士頓|Houston;鳳凰城|Phoenix;費城|Philadelphia;聖安東尼奧|San Antonio;聖地牙哥|San Diego;達拉斯|Dallas;奧斯汀|Austin;傑克遜維爾|Jacksonville;沃思堡|Fort Worth;哥倫布|Columbus;夏洛特|Charlotte;舊金山|San Francisco;印第安納波利斯|Indianapolis;西雅圖|Seattle;丹佛|Denver;華盛頓|Washington;波士頓|Boston;納什維爾|Nashville;拉斯維加斯|Las Vegas;波特蘭|Portland;底特律|Detroit;孟菲斯|Memphis;密爾瓦基|Milwaukee;巴爾的摩|Baltimore;阿爾伯克基|Albuquerque;土桑|Tucson;梅薩|Mesa;沙加緬度|Sacramento;亞特蘭大|Atlanta;堪薩斯城|Kansas City;奧馬哈|Omaha;科羅拉多泉|Colorado Springs;邁阿密|Miami;奧克蘭|Oakland;明尼亞波利斯|Minneapolis;塔爾薩|Tulsa;阿靈頓|Arlington;坦帕|Tampa;紐奧良|New Orleans;威奇托|Wichita;克里夫蘭|Cleveland;貝克斯菲爾德|Bakersfield;奧羅拉|Aurora;安那翰|Anaheim;檀香山|Honolulu;河濱市|Riverside;斯托克頓|Stockton;列星頓|Lexington;亨德森|Henderson;聖保羅|Saint Paul;辛辛那提|Cincinnati;匹茲堡|Pittsburgh;格林斯伯勒|Greensboro;普萊諾|Plano;林肯|Lincoln;奧蘭多|Orlando;爾灣|Irvine;紐瓦克|Newark;達勒姆|Durham;丘拉維斯塔|Chula Vista;托萊多|Toledo;韋恩堡|Fort Wayne;澤西市|Jersey City;錢德勒|Chandler;麥迪遜|Madison;拉伯克|Lubbock;斯科茨代爾|Scottsdale;雷諾|Reno;水牛城|Buffalo;吉爾伯特|Gilbert;格蘭岱爾|Glendale;北拉斯維加斯|North Las Vegas;溫斯頓-塞勒姆|Winston-Salem;切薩皮克|Chesapeake;諾福克|Norfolk;佛利蒙|Fremont;加蘭|Garland;歐文|Irving;海厄利亞|Hialeah;里奇蒙|Richmond;博伊西|Boise;斯波坎|Spokane;巴頓魯治|Baton Rouge;塔科馬|Tacoma;聖貝納迪諾|San Bernardino;莫德斯托|Modesto;方塔納|Fontana;聖塔克拉利塔|Santa Clarita;伯明罕|Birmingham;奧克斯納德|Oxnard;費耶特維爾|Fayetteville;莫雷諾谷|Moreno Valley;羅徹斯特|Rochester',
CA:'多倫多|Toronto;蒙特婁|Montreal;溫哥華|Vancouver;卡加利|Calgary;愛德蒙頓|Edmonton;渥太華|Ottawa;溫尼伯|Winnipeg;魁北克市|Quebec City;漢密爾頓|Hamilton;基奇納|Kitchener;倫敦|London;維多利亞|Victoria;哈利法克斯|Halifax;奧沙華|Oshawa;溫莎|Windsor;薩斯卡通|Saskatoon;里賈納|Regina;舍布魯克|Sherbrooke;聖約翰斯|St Johns;基隆拿|Kelowna;阿伯茨福德|Abbotsford;京士頓|Kingston',
GB:'倫敦|London;愛丁堡|Edinburgh;格拉斯哥|Glasgow;曼徹斯特|Manchester;伯明罕|Birmingham;利物浦|Liverpool;里茲|Leeds;雪菲爾|Sheffield;布里斯托|Bristol;卡地夫|Cardiff;貝爾法斯特|Belfast;紐卡索|Newcastle;諾丁漢|Nottingham;南安普敦|Southampton;萊斯特|Leicester;考文垂|Coventry;布拉福|Bradford;斯托克|Stoke-on-Trent;伍爾弗漢普頓|Wolverhampton;普利茅斯|Plymouth;德比|Derby;斯旺西|Swansea;亞伯丁|Aberdeen;約克|York;牛津|Oxford;劍橋|Cambridge;布萊頓|Brighton;巴斯|Bath;因弗尼斯|Inverness',
FR:'巴黎|Paris;馬賽|Marseille;里昂|Lyon;土魯斯|Toulouse;尼斯|Nice;南特|Nantes;蒙彼利埃|Montpellier;史特拉斯堡|Strasbourg;波爾多|Bordeaux;里爾|Lille;雷恩|Rennes;蘭斯|Reims;聖艾蒂安|Saint-Etienne;土倫|Toulon;格勒諾布爾|Grenoble;第戎|Dijon;昂熱|Angers;尼姆|Nimes;克萊蒙費朗|Clermont-Ferrand;勒哈佛爾|Le Havre;普羅旺斯地區艾克斯|Aix-en-Provence;布雷斯特|Brest;圖爾|Tours;亞眠|Amiens;利摩日|Limoges;安錫|Annecy;亞維儂|Avignon;坎城|Cannes;凡爾賽|Versailles',
DE:'柏林|Berlin;漢堡|Hamburg;慕尼黑|Munich;科隆|Cologne;法蘭克福|Frankfurt;斯圖加特|Stuttgart;杜塞道夫|Dusseldorf;萊比錫|Leipzig;多特蒙德|Dortmund;埃森|Essen;不來梅|Bremen;德勒斯登|Dresden;漢諾威|Hanover;紐倫堡|Nuremberg;杜伊斯堡|Duisburg;波鴻|Bochum;烏帕塔爾|Wuppertal;比勒費爾德|Bielefeld;波昂|Bonn;明斯特|Munster;曼海姆|Mannheim;卡爾斯魯爾|Karlsruhe;奧格斯堡|Augsburg;威斯巴登|Wiesbaden;蓋爾森基興|Gelsenkirchen;門興格拉德巴赫|Monchengladbach;布倫瑞克|Braunschweig;開姆尼茨|Chemnitz;基爾|Kiel;亞琛|Aachen;哈雷|Halle;馬德堡|Magdeburg;弗萊堡|Freiburg;克雷費爾德|Krefeld;呂貝克|Lubeck;奧伯豪森|Oberhausen;埃爾福特|Erfurt;美因茲|Mainz;羅斯托克|Rostock;卡塞爾|Kassel;哈根|Hagen;波茨坦|Potsdam;薩爾布魯肯|Saarbrucken;哈姆|Hamm;米爾海姆|Mulheim;黑爾訥|Herne;路德維希港|Ludwigshafen;勒沃庫森|Leverkusen;奧爾登堡|Oldenburg;奧斯納布魯克|Osnabruck;佐林根|Solingen;海德堡|Heidelberg;達姆施塔特|Darmstadt',
IT:'羅馬|Rome;米蘭|Milan;拿坡里|Naples;杜林|Turin;巴勒摩|Palermo;熱那亞|Genoa;波隆那|Bologna;佛羅倫斯|Florence;巴里|Bari;卡塔尼亞|Catania;威尼斯|Venice;維洛納|Verona;墨西拿|Messina;帕多瓦|Padua;的里雅斯特|Trieste;布雷西亞|Brescia;帕爾馬|Parma;塔蘭托|Taranto;普拉托|Prato;摩德納|Modena;雷焦艾米利亞|Reggio Emilia;佩魯賈|Perugia;里窩那|Livorno;拉文納|Ravenna;卡利亞里|Cagliari;福賈|Foggia;里米尼|Rimini;薩萊諾|Salerno;費拉拉|Ferrara;薩薩里|Sassari;拉蒂納|Latina;蒙札|Monza;錫拉庫薩|Syracuse;佩斯卡拉|Pescara;貝加莫|Bergamo;特倫托|Trento;維琴察|Vicenza;特爾尼|Terni;波札諾|Bolzano;諾瓦拉|Novara;皮亞琴察|Piacenza;安科納|Ancona;安德里亞|Andria;烏迪內|Udine;阿雷佐|Arezzo',
ES:'馬德里|Madrid;巴塞隆納|Barcelona;瓦倫西亞|Valencia;塞維亞|Seville;薩拉戈薩|Zaragoza;馬拉加|Malaga;穆爾西亞|Murcia;帕爾馬|Palma;畢爾包|Bilbao;阿利坎特|Alicante;哥多華|Cordoba;瓦拉多利德|Valladolid;維戈|Vigo;希洪|Gijon;奧斯皮塔萊特|Hospitalet;拉科魯尼亞|A Coruna;維多利亞-加斯泰茲|Vitoria-Gasteiz;格拉納達|Granada;埃爾切|Elche;奧維耶多|Oviedo;巴達洛納|Badalona;卡塔赫納|Cartagena;特拉薩|Terrassa;赫雷斯|Jerez;薩瓦德爾|Sabadell;莫斯托萊斯|Mostoles;聖克魯斯-德特內里費|Santa Cruz de Tenerife;潘普洛納|Pamplona;阿爾梅里亞|Almeria;阿爾卡拉德埃納雷斯|Alcala de Henares;富恩拉夫拉達|Fuenlabrada;萊加內斯|Leganes;聖塞巴斯蒂安|San Sebastian;布爾戈斯|Burgos;桑坦德|Santander;卡斯特利翁|Castellon;赫塔費|Getafe;阿爾科爾孔|Alcorcon;洛格羅尼奧|Logrono;巴達霍斯|Badajoz;薩拉曼卡|Salamanca;韋爾瓦|Huelva;馬貝拉|Marbella;萊里達|Lleida;塔拉戈納|Tarragona;萊昂|Leon;加的斯|Cadiz;哈恩|Jaen;奧倫塞|Ourense;赫羅納|Girona',
PT:'里斯本|Lisbon;波多|Porto;布拉加|Braga;科英布拉|Coimbra;豐沙爾|Funchal;阿威羅|Aveiro;法魯|Faro;吉馬良斯|Guimaraes;埃武拉|Evora;維塞烏|Viseu;萊里亞|Leiria;塞圖巴爾|Setubal',
NL:'阿姆斯特丹|Amsterdam;鹿特丹|Rotterdam;海牙|The Hague;烏特勒支|Utrecht;恩荷芬|Eindhoven;格羅寧根|Groningen;蒂爾堡|Tilburg;阿爾梅勒|Almere;布雷達|Breda;奈梅亨|Nijmegen;阿珀爾多倫|Apeldoorn;哈勒姆|Haarlem;阿納姆|Arnhem;恩斯赫德|Enschede;阿默斯福特|Amersfoort;贊斯塔德|Zaanstad;斯海爾托亨博斯|Den Bosch;霍夫多爾普|Hoofddorp;馬斯垂克|Maastricht;萊頓|Leiden;多德雷赫特|Dordrecht;祖特梅爾|Zoetermeer;茲沃勒|Zwolle;代芬特爾|Deventer;台夫特|Delft;阿爾克馬爾|Alkmaar;呂伐登|Leeuwarden',
CH:'蘇黎世|Zurich;日內瓦|Geneva;巴塞爾|Basel;伯恩|Bern;洛桑|Lausanne;溫特圖爾|Winterthur;琉森|Lucerne;聖加侖|St Gallen;盧加諾|Lugano;比爾|Biel;圖恩|Thun;弗里堡|Fribourg;沙夫豪森|Schaffhausen;庫爾|Chur;納沙泰爾|Neuchatel;楚格|Zug',
AT:'維也納|Vienna;格拉茨|Graz;林茲|Linz;薩爾斯堡|Salzburg;因斯布魯克|Innsbruck;克拉根福|Klagenfurt;菲拉赫|Villach;韋爾斯|Wels;聖珀爾滕|St Polten;多恩比恩|Dornbirn;維也納新城|Wiener Neustadt;施泰爾|Steyr;費爾德基希|Feldkirch;布雷根茨|Bregenz;萊奧本|Leoben;克雷姆斯|Krems',
CZ:'布拉格|Prague;布爾諾|Brno;奧斯特拉瓦|Ostrava;比爾森|Plzen;利貝雷茨|Liberec;奧洛穆茨|Olomouc;拉貝河畔烏斯季|Usti nad Labem;赫拉德茨-克拉洛韋|Hradec Kralove;捷克布傑約維采|Ceske Budejovice;帕爾杜比采|Pardubice;茲林|Zlin;哈維若夫|Havirov;克拉德諾|Kladno;莫斯特|Most;奧帕瓦|Opava',
GR:'雅典|Athens;塞薩洛尼基|Thessaloniki;帕特雷|Patras;伊拉克利翁|Heraklion;拉里薩|Larissa;沃洛斯|Volos;約阿尼納|Ioannina;特里卡拉|Trikala;哈尼亞|Chania;阿格里尼翁|Agrinio;卡拉馬塔|Kalamata;卡瓦拉|Kavala;塞雷|Serres;羅德|Rhodes;科孚|Corfu;米蒂利尼|Mytilene',
TR:'伊斯坦堡|Istanbul;安卡拉|Ankara;伊茲密爾|Izmir;布爾薩|Bursa;阿達納|Adana;加濟安泰普|Gaziantep;孔亞|Konya;安塔利亞|Antalya;開塞利|Kayseri;梅爾辛|Mersin;埃斯基謝希爾|Eskisehir;薩姆松|Samsun;代尼茲利|Denizli;尚勒烏爾法|Sanliurfa;阿達帕扎勒|Adapazari;馬拉蒂亞|Malatya;卡赫拉曼馬拉什|Kahramanmaras;埃爾祖魯姆|Erzurum;艾登|Aydin;特拉布宗|Trabzon;巴勒克埃西爾|Balikesir;泰基爾達|Tekirdag;穆拉|Mugla;博德魯姆|Bodrum;格雷梅|Goreme',
IS:'雷克雅維克|Reykjavik;科帕沃于爾|Kopavogur;哈布納菲厄澤|Hafnarfjordur;阿庫雷里|Akureyri;雷恰內斯拜爾|Reykjanesbaer;加爾扎拜爾|Gardabaer;莫斯費德拜爾|Mosfellsbaer;奧爾堡|Arborg;阿克拉內斯|Akranes',
NO:'奧斯陸|Oslo;卑爾根|Bergen;特隆赫姆|Trondheim;斯塔萬格|Stavanger;貝魯姆|Baerum;克里斯蒂安桑|Kristiansand;腓特烈斯塔|Fredrikstad;桑內斯|Sandnes;特羅姆瑟|Tromso;薩爾普斯堡|Sarpsborg;希恩|Skien;奧勒松|Alesund;滕斯貝格|Tonsberg;莫斯|Moss;海于格松|Haugesund',
SE:'斯德哥爾摩|Stockholm;哥特堡|Gothenburg;馬爾默|Malmo;烏普薩拉|Uppsala;烏普蘭斯韋斯比|Upplands Vasby;韋斯特羅斯|Vasteras;厄勒布魯|Orebro;林雪平|Linkoping;赫爾辛堡|Helsingborg;延雪平|Jonkoping;北雪平|Norrkoping;隆德|Lund;于默奧|Umea;耶夫勒|Gavle;布羅斯|Boras;埃斯基爾斯圖納|Eskilstuna;南泰利耶|Sodertalje;卡爾斯塔德|Karlstad;泰比|Taby;韋克舍|Vaxjo;哈爾姆斯塔德|Halmstad;松茲瓦爾|Sundsvall',
FI:'赫爾辛基|Helsinki;埃斯波|Espoo;坦佩雷|Tampere;萬塔|Vantaa;奧盧|Oulu;土庫|Turku;于韋斯屈萊|Jyvaskyla;拉赫蒂|Lahti;庫奧皮奧|Kuopio;波里|Pori;科沃拉|Kouvola;約恩蘇|Joensuu;拉彭蘭塔|Lappeenranta;海門林納|Hameenlinna;瓦薩|Vaasa;塞伊奈約基|Seinajoki;羅瓦涅米|Rovaniemi;米凱利|Mikkeli',
DK:'哥本哈根|Copenhagen;奧胡斯|Aarhus;歐登塞|Odense;奧爾堡|Aalborg;埃斯比約|Esbjerg;蘭德斯|Randers;科靈|Kolding;霍森斯|Horsens;瓦埃勒|Vejle;羅斯基勒|Roskilde;海寧|Herning;赫斯霍爾姆|Horsholm;赫爾辛格|Helsingor;錫爾克堡|Silkeborg;奈斯特韋德|Naestved;腓特烈西亞|Fredericia;維堡|Viborg;克厄|Koge;霍爾斯特布羅|Holstebro',
IE:'都柏林|Dublin;科克|Cork;利默里克|Limerick;高威|Galway;沃特福德|Waterford;德羅赫達|Drogheda;鄧多克|Dundalk;斯沃茲|Swords;布雷|Bray;納文|Navan;基爾肯尼|Kilkenny;恩尼斯|Ennis;卡洛|Carlow;特拉利|Tralee;紐布里奇|Newbridge;波特勞伊斯|Portlaoise;巴爾布里甘|Balbriggan;納斯|Naas;阿斯隆|Athlone;馬林加爾|Mullingar;韋克斯福德|Wexford;萊特肯尼|Letterkenny;斯萊戈|Sligo;克朗梅爾|Clonmel',
PL:'華沙|Warsaw;克拉科夫|Krakow;羅茲|Lodz;弗羅茨瓦夫|Wroclaw;波茲南|Poznan;格但斯克|Gdansk;什切青|Szczecin;比得哥什|Bydgoszcz;盧布林|Lublin;比亞維斯托克|Bialystok;卡托維茲|Katowice;格丁尼亞|Gdynia;琴斯托霍瓦|Czestochowa;拉多姆|Radom;索斯諾維茨|Sosnowiec;托倫|Torun;凱爾采|Kielce;格利維采|Gliwice;扎布熱|Zabrze;奧爾什丁|Olsztyn;別爾斯科-比亞瓦|Bielsko-Biala;比托姆|Bytom;綠山城|Zielona Gora;雷布尼克|Rybnik;魯達希隆斯卡|Ruda Slaska;蒂黑|Tychy;東布羅瓦-古爾尼恰|Dabrowa Gornicza;普沃茨克|Plock;奧波萊|Opole;大波蘭地區戈茹夫|Gorzow Wielkopolski;埃爾布隆格|Elblag;瓦烏布日赫|Walbrzych;弗沃茨瓦維克|Wloclawek;塔爾努夫|Tarnow;霍茹夫|Chorzow;卡利什|Kalisz;科沙林|Koszalin;萊格尼察|Legnica',
HU:'布達佩斯|Budapest;德布勒森|Debrecen;塞格德|Szeged;米什科爾茨|Miskolc;佩奇|Pecs;傑爾|Gyor;尼賴吉哈佐|Nyiregyhaza;凱奇凱梅特|Kecskemet;塞克什白堡|Szekesfehervar;松博特海伊|Szombathely;索爾諾克|Szolnok;陶陶巴尼奧|Tatabanya;考波什堡|Kaposvar;埃爾德|Erd;維斯普雷姆|Veszprem;貝凱什喬包|Bekescsaba;佐洛埃格塞格|Zalaegerszeg;肖普朗|Sopron;埃格爾|Eger;大卡尼扎|Nagykanizsa;新城|Dunaujvaros;霍德梅澤瓦沙海伊|Hodmezovasarhely',
HR:'札格雷布|Zagreb;斯普利特|Split;里耶卡|Rijeka;奧西耶克|Osijek;扎達爾|Zadar;斯拉沃尼亞布羅德|Slavonski Brod;普拉|Pula;卡爾洛瓦茨|Karlovac;瓦拉日丁|Varazdin;希貝尼克|Sibenik;錫薩克|Sisak;溫科夫齊|Vinkovci;大戈里察|Velika Gorica;杜布羅夫尼克|Dubrovnik;別洛瓦爾|Bjelovar;科普里夫尼察|Koprivnica;波熱加|Pozega;薩莫博爾|Samobor;武科瓦爾|Vukovar;查科韋茨|Cakovec',
EG:'開羅|Cairo;吉薩|Giza;亞歷山卓|Alexandria;塞得港|Port Said;蘇伊士|Suez;路克索|Luxor;亞斯文|Aswan;曼蘇拉|Mansoura;坦塔|Tanta;艾斯尤特|Asyut;伊斯梅利亞|Ismailia;法尤姆|Faiyum;扎加齊格|Zagazig;杜姆亞特|Damietta;明亞|Minya;貝尼蘇韋夫|Beni Suef;基納|Qena;索哈傑|Sohag;赫爾格達|Hurghada;沙姆沙伊赫|Sharm El Sheikh',
MA:'卡薩布蘭卡|Casablanca;拉巴特|Rabat;非斯|Fes;馬拉喀什|Marrakech;阿加迪爾|Agadir;丹吉爾|Tangier;梅克內斯|Meknes;烏季達|Oujda;蓋尼特拉|Kenitra;得土安|Tetouan;薩菲|Safi;穆罕默迪耶|Mohammedia;胡里卜蓋|Khouribga;傑迪代|El Jadida;貝尼邁拉勒|Beni Mellal;艾特邁盧勒|Ait Melloul;納祖爾|Nador;塔扎|Taza',
ZA:'約翰尼斯堡|Johannesburg;開普敦|Cape Town;德班|Durban;普勒托利亞|Pretoria;伊莉莎白港|Port Elizabeth;布隆方丹|Bloemfontein;東倫敦|East London;彼得馬里茨堡|Pietermaritzburg;貝諾尼|Benoni;滕比薩|Tembisa;弗里尼欣|Vereeniging;韋爾科姆|Welkom;紐卡索|Newcastle;克魯格斯多普|Krugersdorp;帕爾|Paarl',
MX:'墨西哥城|Mexico City;瓜達拉哈拉|Guadalajara;蒙特雷|Monterrey;普埃布拉|Puebla;托盧卡|Toluca;提華納|Tijuana;華雷斯城|Ciudad Juarez;萊昂|Leon;薩波潘|Zapopan;瑙卡爾潘|Naucalpan;梅里達|Merida;聖路易斯波托西|San Luis Potosi;阿瓜斯卡連特斯|Aguascalientes;埃莫西約|Hermosillo;薩爾蒂約|Saltillo;墨西卡利|Mexicali;庫利亞坎|Culiacan;克雷塔羅|Queretaro;奇瓦瓦|Chihuahua;阿卡普爾科|Acapulco;坎昆|Cancun;卡門海灘|Playa del Carmen;瓦哈卡|Oaxaca;巴亞爾塔港|Puerto Vallarta',
BR:'聖保羅|Sao Paulo;里約熱內盧|Rio de Janeiro;巴西利亞|Brasilia;薩爾瓦多|Salvador;福塔雷薩|Fortaleza;貝洛奧里藏特|Belo Horizonte;瑪瑙斯|Manaus;庫里奇巴|Curitiba;累西腓|Recife;戈亞尼亞|Goiania;貝倫|Belem;阿雷格里港|Porto Alegre;瓜魯柳斯|Guarulhos;坎皮納斯|Campinas;聖路易斯|Sao Luis;聖貢薩洛|Sao Goncalo;馬塞約|Maceio;卡希亞斯公爵城|Duque de Caxias;大坎普|Campo Grande;納塔爾|Natal;特雷西納|Teresina;聖貝爾納多-杜坎普|Sao Bernardo do Campo;若昂佩索阿|Joao Pessoa;聖安德烈|Santo Andre;奧薩斯庫|Osasco;瓜拉拉皮斯河畔雅博阿唐|Jaboatao dos Guararapes;聖若澤-杜斯坎普斯|Sao Jose dos Campos;里貝朗普雷圖|Ribeirao Preto;烏貝蘭迪亞|Uberlandia;索羅卡巴|Sorocaba;孔塔任|Contagem;阿拉卡茹|Aracaju;費拉迪聖安娜|Feira de Santana;庫亞巴|Cuiaba;若因維利|Joinville;隆德里納|Londrina;戈亞尼亞阿帕雷西達|Aparecida de Goiania;阿納寧德瓦|Ananindeua;韋柳港|Porto Velho;塞拉|Serra;南卡希亞斯|Caxias do Sul;維拉韋利亞|Vila Velha;弗洛里亞諾波利斯|Florianopolis;馬卡帕|Macapa;戈伊塔卡卡斯平原|Campos dos Goytacazes',
AR:'布宜諾斯艾利斯|Buenos Aires;哥多華|Cordoba;羅薩里奧|Rosario;門多薩|Mendoza;聖米格爾-德圖庫曼|San Miguel de Tucuman;拉普拉塔|La Plata;馬德普拉塔|Mar del Plata;薩爾塔|Salta;聖菲|Santa Fe;聖胡安|San Juan;雷西斯滕西亞|Resistencia;聖地牙哥-德爾埃斯特羅|Santiago del Estero;科連特斯|Corrientes;波薩達斯|Posadas;布蘭卡港|Bahia Blanca;內烏肯|Neuquen;福爾摩沙|Formosa;聖薩爾瓦多-德胡胡伊|San Salvador de Jujuy;巴拉那|Parana;拉努斯|Lanus;梅洛|Merlo;莫雷諾|Moreno;基爾梅斯|Quilmes;布朗海軍上將|Almirante Brown;拉馬坦薩|La Matanza;薩莫拉洛馬斯|Lomas de Zamora',
PE:'利馬|Lima;阿雷基帕|Arequipa;特魯希略|Trujillo;奇克拉約|Chiclayo;皮烏拉|Piura;伊基托斯|Iquitos;庫斯科|Cusco;萬卡約|Huancayo;欽博特|Chimbote;塔克納|Tacna;胡利亞卡|Juliaca;伊卡|Ica;卡哈馬卡|Cajamarca;普卡爾帕|Pucallpa;蘇亞納|Sullana;阿亞庫喬|Ayacucho;欽查|Chincha;瓦努科|Huanuco;塔拉波托|Tarapoto;普諾|Puno',
CL:'聖地牙哥|Santiago;瓦爾帕萊索|Valparaiso;康塞普西翁|Concepcion;拉塞雷納|La Serena;安托法加斯塔|Antofagasta;特木科|Temuco;蘭卡瓜|Rancagua;塔爾卡|Talca;阿里卡|Arica;奇廉|Chillan;伊基克|Iquique;洛斯安赫萊斯|Los Angeles;蒙特港|Puerto Montt;科金博|Coquimbo;奧索爾諾|Osorno;瓦爾迪維亞|Valdivia;基爾普埃|Quilpue;阿萊馬納別墅|Villa Alemana;蓬塔阿雷納斯|Punta Arenas;科皮亞波|Copiapo',
IN:'孟買|Mumbai;德里|Delhi;班加羅爾|Bengaluru;海德拉巴|Hyderabad;阿默達巴德|Ahmedabad;清奈|Chennai;加爾各答|Kolkata;蘇拉特|Surat;浦那|Pune;齋浦爾|Jaipur;勒克瑙|Lucknow;坎普爾|Kanpur;那格浦爾|Nagpur;印多爾|Indore;塔那|Thane;博帕爾|Bhopal;維沙卡帕特南|Visakhapatnam;賓普里-欽奇瓦德|Pimpri-Chinchwad;巴特那|Patna;瓦多達拉|Vadodara;加濟阿巴德|Ghaziabad;盧迪亞納|Ludhiana;阿格拉|Agra;納希克|Nashik;蘭契|Ranchi;法里達巴德|Faridabad;密拉特|Meerut;拉傑果德|Rajkot;卡爾延-東比夫利|Kalyan-Dombivli;瓦賽-維拉爾|Vasai-Virar;瓦拉納西|Varanasi;斯利那加|Srinagar;奧蘭加巴德|Aurangabad;丹巴德|Dhanbad;阿姆利則|Amritsar;新孟買|Navi Mumbai;阿拉哈巴德|Allahabad;豪拉|Howrah;賈巴爾普爾|Jabalpur;瓜廖爾|Gwalior;維傑亞瓦達|Vijayawada;焦特布爾|Jodhpur;馬杜賴|Madurai;賴布爾|Raipur;科塔|Kota;古瓦哈蒂|Guwahati;昌迪加爾|Chandigarh;索拉普爾|Solapur;胡布利-達爾瓦德|Hubballi-Dharwad;巴雷利|Bareilly;莫拉達巴德|Moradabad;邁索爾|Mysuru;古爾岡|Gurugram;阿里格爾|Aligarh;賈朗達爾|Jalandhar;蒂魯吉拉帕利|Tiruchirappalli;布巴內什瓦爾|Bhubaneswar;塞勒姆|Salem;瓦朗加爾|Warangal;米拉-巴揚達爾|Mira-Bhayandar;特里凡得琅|Thiruvananthapuram;比萬迪|Bhiwandi;薩哈蘭普爾|Saharanpur;戈勒克布爾|Gorakhpur;貢土爾|Guntur;比卡內爾|Bikaner;阿姆拉瓦蒂|Amravati;諾伊達|Noida;詹謝普爾|Jamshedpur;比萊|Bhilai;克塔克|Cuttack;菲羅扎巴德|Firozabad;科契|Kochi;內洛爾|Nellore;包納加爾|Bhavnagar;德拉敦|Dehradun;杜爾加布爾|Durgapur;阿散索爾|Asansol;魯爾克拉|Rourkela;南德德|Nanded;戈爾哈布爾|Kolhapur;阿傑梅爾|Ajmer;阿科拉|Akola;古爾伯加|Gulbarga;賈姆訥格爾|Jamnagar;烏賈因|Ujjain;洛尼|Loni;西里古里|Siliguri;占西|Jhansi;烏爾哈斯納加爾|Ulhasnagar;查謨|Jammu;桑格利|Sangli;門格洛爾|Mangaluru;埃羅德|Erode;貝爾高姆|Belgaum;安巴圖爾|Ambattur;蒂魯內爾維利|Tirunelveli;馬萊岡|Malegaon;加雅|Gaya;賈爾岡|Jalgaon;烏代浦|Udaipur;馬赫什塔拉|Maheshtala',
NP:'加德滿都|Kathmandu;博卡拉|Pokhara;拉利特普爾|Lalitpur;巴拉特普爾|Bharatpur;比拉特訥格爾|Biratnagar;比爾甘傑|Birgunj;達蘭|Dharan;赫陶達|Hetauda;丹加迪|Dhangadhi;布特瓦爾|Butwal;尼泊爾甘傑|Nepalgunj;伊塔哈里|Itahari;卡萊亞|Kalaiya;吉特布爾西馬拉|Jitpur Simara;梅奇納加爾|Mechinagar',
LK:'可倫坡|Colombo;德希瓦拉-芒特拉維尼亞|Dehiwala-Mount Lavinia;莫拉圖瓦|Moratuwa;斯里賈亞瓦德納普拉科特|Sri Jayawardenepura Kotte;尼甘布|Negombo;康提|Kandy;卡爾穆奈|Kalmunai;瓦武尼亞|Vavuniya;加勒|Galle;亭可馬里|Trincomalee;拜蒂克洛|Batticaloa;賈夫納|Jaffna;卡圖納亞克|Katunayake;丹布勒|Dambulla',
AE:'杜拜|Dubai;阿布達比|Abu Dhabi;沙迦|Sharjah;艾因|Al Ain;阿吉曼|Ajman;哈伊馬角|Ras Al Khaimah;富吉拉|Fujairah;烏姆蓋萬|Umm Al Quwain;豪爾費坎|Khor Fakkan;迪巴-富吉拉|Dibba Al-Fujairah',
QA:'杜哈|Doha;賴揚|Al Rayyan;烏姆塞拉勒|Umm Salal;沃克拉|Al Wakrah;豪爾|Al Khor;達延|Al Daayen;沙馬爾|Al Shamal;梅賽伊德|Mesaieed;盧賽爾|Lusail'};
const CITY_CATALOG=Object.fromEntries(Object.entries(CITY_CATALOG_RAW).map(([code,raw])=>[code,raw.split(';').map(s=>{const p=s.split('|');return{name:p[0],en:p[1]||p[0],countryCode:code};})]));

/* ---------- 語言（繁體中文／English；使用者資料不翻譯） ---------- */
const STR={
zh:{appTitle:'旅遊紀錄',search:'搜尋',navFootprint:'足跡',navTrips:'行程',navPending:'待整理',navStats:'統計',navTheme:'主題',
countriesUnit:'個國家',citiesUnit:'座城市',tripsUnit:'趟行程',daysUnit:'天',allYears:'全部年份',
zoomIn:'放大地球',zoomOut:'縮小地球',resetGlobe:'回到完整地球',
regionAsia:'亞洲',regionEurope:'歐洲',regionNorthAmerica:'北美洲',regionSouthAmerica:'南美洲',regionAfrica:'非洲',regionOceania:'大洋洲',
globeCredit:'國家邊界：Natural Earth（world-atlas）',emptyTitle:'看足跡亮起來',emptySteps:'1. 拍下收據票根　2. 逐張確認　3. 看足跡亮起來',uploadFirst:'上傳第一張收據／票根',addFirstTrip:'新增第一趟行程',
visitedCountries:'去過的國家',timesUnit:'次',noRecords:'尚無紀錄。',selectedCountry:'選取國家',noVisitYet:'尚未去過',visitedCities:'去過城市',
dateTbd:'日期未定',tripFallback:'旅',
viewYearCards:'依年份卡片',viewTimeline:'時間軸列表',viewByCountry:'依國家分組',viewCoverWall:'封面牆',addTrip:'＋ 新增行程',noTrips:'尚無行程，新增第一趟吧。',
country:'國家',city:'城市',latOpt:'緯度（選填）',lngOpt:'經度（選填）',egJapan:'例如：日本',egOsaka:'例如：大阪',
editTrip:'編輯行程',name:'名稱',startDateOpt:'開始日期（可留空）',endDateOpt:'結束日期（可留空）',status:'狀態',statusConfirmed:'正式行程',statusDraft:'草稿',
destinations:'目的地',addCity:'＋ 加一個城市',summary:'簡介',notesTransit:'備註（只轉機的國家寫這裡，不算去過）',
save:'儲存',cancel:'取消',deleteTrip:'⚠ 刪除行程',fillTripName:'請填行程名稱',savedTrip:'已儲存行程',
confirmDeleteTrip:'刪除這趟行程？花費與照片會一併刪除。',
addItin:'＋ 每日行程項目',delete:'⚠ 刪除',noItin:'尚無每日行程。',addExpense:'＋ 新增花費',
thDate:'日期',thItem:'項目',thCategory:'分類',thAmount:'金額',
uploadMedia:'上傳照片／收據／票根',noPhotos:'尚無照片。',summaryH:'簡介',notesH:'備註',
backTrips:'← 行程列表',editCover:'編輯封面',edit:'編輯',
totalExpense:'總花費',noneYet:'尚無',entriesUnit:'筆',twdApprox:'台幣換算約 TWD {n}',
tabItinerary:'行程',tabExpenses:'花費',tabMedia:'照片（{n}）',tabNotes:'備註',
itinItem:'每日行程項目',date:'日期',title:'標題',notes:'備註',
uploaded:'已上傳',
expense:'花費',item:'項目',amount:'金額',currency:'幣別',category:'分類',
twdActualOpt:'實際台幣金額（選填，優先）',fxOpt:'固定匯率（選填）',manual:'手動',fxFrankfurter:'Frankfurter 每日參考匯率',addedExpense:'已新增花費',editExpense:'編輯花費',savedExpense:'已儲存花費',cityPlaceholder:'選擇或輸入城市',cityNoMatch:'沒有符合的城市，可直接手動輸入',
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
themeDeepsea:'深海行程',themeRail:'鐵道時刻表',themeForest:'山林手帳',themeCity:'城市紅磚',modeLight:'淺色',modeDark:'深色',appearance:'外觀模式',visitOnce:'去過 1 次',visitTwice:'去過 2 次',visitThrice:'去過 3 次以上',cityDot:'城市'},
en:{appTitle:'Travel Record',search:'Search',navFootprint:'Footprint',navTrips:'Trips',navPending:'Inbox',navStats:'Stats',navTheme:'Theme',
countriesUnit:'countries',citiesUnit:'cities',tripsUnit:'trips',daysUnit:'days',allYears:'All years',
zoomIn:'Zoom in',zoomOut:'Zoom out',resetGlobe:'Reset globe',
regionAsia:'Asia',regionEurope:'Europe',regionNorthAmerica:'North America',regionSouthAmerica:'South America',regionAfrica:'Africa',regionOceania:'Oceania',
globeCredit:'Country borders: Natural Earth (world-atlas)',emptyTitle:'Light up your footprint',emptySteps:'1. Snap receipts & tickets　2. Confirm one by one　3. Watch it light up',uploadFirst:'Upload first receipt / ticket',addFirstTrip:'Add first trip',
visitedCountries:'Countries visited',timesUnit:'visits',noRecords:'No records yet.',selectedCountry:'Selected country',noVisitYet:'Not visited yet',visitedCities:'Cities visited',
dateTbd:'Date TBD',tripFallback:'Trip',
viewYearCards:'Year cards',viewTimeline:'Timeline',viewByCountry:'By country',viewCoverWall:'Cover wall',addTrip:'+ Add trip',noTrips:'No trips yet. Add your first one.',
country:'Country',city:'City',latOpt:'Latitude (optional)',lngOpt:'Longitude (optional)',egJapan:'e.g. Japan',egOsaka:'e.g. Osaka',
editTrip:'Edit trip',name:'Name',startDateOpt:'Start date (optional)',endDateOpt:'End date (optional)',status:'Status',statusConfirmed:'Confirmed trip',statusDraft:'Draft',
destinations:'Destinations',addCity:'+ Add a city',summary:'Summary',notesTransit:'Notes (transit-only countries go here; they do not count as visited)',
save:'Save',cancel:'Cancel',deleteTrip:'⚠ Delete trip',fillTripName:'Please enter a trip name',savedTrip:'Trip saved',
confirmDeleteTrip:'Delete this trip? Its expenses and photos will be deleted too.',
addItin:'+ Daily itinerary item',delete:'⚠ Delete',noItin:'No daily itinerary yet.',addExpense:'+ Add expense',
thDate:'Date',thItem:'Item',thCategory:'Category',thAmount:'Amount',
uploadMedia:'Upload photos / receipts / tickets',noPhotos:'No photos yet.',summaryH:'Summary',notesH:'Notes',
backTrips:'← Trip list',editCover:'Edit cover',edit:'Edit',
totalExpense:'Total spent',noneYet:'None yet',entriesUnit:'entries',twdApprox:'≈ TWD {n}',
tabItinerary:'Itinerary',tabExpenses:'Expenses',tabMedia:'Photos ({n})',tabNotes:'Notes',
itinItem:'Daily itinerary item',date:'Date',title:'Title',notes:'Notes',
uploaded:'Uploaded',
expense:'Expense',item:'Item',amount:'Amount',currency:'Currency',category:'Category',
twdActualOpt:'Actual TWD amount (optional, takes priority)',fxOpt:'Fixed exchange rate (optional)',manual:'Manual',fxFrankfurter:'Frankfurter daily reference rate',addedExpense:'Expense added',editExpense:'Edit expense',savedExpense:'Expense saved',cityPlaceholder:'Select or type a city',cityNoMatch:'No matching city. You can type it manually.',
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
themeDeepsea:'Deep Sea Trip',themeRail:'Rail Timetable',themeForest:'Forest Journal',themeCity:'City Brick',modeLight:'Light',modeDark:'Dark',appearance:'Appearance',visitOnce:'Visited once',visitTwice:'Visited twice',visitThrice:'Visited 3+ times',cityDot:'City'}};
const CAT_KEYS={'交通':'catTransport','住宿':'catStay','餐飲':'catFood','門票活動':'catTickets','購物':'catShopping','其他':'catOther'};
const KIND_KEYS={'照片':'kindPhoto','收據':'kindReceipt','票根':'kindTicket'};
const THEME_KEYS={deepsea:'themeDeepsea',rail:'themeRail',forest:'themeForest',city:'themeCity'};
const lang=()=>settings().lang==='en'?'en':'zh';
const t=(k,vars)=>{let str=(STR[lang()]&&STR[lang()][k])||STR.zh[k]||k;if(vars)for(const key in vars)str=str.split('{'+key+'}').join(vars[key]);return str;};
const locale=()=>lang()==='en'?'en-US':'zh-Hant';
const num=n=>Math.round(n).toLocaleString(locale());
const catName=c=>CAT_KEYS[c]?t(CAT_KEYS[c]):c;
const kindName=k=>KIND_KEYS[k]?t(KIND_KEYS[k]):k;
const themeName=k=>t(THEME_KEYS[k]||'themeDeepsea');
const modeName=m=>t(m==='dark'?'modeDark':'modeLight');
const countryDisplay=name=>{if(lang()!=='en')return name;const info=countryInfo(name);return info?info[1]:name;};
function applyStaticLang(){document.documentElement.lang=lang()==='en'?'en':'zh-Hant';document.title=t('appTitle');
 const h=$('#app-title');if(h)h.textContent=t('appTitle');
 const sb=$('#btn-search');if(sb)sb.textContent=t('search');
 const lb=$('#btn-lang');if(lb)lb.textContent=lang()==='en'?'繁中':'EN';
 const nav={footprint:'navFootprint',trips:'navTrips',pending:'navPending',stats:'navStats',theme:'navTheme'};
 $$('#tabbar button').forEach(b=>{const label=b.querySelector('.nav-label');if(label)label.textContent=t(nav[b.dataset.page]);});
 const tb=$('#tabbar');if(tb)tb.setAttribute('aria-label',lang()==='en'?'Main navigation':'主導覽');}
function setLang(l){settings().lang=l==='en'?'en':'zh';saveState();applyStaticLang();render();}


let state={trips:[],expenses:[],media:[],pending:[],settings:{theme:'deepsea',mode:'light',globeSpeed:1,tripView:'yearCards',lang:'zh'}};
let page='footprint', currentTripId=null, detailTab='itinerary', statsTab='expense', yearFilter='all', searchQuery='';
let searchFilters={q:'',year:'all',from:'',to:'',category:'all',min:'',max:''}, pendingGlobeFocus=null;

/* ---------- IndexedDB ---------- */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('travel-record',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function loadState(){try{const db=await idb();const v=await new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});if(v)state=Object.assign(state,v);}catch(e){console.warn(e);}}
async function saveState(){try{const db=await idb();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(JSON.parse(JSON.stringify(state)),'state');tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});}catch(e){console.warn(e);}}
const settings=()=>state.settings;
function toast(msg,ms=2500){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,ms);}
function applyTheme(name,mode,announce){if(name)settings().theme=name;if(mode)settings().mode=mode;normalizeThemeSettings(settings());document.documentElement.dataset.theme=settings().theme;document.documentElement.dataset.mode=settings().mode;document.body.dataset.theme=settings().theme;document.body.dataset.mode=settings().mode;document.querySelector('meta[name=theme-color]').content=currentTheme().bg;if(announce)toast(t('themeSwitched',{name:themeName(settings().theme)+' · '+modeName(settings().mode)}),800);saveState();if(page==='footprint')initGlobe();}

/* ---------- 衍生資料 ---------- */
const tripById=id=>state.trips.find(t=>t.id===id);
const tripExpenses=id=>state.expenses.filter(e=>e.tripId===id);
const tripMedia=id=>state.media.filter(m=>m.tripId===id);
const tripCities=id=>[...new Set(((tripById(id)||{}).destinations||[]).map(d=>d.cityName).filter(Boolean))];
const expenseCity=e=>String(e.city||e.cityName||'').trim();
const cityOptionKey=o=>String(o.name||'').toLowerCase()+'|'+String(o.en||'').toLowerCase();
function cityOptionsForTrip(tripId,extraCountry=''){const tr=tripById(tripId);const dests=(tr&&tr.destinations)||[];const out=[];const seen=new Set();
 const add=o=>{if(!o||!o.name)return;const k=cityOptionKey(o);if(seen.has(k))return;seen.add(k);out.push(o);};
 for(const d of dests)if(d.cityName){const info=countryInfo(d.countryCode||d.countryName);const known=info?(CITY_CATALOG[info[2]]||[]).find(c=>c.name===d.cityName||c.en.toLowerCase()===String(d.cityName).toLowerCase()):null;add(known||{name:d.cityName,en:d.cityName,countryCode:info?info[2]:''});}
 const countries=[];for(const d of dests){const info=countryInfo(d.countryCode||d.countryName);if(info&&!countries.includes(info[2]))countries.push(info[2]);}
 const extraInfo=countryInfo(String(extraCountry||'').trim());if(extraInfo&&!countries.includes(extraInfo[2]))countries.push(extraInfo[2]);
 const codes=countries.length?countries:Object.keys(CITY_CATALOG);
 for(const code of codes)for(const c of CITY_CATALOG[code]||[])add(c);
 return out;}
function canonicalCityName(value,options){const v=String(value||'').trim();if(!v)return'';const hit=(options||[]).find(o=>o.name===v||o.en.toLowerCase()===v.toLowerCase());return hit?hit.name:v;}
function cityPickerField(id,value){return `<div class="city-picker"><input id="${id}" value="${esc(value||'')}" placeholder="${t('cityPlaceholder')}" autocomplete="off"><div id="${id}-menu" class="city-menu" hidden></div></div>`;}
function attachCityPicker(id,getOptions){const input=$('#'+id),menu=$('#'+id+'-menu');if(!input||!menu)return;
 const show=(all=false)=>{const q=all?'':input.value.trim().toLowerCase();const options=getOptions()||[];
  const matches=options.filter(o=>!q||o.name.toLowerCase().includes(q)||o.en.toLowerCase().includes(q)).slice(0,80);
  menu.innerHTML=matches.length?matches.map((o,i)=>{const info=COUNTRIES.find(c=>c[2]===o.countryCode);const primary=lang()==='en'?o.en:o.name;const secondary=lang()==='en'?o.name:o.en;return `<button type="button" data-city-index="${i}"><span>${esc(primary)}</span><small>${esc(secondary)}${info?' · '+esc(countryDisplay(info[0])):''}</small></button>`;}).join(''):`<div class="city-empty">${t('cityNoMatch')}</div>`;
  menu.hidden=false;
  menu.querySelectorAll('[data-city-index]').forEach(b=>b.onmousedown=e=>{e.preventDefault();input.value=matches[+b.dataset.cityIndex].name;menu.hidden=true;input.dispatchEvent(new Event('change',{bubbles:true}));});};
 input.addEventListener('focus',()=>show(true));input.addEventListener('click',()=>show(true));input.addEventListener('input',()=>show(false));
 input.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true;if(e.key==='ArrowDown'){e.preventDefault();show(true);const first=menu.querySelector('button');if(first)first.focus();}});
 input.addEventListener('blur',()=>setTimeout(()=>{menu.hidden=true;},150));}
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
let globe=null, worldFeatures=null, selectedCountry=null, globeSelectHandler=null;
async function loadWorld(){if(worldFeatures)return worldFeatures;const topo=await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json')).json();worldFeatures=topojson.feature(topo,topo.objects.countries).features;return worldFeatures;}
function lerpColor(a,b,f){const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);const ch=sh=>Math.round(((pa>>sh)&255)+(((pb>>sh)&255)-((pa>>sh)&255))*f);return `rgb(${ch(16)},${ch(8)},${ch(0)})`;}
const featureZhName=f=>(COUNTRIES.find(cc=>cc[1]===f.properties.name)||[])[0]||null;
function ringContains(ring,lon,lat){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
 if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;}return inside;}
function featureContains(f,lon,lat){const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 for(const poly of polys){if(!ringContains(poly[0],lon,lat))continue;let hole=false;for(let k=1;k<poly.length;k++)if(ringContains(poly[k],lon,lat)){hole=true;break;}if(!hole)return true;}return false;}
function featureBBox(f){if(f._bbox)return f._bbox;let a=180,b=90,c=-180,d=-90;const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 for(const poly of polys)for(const ring of poly)for(const pt of ring){if(pt[0]<a)a=pt[0];if(pt[0]>c)c=pt[0];if(pt[1]<b)b=pt[1];if(pt[1]>d)d=pt[1];}
 return f._bbox=[a,b,c,d];}
function countryAt(lat,lon){if(!worldFeatures)return null;
 for(const f of worldFeatures){const bb=featureBBox(f);if(lon<bb[0]||lon>bb[2]||lat<bb[1]||lat>bb[3])continue;
  if(featureContains(f,lon,lat))return f;}
 /* 換日線附近（俄羅斯遠東、斐濟）再試 lon±360 */
 const alt=lon>0?lon-360:lon+360;
 for(const f of worldFeatures){if(featureContains(f,alt,lat))return f;}
 return null;}
function vec3ToLatLng(v){const r=v.length()||1;const lat=90-Math.acos(Math.max(-1,Math.min(1,v.y/r)))*180/Math.PI;
 let lng=Math.atan2(v.z,-v.x)*180/Math.PI-180;lng=((lng+540)%360)-180;return{lat,lng};}
async function globeTexture(){const th=currentTheme();const W=4096,H=2048,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle=th.ocean;x.fillRect(0,0,W,H);
 const counts={};for(const v of filteredVisits())counts[v.countryName]=(counts[v.countryName]||0)+1;
 const feats=await loadWorld().catch(()=>[]);
 const px=lon=>(lon+180)/360*W, py=lat=>(90-lat)/180*H;
 /* 貼圖只填色不描邊：等距圓柱貼圖在極區會把邊線擠成同心圓環，國界改由球面向量線條繪製（見 addBorderLines） */
 for(const f of feats){const name=f.properties.name;const zh=featureZhName(f);const n=counts[zh]||counts[name]||0;
  x.beginPath();const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const poly of polys)for(const ring of poly){ring.forEach(([lon,lat],i)=>{const X=px(lon),Y=py(lat);i?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();}
  x.fillStyle=(zh&&zh===selectedCountry)||name===selectedCountry?th.accent:(n>=3?th.visit3:n===2?th.visit2:n===1?th.visit1:th.land);x.fill();}
 /* 北極點是海洋：極冠填海洋色，避免高緯陸地在極點擠成糊環 */
 x.fillStyle=th.ocean;x.fillRect(0,0,W,py(87.5));
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;return tex;}
function latLngToVec3(lat,lng,r){const phi=(90-lat)*Math.PI/180,theta=(lng+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));}
/* 國界向量線條：沿經緯度細分後貼在球面上，極區不扭曲、放大維持銳利（對齊 Muse 版） */
async function addBorderLines(group,isAlive){const feats=await loadWorld().catch(()=>[]);if(!feats.length||(isAlive&&!isAlive()))return;
 const th=currentTheme();const pos=[];
 for(const f of feats){const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const poly of polys)for(const ring of poly){for(let i=0;i<ring.length-1;i++){const a=ring[i],b=ring[i+1];
   const dlon=b[0]-a[0],dlat=b[1]-a[1];if(Math.abs(dlon)>180)continue;
   const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dlon),Math.abs(dlat))/2));
   let prev=latLngToVec3(a[1],a[0],1.003);
   for(let k=1;k<=steps;k++){const cur=latLngToVec3(a[1]+dlat*k/steps,a[0]+dlon*k/steps,1.003);pos.push(prev.x,prev.y,prev.z,cur.x,cur.y,cur.z);prev=cur;}}}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 group.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:th.mapLine,transparent:true,opacity:.9,depthTest:true})));}
async function initGlobe(){const wrap=$('#globe-wrap');if(!wrap||typeof THREE==='undefined')return;
 if(globe){globe.dispose();}
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));wrap.prepend(renderer.domElement);
 const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(38,1,.1,100);let camDist=3.25,targetDist=3.25;camera.position.z=camDist;
 /* 取景對齊新版：Canvas 貼滿框框，直向放大 fov 維持水平視角 38°，球徑佔短邊約 93.8%，留白由取景產生 */
 const fitGlobe=()=>{const w=wrap.clientWidth||340,h=wrap.clientHeight||320;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<1?2*Math.atan(Math.tan(19*Math.PI/180)/camera.aspect)*180/Math.PI:38;camera.updateProjectionMatrix();};
 fitGlobe();addEventListener('resize',fitGlobe);
 const group=new THREE.Group();scene.add(group);
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.MeshPhongMaterial({shininess:18,specular:0x1a1a1a}));group.add(sphere);
 const refreshTexture=()=>globeTexture().then(tex=>{tex.anisotropy=renderer.capabilities.getMaxAnisotropy();if(sphere.material.map)sphere.material.map.dispose();sphere.material.map=tex;sphere.material.needsUpdate=true;});
 refreshTexture();
 scene.add(new THREE.AmbientLight(0xffffff,.95));const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(-2.5,1.8,3);scene.add(sun);
 const th=currentTheme();
 const cityPts=filteredVisits().filter(v=>v.lat!=null).map(v=>latLngToVec3(v.lat,v.lng,1.012));
 if(cityPts.length){const dc=document.createElement('canvas');dc.width=dc.height=64;const dx2=dc.getContext('2d');dx2.fillStyle='#fff';dx2.beginPath();dx2.arc(32,32,28,0,7);dx2.fill();
  const dotTex=new THREE.CanvasTexture(dc);
  const ring=new THREE.Points(new THREE.BufferGeometry().setFromPoints(cityPts),new THREE.PointsMaterial({color:th.cityRing,size:.046,sizeAttenuation:true,transparent:true,opacity:1,depthTest:true,map:dotTex,alphaTest:.1}));group.add(ring);
  const dots=new THREE.Points(new THREE.BufferGeometry().setFromPoints(cityPts),new THREE.PointsMaterial({color:th.city,size:.034,sizeAttenuation:true,transparent:true,opacity:1,depthTest:true,map:dotTex,alphaTest:.1}));group.add(dots);}
 let rotY=(-90-121)*Math.PI/180,rotX=23.7*Math.PI/180,targetRotY=null,targetRotX=null,dragging=false,lastInteract=0,px0=0,py0=0,pinch0=0,raf=0,alive=true;
 addBorderLines(group,()=>alive);
 const focusGlobe=(lat,lng,dist)=>{targetRotY=(-90-lng)*Math.PI/180;targetRotX=Math.max(-1.1,Math.min(1.1,lat*Math.PI/180));if(dist)targetDist=dist;lastInteract=Date.now();};
 const setSelectedInternal=name=>{selectedCountry=name;refreshTexture();};
 const handleTap=(clientX,clientY)=>{const rect=el.getBoundingClientRect();if(!rect.width)return;
  const ndc=new THREE.Vector2(((clientX-rect.left)/rect.width)*2-1,-((clientY-rect.top)/rect.height)*2+1);
  const ray=new THREE.Raycaster();ray.setFromCamera(ndc,camera);const hit=ray.intersectObject(sphere)[0];
  const clear=()=>{setSelectedInternal(null);focusGlobe(23.7,121,3.25);if(globeSelectHandler)globeSelectHandler(null);};
  if(!hit){clear();return;}
  const local=group.worldToLocal(hit.point.clone()).normalize();const ll=vec3ToLatLng(local);
  const f=countryAt(ll.lat,ll.lng);if(!f){clear();return;}
  const name=featureZhName(f)||f.properties.name;setSelectedInternal(name);focusGlobe(ll.lat,ll.lng,2.0);
  if(globeSelectHandler)globeSelectHandler({name,lat:ll.lat,lng:ll.lng});};
 const el=renderer.domElement;const pointers=new Map();let tapStart=null;
 el.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId);}catch(_){} dragging=pointers.size===1;px0=e.clientX;py0=e.clientY;pinch0=0;lastInteract=Date.now();if(pointers.size===1)tapStart={id:e.pointerId,x:e.clientX,y:e.clientY,time:Date.now(),moved:false};else if(tapStart)tapStart.moved=true;});
 el.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>7)tapStart.moved=true;
  if(pointers.size===2){const[a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0&&d>0)targetDist=Math.max(1.35,Math.min(4.6,targetDist*pinch0/d));pinch0=d;dragging=false;lastInteract=Date.now();return;}
  if(!dragging)return;const dx=e.clientX-px0,dy=e.clientY-py0;if(Math.abs(dx)>80||Math.abs(dy)>80){px0=e.clientX;py0=e.clientY;return;}rotY+=dx*.0025;rotX=Math.max(-1.2,Math.min(1.2,rotX+dy*.0025));px0=e.clientX;py0=e.clientY;lastInteract=Date.now();targetRotY=null;});
 const endPointer=(e,cancelled)=>{const wasTap=!cancelled&&tapStart&&tapStart.id===e.pointerId&&!tapStart.moved&&pointers.size===1&&Date.now()-tapStart.time<600;
  pointers.delete(e.pointerId);pinch0=0;dragging=false;if(pointers.size===1){const[a]=[...pointers.values()];px0=a.x;py0=a.y;dragging=true;}lastInteract=Date.now();
  if(wasTap){tapStart=null;handleTap(e.clientX,e.clientY);}else if(pointers.size===0)tapStart=null;};
 el.addEventListener('pointerup',e=>endPointer(e,false));el.addEventListener('pointercancel',e=>endPointer(e,true));el.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))endPointer(e,true);});
 el.addEventListener('dblclick',e=>{e.preventDefault();targetDist=Math.max(1.35,Math.min(4.6,targetDist*.72));lastInteract=Date.now();});
 el.addEventListener('wheel',e=>{e.preventDefault();targetDist=Math.max(1.35,Math.min(4.6,targetDist*(e.deltaY>0?1.1:.9)));lastInteract=Date.now();},{passive:false});
 function tick(){if(!alive)return;raf=requestAnimationFrame(tick);
  if(targetRotY!=null){let diff=targetRotY-rotY;diff=Math.atan2(Math.sin(diff),Math.cos(diff));rotY+=diff*.06;rotX+=(targetRotX-rotX)*.06;if(Math.abs(diff)<.002)targetRotY=null;}
  else if(!dragging&&Date.now()-lastInteract>5000&&targetDist>2.4){rotY+=.0011*(settings().globeSpeed||1);}
  camDist+=(targetDist-camDist)*.08;camera.position.z=camDist;group.rotation.set(rotX,rotY,0);renderer.render(scene,camera);}
 tick();
 globe={dispose(){alive=false;cancelAnimationFrame(raf);removeEventListener('resize',fitGlobe);renderer.dispose();el.remove();},
  focus: focusGlobe,
  zoom(f){targetDist=Math.max(1.35,Math.min(4.6,targetDist*f));lastInteract=Date.now();},
  setSelected: setSelectedInternal,
  reset(){setSelectedInternal(null);focusGlobe(23.7,121,3.25);if(globeSelectHandler)globeSelectHandler(null);}};}

function renderFootprint(){const vs=filteredVisits();const countries={};for(const v of vs){(countries[v.countryName]=countries[v.countryName]||{count:0,cities:new Set()});countries[v.countryName].count++;if(v.cityName)countries[v.countryName].cities.add(v.cityName);}
 const cityCount=new Set(vs.map(v=>v.countryName+'/'+v.cityName)).size;const totalDays=state.trips.reduce((s,t)=>s+tripDays(t),0);
 $('#app').innerHTML=`
 <div class="big-stats"><span><b>${Object.keys(countries).length}</b> ${t('countriesUnit')}</span><span><b>${cityCount}</b> ${t('citiesUnit')}</span><span><b>${state.trips.length}</b> ${t('tripsUnit')}</span><span><b>${totalDays}</b> ${t('daysUnit')}</span></div>
 <div class="row" style="margin-bottom:10px"><button class="chip ${yearFilter==='all'?'active':''}" data-year="all">${t('allYears')}</button>${years().map(y=>`<button class="chip ${yearFilter===y?'active':''}" data-year="${y}">${y}</button>`).join('')}</div>
 <div id="globe-wrap"><div id="selected-country" class="selected-country-panel" role="status" aria-live="polite" hidden></div><div class="globe-tools"><button id="g-in" aria-label="${t('zoomIn')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg></button><button id="g-out" aria-label="${t('zoomOut')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/></svg></button><button id="g-reset" aria-label="${t('resetGlobe')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button></div></div>
 <div class="globe-legend" aria-label="${t('visitedCountries')}"><span><i style="background:var(--visit-1)"></i>${t('visitOnce')}</span><span><i style="background:var(--visit-2)"></i>${t('visitTwice')}</span><span><i style="background:var(--visit-3)"></i>${t('visitThrice')}</span><span><i class="legend-city"></i>${t('cityDot')}</span></div>
 <p class="globe-credit">${t('globeCredit')}</p>
 <div class="row" style="justify-content:center;margin:8px 0 16px">${[['regionAsia',30,100],['regionEurope',50,15],['regionNorthAmerica',45,-100],['regionSouthAmerica',-15,-60],['regionAfrica',5,20],['regionOceania',-25,140]].map(r=>`<button class="chip" data-region="${r[1]},${r[2]}">${t(r[0])}</button>`).join('')}</div>
 ${state.trips.length===0?`<div class="card empty"><h3>${t('emptyTitle')}</h3><p>${t('emptySteps')}</p><div class="row" style="justify-content:center"><button class="btn primary" onclick="go('pending')">${t('uploadFirst')}</button><button class="btn" onclick="go('trips')">${t('addFirstTrip')}</button></div></div>`:''}
 <h3>${t('visitedCountries')}</h3>
 ${Object.entries(countries).map(([name,c])=>`<button class="country-row" data-country="${esc(name)}"><span>${esc(countryDisplay(name))}<span class="muted">　${[...c.cities].map(esc).join(lang()==='en'?', ':'、')}</span></span><span class="muted">${c.count} ${t('timesUnit')}</span></button>`).join('')||`<p class="muted">${t('noRecords')}</p>`}`;
 const updateSelectedPanel=name=>{const panel=$('#selected-country');if(!panel)return;
  $$('#app [data-country]').forEach(b=>{const on=!!name&&b.dataset.country===name;b.classList.toggle('active',on);b.style.outline=on?'2px solid var(--main)':'';});
  if(!name){panel.hidden=true;panel.innerHTML='';return;}
  const info=countries[name];const cities=info?[...info.cities]:[];
  panel.hidden=false;
  panel.innerHTML=`<button type="button" class="selected-country-close" aria-label="${t('close')}">×</button><b>${t('selectedCountry')}：${esc(countryDisplay(name))}</b><div class="muted">${info?`${t('visitedCities')}：${cities.map(esc).join(lang()==='en'?', ':'、')||'—'} · ${info.count} ${t('timesUnit')}`:t('noVisitYet')}</div>`;
  const closeBtn=panel.querySelector('.selected-country-close');if(closeBtn)closeBtn.onclick=()=>{if(globe)globe.reset();else{selectedCountry=null;updateSelectedPanel(null);}};};
 globeSelectHandler=info=>updateSelectedPanel(info?info.name:null);
 $$('#app [data-year]').forEach(b=>b.onclick=()=>{yearFilter=b.dataset.year;render();});
 $$('#app [data-region]').forEach(b=>b.onclick=()=>{const[la,ln]=b.dataset.region.split(',').map(Number);if(globe){globe.setSelected(null);globe.focus(la,ln,2.7);updateSelectedPanel(null);}});
 $$('#app [data-country]').forEach(b=>b.onclick=()=>{const v=vs.find(x=>x.countryName===b.dataset.country);if(v&&v.lat!=null&&globe){globe.setSelected(b.dataset.country);globe.focus(v.lat,v.lng,2.0);updateSelectedPanel(b.dataset.country);}});
 $('#g-in').onclick=()=>globe&&globe.zoom(.8);$('#g-out').onclick=()=>globe&&globe.zoom(1.25);$('#g-reset').onclick=()=>globe&&globe.reset();
 if(selectedCountry)updateSelectedPanel(selectedCountry);
 initGlobe();if(pendingGlobeFocus&&globe){globe.focus(pendingGlobeFocus.lat,pendingGlobeFocus.lng,2.0);pendingGlobeFocus=null;}}

/* ---------- 行程 ---------- */
function tripCard(tr){const c=coverOf(tr);return `<button class="trip-card" data-trip="${tr.id}"><div class="cover">${c?`<img src="${c.dataUrl}" style="${coverStyle(tr)}" alt="">`:esc(countryDisplay(tr.destinations?.[0]?.countryName||'')||t('tripFallback'))}</div><div class="body"><b>${esc(tr.title)}</b><div class="muted">${tr.startDate||t('dateTbd')}${tr.endDate?' – '+tr.endDate:''} · ${tripDays(tr)} ${t('daysUnit')}</div><div class="muted">${(tr.destinations||[]).map(d=>esc(countryDisplay(d.countryName))+(d.cityName?' · '+esc(d.cityName):'')).join(lang()==='en'?', ':'、')}</div></div></button>`;}
function renderTrips(){const view=settings().tripView||'yearCards';let list=[...state.trips].sort((a,b)=>(b.startDate||'').localeCompare(a.startDate||''));
 if(searchQuery)list=list.filter(t=>JSON.stringify(t).toLowerCase().includes(searchQuery.toLowerCase()));
 let body='';
 if(view==='timeline')body=list.map(t=>`<button class="country-row" data-trip="${t.id}"><span>${esc(t.title)}<span class="muted">　${t.startDate||t('dateTbd')}</span></span><span class="muted">${(t.destinations||[]).map(d=>esc(d.cityName||countryDisplay(d.countryName))).join(lang()==='en'?', ':'、')}</span></button>`).join('');
 else if(view==='byCountry'){const g={};for(const t of list)for(const d of t.destinations||[])(g[d.countryName]=g[d.countryName]||[]).push(t);body=Object.entries(g).map(([c,ts])=>`<h3>${esc(countryDisplay(c))}</h3><div class="grid">${[...new Set(ts)].map(tripCard).join('')}</div>`).join('');}
 else if(view==='yearCards'){const g={},undated=t('dateTbd');for(const t of list)(g[(t.startDate||undated).slice(0,4)]=g[(t.startDate||undated).slice(0,4)]||[]).push(t);body=Object.entries(g).sort().reverse().map(([y,ts])=>`<h3>${y}</h3><div class="grid">${ts.map(tripCard).join('')}</div>`).join('');}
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
 <div class="row"><button class="btn primary" id="f-save">${t('save')}</button><button class="btn" onclick="closeModal()">${t('cancel')}</button>${isNew?'':`<button class="btn" id="f-delete" style="color:var(--danger)">${t('deleteTrip')}</button>`}</div>`);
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
 <div class="row"><div style="flex:1"><label>${t('category')}</label><select id="e-cat">${CATEGORIES.map(c=>`<option value="${c}" ${preset.category===c?'selected':''}>${catName(c)}</option>`).join('')}</select></div><div style="flex:1"><label>${t('city')}</label>${cityPickerField('e-city',expenseCity(preset))}</div></div>
 <div class="row"><div style="flex:1"><label>${t('twdActualOpt')}</label><input id="e-twd" type="number" step="any" value="${preset.twdAmount??''}"></div><div style="flex:1"><label>${t('fxOpt')}</label><input id="e-fx" type="number" step="any" value="${preset.fxRate??''}"></div></div>
 <label>${t('notes')}</label><input id="e-notes" value="${esc(preset.notes||'')}"><div class="row"><button class="btn primary" id="e-save">${t('save')}</button><button class="btn" onclick="closeModal()">${t('cancel')}</button></div>`);
 attachCityPicker('e-city',()=>cityOptionsForTrip(tripId));
 $('#e-save').onclick=async()=>{const vals={tripId,title:$('#e-title').value||t('expense'),date:$('#e-date').value||null,amount:parseFloat($('#e-amount').value)||0,currency:$('#e-cur').value.toUpperCase()||'TWD',category:$('#e-cat').value,city:canonicalCityName($('#e-city').value,cityOptionsForTrip(tripId)),twdAmount:parseFloat($('#e-twd').value)||null,fxRate:parseFloat($('#e-fx').value)||null,fxSource:$('#e-fx').value?t('manual'):(preset.fxSource||''),fxDate:preset.fxDate||null,notes:$('#e-notes').value};
  if(!vals.twdAmount&&!vals.fxRate&&vals.currency!=='TWD'&&vals.date){try{const r=await (await fetch(`https://api.frankfurter.dev/v2/rate/${vals.currency}/TWD?date=${vals.date}`)).json();if(r.rate){vals.fxRate=r.rate;vals.fxDate=r.date||vals.date;vals.fxSource=t('fxFrankfurter');}}catch(_){}}
  if(isEdit)Object.assign(existing,vals);else state.expenses.push({id:uid(),...vals});
  saveState();closeModal();render();toast(isEdit?t('savedExpense'):t('addedExpense'));};}

/* ---------- 封面編輯與裁切（拖曳＋手勢縮放，無滑桿） ---------- */
function coverEditor(tr){const media=tripMedia(tr.id);
 modal(`<h2>${t('editCover')}</h2><div class="row"><label class="btn primary">${t('uploadNewPhoto')}<input type="file" id="cover-up" accept="image/*" hidden></label><button class="btn" id="cover-remove">${t('removeCover')}</button></div>
 <div class="media-grid" style="margin-top:14px">${media.map(m=>`<figure><img src="${m.dataUrl}" data-cover-pick="${m.id}" style="cursor:pointer;${tr.coverMediaId===m.id?'outline:3px solid var(--main)':''}" alt=""><figcaption>${esc(kindName(m.kind))}${tr.coverMediaId===m.id?' · '+t('currentCover'):''}</figcaption></figure>`).join('')||`<p class="muted">${t('noTripPhotos')}</p>`}</div>`);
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
 <div class="row"><div style="flex:1"><label>${t('country')}</label><input id="p-country" list="country-list" value="${esc(p.countryName||'')}"><datalist id="country-list">${COUNTRIES.map(c=>`<option value="${c[0]}">`).join('')}</datalist></div><div style="flex:1"><label>${t('city')}</label>${cityPickerField('p-city',p.cityName||'')}</div></div>
 <label>${t('date')}</label><input id="p-date" type="date" value="${p.date||''}">
 ${p.kind==='照片'?'':`<div class="row"><div style="flex:1"><label>${t('amountOpt')}</label><input id="p-amount" type="number" step="any" value="${p.amount??''}"></div><div style="width:120px"><label>${t('currency')}</label><input id="p-cur" value="${p.currency||'JPY'}"></div></div><label>${t('category')}</label><select id="p-cat">${CATEGORIES.map(c=>`<option value="${c}" ${p.category===c?'selected':''}>${catName(c)}</option>`).join('')}</select>`}
 <label>${t('intoTrip')}</label><select id="p-trip"><option value="">${t('pleaseSelect')}</option>${state.trips.map(t=>`<option value="${t.id}" ${p.suggestedTripId===t.id?'selected':''}>${esc(t.title)}</option>`).join('')}<option value="__new">${t('createNewTrip')}</option></select>
 <div class="row"><button class="btn primary" id="p-save">${t('confirmInto')}</button><button class="btn" onclick="closeModal()">${t('later')}</button></div>`);
 const pendingCityOptions=()=>cityOptionsForTrip($('#p-trip').value==='__new'?'':$('#p-trip').value,$('#p-country').value);
 attachCityPicker('p-city',pendingCityOptions);
 $('#p-trip').onchange=()=>{const tr=tripById($('#p-trip').value);if(tr&&tr.destinations&&tr.destinations[0])$('#p-country').value=tr.destinations[0].countryName||'';const menu=$('#p-city-menu');if(menu&&!menu.hidden)$('#p-city').dispatchEvent(new Event('focus',{bubbles:true}));};
 $('#p-country').addEventListener('input',()=>{const menu=$('#p-city-menu');if(menu&&!menu.hidden)$('#p-city').dispatchEvent(new Event('focus',{bubbles:true}));});
 $('#p-save').onclick=async()=>{let tripId=$('#p-trip').value;if(!tripId)return toast(t('selectTripFirst'));
  const countryName=$('#p-country').value.trim(),cityName=canonicalCityName($('#p-city').value,pendingCityOptions()),info=countryInfo(countryName);
  if(tripId==='__new'){const nt={id:uid(),title:$('#p-title').value||(countryName+cityName),startDate:$('#p-date').value||null,endDate:$('#p-date').value||null,status:'confirmed',summary:'',notes:'',coverMediaId:null,coverCrop:{x:50,y:50,scale:1},itinerary:[],destinations:countryName?[{countryName,countryCode:info?info[2]:'',cityName,lat:p.lat??(info?info[3]:null),lng:p.lng??(info?info[4]:null)}]:[]};state.trips.push(nt);tripId=nt.id;}
  const tr=tripById(tripId);
  if(countryName&&!(tr.destinations||[]).some(d=>d.countryName===countryName&&d.cityName===cityName)){tr.destinations=tr.destinations||[];tr.destinations.push({countryName,countryCode:info?info[2]:'',cityName,lat:p.lat??(info?info[3]:null),lng:p.lng??(info?info[4]:null)});}
  if(p.dataUrl)state.media.push({id:uid(),tripId,kind:p.kind,caption:$('#p-title').value,dataUrl:p.dataUrl});
  if(p.kind!=='照片'){const amount=parseFloat($('#p-amount').value);if(!isNaN(amount)){const e={id:uid(),tripId,title:$('#p-title').value||kindName(p.kind),date:$('#p-date').value||null,amount,currency:$('#p-cur').value.toUpperCase()||'JPY',category:$('#p-cat').value,city:cityName,notes:''};
   if(e.currency!=='TWD'&&e.date){try{const r=await (await fetch(`https://api.frankfurter.dev/v2/rate/${e.currency}/TWD?date=${e.date}`)).json();if(r.rate){e.fxRate=r.rate;e.fxDate=r.date||e.date;e.fxSource=t('fxFrankfurter');}}catch(_){}}
   state.expenses.push(e);}}
  state.pending=state.pending.filter(x=>x.id!==p.id);saveState();closeModal();render();toast(t('confirmedInto'));};}

/* ---------- 統計：分類圓餅圖＋A 下拉選單選範圍 ---------- */
const catColors=()=>{const th=currentTheme();return{'交通':th.main,'住宿':th.visit2,'餐飲':th.accent,'門票活動':th.success,'購物':th.warning,'其他':th.textMuted};};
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
   return `<circle class="pie-slice" data-drill-cat="${c}" cx="110" cy="110" r="${R}" fill="none" stroke="${catColors()[c]}" stroke-width="36" stroke-dasharray="${Math.max(0,len-1.5)} ${CIRC-len+1.5}" transform="rotate(${-90+start*360} 110 110)"><title>${esc(catName(c))} ${Math.round(frac*100)}%</title></circle>`;}).join('');
  const pie=list.length?`<div class="pie-wrap"><svg class="pie-svg" viewBox="0 0 220 220" role="img" aria-label="${t('categoryPie')}">${twd>0?slices:`<circle cx="110" cy="110" r="${R}" fill="none" stroke="var(--border)" stroke-width="36"/>`}</svg><div class="pie-center"><span class="muted">${t('byCategory')}</span><b>TWD ${num(twd)}</b>${missing?`<span class="muted">${t('fxMissing',{n:missing})}</span>`:''}</div></div>`
   :`<p class="muted" style="text-align:center">${t('noScopeExpenses')}</p>`;
  const ranking=cats.map(c=>{const pct=twd>0?Math.round(byCat[c].twd/twd*100)+'%':t('pctTbd');
   const orig=Object.entries(byCat[c].byCur).map(([cur,v])=>fmtMoney(v,cur)).join(lang()==='en'?', ':'、');
   return `<button class="country-row pie-row ${statsDrillCategory===c?'active':''}" data-drill-cat="${c}"><span><i class="pie-dot" style="background:${catColors()[c]}"></i>${esc(catName(c))}<span class="muted">　${byCat[c].count} ${t('entriesUnit')} · ${esc(orig)}</span></span><span><b>${pct}</b><span class="muted">　TWD ${num(byCat[c].twd)}</span></span></button>`;}).join('');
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
function renderTheme(){normalizeThemeSettings(settings());const mode=settings().mode;
 $('#app').innerHTML=`<h2>${t('theme')}</h2><div class="theme-grid">${Object.entries(THEMES).map(([k,modes])=>{const th=modes[mode];return `<button class="theme-card ${settings().theme===k?'active':''}" data-theme="${k}"><span class="swatches"><i style="background:${th.bg}"></i><i style="background:${th.main}"></i><i style="background:${th.accent}"></i><i style="background:${th.visit2}"></i><i style="background:${th.city}"></i></span>${themeName(k)}${settings().theme===k?t('inUse'):''}</button>`;}).join('')}</div>
 <div class="card" style="margin-top:14px"><h3>${t('appearance')}</h3><div class="row"><button class="chip ${mode==='light'?'active':''}" data-mode="light">${t('modeLight')}</button><button class="chip ${mode==='dark'?'active':''}" data-mode="dark">${t('modeDark')}</button></div></div>
 <div class="card"><h3>${t('globeSpeed')}</h3><p class="muted">${t('speedHint')}</p><input type="range" id="speed" min="1" max="10" step="0.1" value="${settings().globeSpeed||1}"><p><b id="speed-val">${(settings().globeSpeed||1).toFixed(1)} ${t('speedUnit')}</b></p></div>
 <div class="card"><h3>${t('language')}</h3><div class="row"><button class="chip ${lang()==='zh'?'active':''}" data-lang="zh">${t('langZh')}</button><button class="chip ${lang()==='en'?'active':''}" data-lang="en">${t('langEn')}</button></div></div>
 <div class="card"><h3>${t('backupRestore')}</h3><p class="muted">${t('backupHint')}</p>
 <div class="row"><button class="btn primary" id="backup">${t('exportBackup')}</button><label class="btn">${t('restoreBackup')}<input type="file" id="restore" accept=".zip" hidden></label></div></div>`;
 $$('#app [data-theme]').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.theme,null,true);renderTheme();});
 $$('#app [data-mode]').forEach(b=>b.onclick=()=>{applyTheme(null,b.dataset.mode,true);renderTheme();});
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
  state={trips:data.trips||[],expenses:data.expenses||[],media,pending:data.pending||[],settings:normalizeThemeSettings(Object.assign({theme:'deepsea',mode:'light',globeSpeed:1,tripView:'yearCards',lang:'zh'},data.settings))};
  await saveState();applyTheme();render();toast(t('restoredBackup'));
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
(async()=>{await loadState();state.settings=normalizeThemeSettings(Object.assign({theme:'deepsea',mode:'light',globeSpeed:1,tripView:'yearCards',lang:'zh'},state.settings));applyTheme();applyStaticLang();render();
 if('serviceWorker' in navigator){try{await navigator.serviceWorker.register('sw.js');}catch(e){console.warn(e);}}})();
