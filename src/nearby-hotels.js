// Optional nearby accommodation discovery for KAVESO company results.
import { findShoppingMall } from './shopping-malls.js';
import { findCuratedHotels } from './hotel-directory.js';
// Uses OpenStreetMap Nominatim + Overpass; requests run only after the visitor clicks.
const labels = {
  en:{searchHeading:"Search nearby hotels",searchHelp:"Enter a company, hotel area, city or address.",searchPlaceholder:"Company, city or address…",searchButton:"Search hotels",emptySearch:"Enter a company, city or address to search.",button:"Nearby hotels",approx:"Location is estimated from the company name and country; confirm the exact address before booking.",loading:"Finding nearby accommodation…",none:"No named hotels were found within 10 km.",error:"Nearby hotels are temporarily unavailable. Please try again.",distance:"away",map:"Map",attribution:"Hotel data © OpenStreetMap contributors",mapCompany:"Map & Directions",website:"Official website",request:"Request booking"},
  ar:{searchHeading:"البحث عن الفنادق القريبة",searchHelp:"أدخل اسم شركة أو منطقة أو مدينة أو عنواناً.",searchPlaceholder:"اسم الشركة أو المدينة أو العنوان…",searchButton:"ابحث عن الفنادق",emptySearch:"أدخل اسم شركة أو مدينة أو عنواناً للبحث.",button:"الفنادق القريبة",approx:"الموقع تقريبي اعتماداً على اسم الشركة والبلد؛ يرجى التأكد من العنوان قبل الحجز.",loading:"جارٍ البحث عن أماكن الإقامة القريبة…",none:"لم نعثر على فنادق مسماة ضمن 10 كم.",error:"خدمة الفنادق القريبة غير متاحة مؤقتاً. حاول مجدداً.",distance:"على بُعد",map:"الخريطة",attribution:"بيانات الفنادق © مساهمو OpenStreetMap",mapCompany:"الخريطة والاتجاهات",website:"الموقع الرسمي",request:"طلب الحجز"},
  fr:{searchHeading:"Rechercher des hôtels à proximité",searchHelp:"Saisissez une entreprise, une zone, une ville ou une adresse.",searchPlaceholder:"Entreprise, ville ou adresse…",searchButton:"Rechercher des hôtels",emptySearch:"Saisissez une entreprise, une ville ou une adresse.",button:"Hôtels à proximité",approx:"La position est estimée à partir du nom et du pays de l’entreprise ; vérifiez l’adresse avant de réserver.",loading:"Recherche des hébergements à proximité…",none:"Aucun hôtel nommé trouvé dans un rayon de 10 km.",error:"Le service est temporairement indisponible. Réessayez.",distance:"à",map:"Carte",attribution:"Données © contributeurs OpenStreetMap",mapCompany:"Carte et itinéraire",website:"Site officiel",request:"Demander une réservation"},
  es:{searchHeading:"Buscar hoteles cercanos",searchHelp:"Introduce una empresa, zona, ciudad o dirección.",searchPlaceholder:"Empresa, ciudad o dirección…",searchButton:"Buscar hoteles",emptySearch:"Introduce una empresa, ciudad o dirección.",button:"Hoteles cercanos",approx:"La ubicación se estima a partir del nombre y el país de la empresa; confirma la dirección antes de reservar.",loading:"Buscando alojamientos cercanos…",none:"No se encontraron hoteles con nombre en 10 km.",error:"El servicio no está disponible temporalmente. Inténtalo de nuevo.",distance:"a",map:"Mapa",attribution:"Datos © colaboradores de OpenStreetMap",mapCompany:"Mapa y cómo llegar",website:"Sitio web oficial",request:"Solicitar reserva"},
  de:{searchHeading:"Hotels in der Nähe suchen",searchHelp:"Unternehmen, Gebiet, Stadt oder Adresse eingeben.",searchPlaceholder:"Unternehmen, Stadt oder Adresse…",searchButton:"Hotels suchen",emptySearch:"Bitte Unternehmen, Stadt oder Adresse eingeben.",button:"Hotels in der Nähe",approx:"Der Standort wird anhand von Firmenname und Land geschätzt; bitte vor der Buchung die genaue Adresse prüfen.",loading:"Suche nach Unterkünften in der Nähe…",none:"Keine benannten Hotels im Umkreis von 10 km gefunden.",error:"Der Dienst ist vorübergehend nicht verfügbar. Bitte erneut versuchen.",distance:"entfernt",map:"Karte",attribution:"Kartendaten © OpenStreetMap-Mitwirkende",mapCompany:"Karte und Route",website:"Offizielle Website",request:"Reservierung anfragen"},
  pt:{searchHeading:"Pesquisar hotéis próximos",searchHelp:"Introduza uma empresa, zona, cidade ou endereço.",searchPlaceholder:"Empresa, cidade ou endereço…",searchButton:"Pesquisar hotéis",emptySearch:"Introduza uma empresa, cidade ou endereço.",button:"Hotéis próximos",approx:"A localização é estimada pelo nome e país da empresa; confirme o endereço exato antes de reservar.",loading:"A procurar alojamentos próximos…",none:"Não foram encontrados hotéis identificados num raio de 10 km.",error:"O serviço está temporariamente indisponível. Tente novamente.",distance:"de distância",map:"Mapa",attribution:"Dados © colaboradores do OpenStreetMap",mapCompany:"Mapa e direções",website:"Site oficial",request:"Solicitar reserva"},
  zh:{searchHeading:"搜索附近酒店",searchHelp:"输入公司、酒店区域、城市或地址。",searchPlaceholder:"公司、城市或地址…",searchButton:"搜索酒店",emptySearch:"请输入公司、城市或地址。",button:"附近酒店",approx:"位置根据公司名称和国家估算；预订前请确认准确地址。",loading:"正在搜索附近住宿…",none:"10 公里范围内未找到有名称的酒店。",error:"附近酒店服务暂时不可用，请重试。",distance:"距离",map:"地图",attribution:"酒店数据 © OpenStreetMap 贡献者",mapCompany:"地图与路线",website:"官方网站",request:"申请预订"},
  tr:{searchHeading:"Yakındaki otelleri ara",searchHelp:"Şirket, bölge, şehir veya adres girin.",searchPlaceholder:"Şirket, şehir veya adres…",searchButton:"Otelleri ara",emptySearch:"Aramak için şirket, şehir veya adres girin.",button:"Yakındaki oteller",approx:"Konum şirket adı ve ülkesine göre tahmin edilir; rezervasyondan önce tam adresi doğrulayın.",loading:"Yakındaki konaklama yerleri aranıyor…",none:"10 km içinde isimli otel bulunamadı.",error:"Hizmet geçici olarak kullanılamıyor. Lütfen tekrar deneyin.",distance:"uzaklıkta",map:"Harita",attribution:"Veriler © OpenStreetMap katkıcıları",mapCompany:"Harita ve yol tarifi",website:"Resmî web sitesi",request:"Rezervasyon iste"},
  it:{searchHeading:"Cerca hotel nelle vicinanze",searchHelp:"Inserisci un’azienda, una zona, una città o un indirizzo.",searchPlaceholder:"Azienda, città o indirizzo…",searchButton:"Cerca hotel",emptySearch:"Inserisci un’azienda, una città o un indirizzo.",button:"Hotel nelle vicinanze",approx:"La posizione è stimata dal nome e dal paese dell’azienda; verifica l’indirizzo esatto prima di prenotare.",loading:"Ricerca degli alloggi nelle vicinanze…",none:"Nessun hotel nominato trovato entro 10 km.",error:"Il servizio non è temporaneamente disponibile. Riprova.",distance:"di distanza",map:"Mappa",attribution:"Dati © collaboratori OpenStreetMap",mapCompany:"Mappa e indicazioni",website:"Sito ufficiale",request:"Richiedi prenotazione"},
  ru:{searchHeading:"Найти отели поблизости",searchHelp:"Введите компанию, район, город или адрес.",searchPlaceholder:"Компания, город или адрес…",searchButton:"Найти отели",emptySearch:"Введите компанию, город или адрес.",button:"Отели поблизости",approx:"Местоположение определено приблизительно по названию компании и стране; уточните адрес перед бронированием.",loading:"Поиск ближайшего жилья…",none:"В радиусе 10 км не найдено отелей с названием.",error:"Сервис временно недоступен. Попробуйте ещё раз.",distance:"от",map:"Карта",attribution:"Данные © участники OpenStreetMap",mapCompany:"Карта и маршрут",website:"Официальный сайт",request:"Запросить бронь"},
  ja:{searchHeading:"近くのホテルを検索",searchHelp:"会社名、地域、都市、住所を入力してください。",searchPlaceholder:"会社名、都市、住所…",searchButton:"ホテルを検索",emptySearch:"検索する会社名、都市、住所を入力してください。",button:"近くのホテル",approx:"会社名と国から推定した位置です。予約前に正確な住所を確認してください。",loading:"近くの宿泊施設を検索中…",none:"10 km以内に名称のあるホテルは見つかりませんでした。",error:"サービスは一時的に利用できません。もう一度お試しください。",distance:"離れています",map:"地図",attribution:"ホテルデータ © OpenStreetMap 貢献者",mapCompany:"地図とルート",website:"公式サイト",request:"予約をリクエスト"}
};

const curatedLabels = {
  en:{title:"Hotels in the KAVESO global business directory",website:"Website",map:"Map",source:"Source",reference:"directory reference",disclaimer:"Directory entries link to hotel, operator or destination references. Confirm the current address and availability with the property before booking.",matches:"KAVESO directory matches",checking:"Live nearby results are being checked.",request:"Request booking"},
  ar:{title:"فنادق دليل الأعمال العالمي KAVESO",website:"الموقع الإلكتروني",map:"الخريطة",source:"المصدر",reference:"مرجع الدليل",disclaimer:"ترتبط السجلات بمراجع الفنادق أو المشغلين أو الوجهات. يرجى تأكيد العنوان والتوافر مع الفندق قبل الحجز.",matches:"نتائج دليل KAVESO",checking:"يجري التحقق من النتائج القريبة المباشرة.",request:"طلب الحجز"},
  fr:{title:"Hôtels de l’annuaire commercial mondial KAVESO",website:"Site web",map:"Carte",source:"Source",reference:"référence de l’annuaire",disclaimer:"Les fiches renvoient vers des références d’hôtels, d’exploitants ou de destinations. Confirmez l’adresse et la disponibilité auprès de l’établissement avant de réserver.",matches:"Résultats de l’annuaire KAVESO",checking:"Vérification des résultats à proximité en direct.",request:"Demander une réservation"},
  es:{title:"Hoteles del directorio empresarial global de KAVESO",website:"Sitio web",map:"Mapa",source:"Fuente",reference:"referencia del directorio",disclaimer:"Las fichas enlazan a referencias de hoteles, operadores o destinos. Confirma la dirección y disponibilidad con el establecimiento antes de reservar.",matches:"Resultados del directorio KAVESO",checking:"Comprobando resultados cercanos en directo.",request:"Solicitar reserva"},
  de:{title:"Hotels im globalen Unternehmensverzeichnis von KAVESO",website:"Website",map:"Karte",source:"Quelle",reference:"Verzeichniseintrag",disclaimer:"Die Einträge verweisen auf Hotel-, Betreiber- oder Destinationsquellen. Bitte bestätigen Sie Adresse und Verfügbarkeit vor der Buchung direkt beim Hotel.",matches:"Treffer im KAVESO-Verzeichnis",checking:"Live-Ergebnisse in der Nähe werden geprüft.",request:"Reservierung anfragen"},
  pt:{title:"Hotéis do diretório empresarial global KAVESO",website:"Site",map:"Mapa",source:"Fonte",reference:"referência do diretório",disclaimer:"Os registos ligam a referências de hotéis, operadores ou destinos. Confirme a morada e a disponibilidade com o estabelecimento antes de reservar.",matches:"Resultados do diretório KAVESO",checking:"A verificar resultados próximos em tempo real.",request:"Solicitar reserva"},
  zh:{title:"KAVESO全球商业目录酒店",website:"网站",map:"地图",source:"来源",reference:"目录参考",disclaimer:"目录条目链接至酒店、运营商或目的地参考资料。预订前请向酒店确认地址和房态。",matches:"KAVESO目录匹配结果",checking:"正在核查实时附近结果。",request:"申请预订"},
  tr:{title:"KAVESO küresel iş rehberindeki oteller",website:"Web sitesi",map:"Harita",source:"Kaynak",reference:"rehber referansı",disclaimer:"Kayıtlar otel, işletmeci veya destinasyon kaynaklarına bağlantı verir. Rezervasyondan önce adresi ve müsaitliği tesisle doğrulayın.",matches:"KAVESO rehber sonuçları",checking:"Canlı yakındaki sonuçlar kontrol ediliyor.",request:"Rezervasyon iste"},
  it:{title:"Hotel nell’elenco commerciale globale KAVESO",website:"Sito web",map:"Mappa",source:"Fonte",reference:"riferimento dell’elenco",disclaimer:"Le schede rimandano a riferimenti di hotel, gestori o destinazioni. Prima di prenotare, conferma indirizzo e disponibilità con la struttura.",matches:"Risultati dell’elenco KAVESO",checking:"Verifica dei risultati nelle vicinanze in corso.",request:"Richiedi prenotazione"},
  ru:{title:"Отели в глобальном деловом каталоге KAVESO",website:"Веб-сайт",map:"Карта",source:"Источник",reference:"ссылка на каталог",disclaimer:"Записи содержат ссылки на отели, операторов или направления. Перед бронированием уточните адрес и наличие мест непосредственно в отеле.",matches:"Результаты каталога KAVESO",checking:"Проверяются актуальные результаты поблизости.",request:"Запросить бронь"},
  ja:{title:"KAVESOグローバルビジネスディレクトリのホテル",website:"ウェブサイト",map:"地図",source:"出典",reference:"ディレクトリ参照",disclaimer:"掲載情報はホテル、運営会社、目的地の参照先にリンクしています。予約前に住所と空室状況を施設へご確認ください。",matches:"KAVESOディレクトリの検索結果",checking:"近隣の最新結果を確認しています。",request:"予約をリクエスト"}
};


const extraLabels = {
  en:{mapsSearch:"Google Maps — search hotels",mapsNear:"Google Maps — hotels near this location",osm:"OpenStreetMap",mall:"Shopping mall",mallWebsite:"Mall website",directory:"KAVESO directory listings"},
  ar:{mapsSearch:"خرائط Google — البحث عن الفنادق",mapsNear:"خرائط Google — فنادق قرب هذا الموقع",osm:"OpenStreetMap",mall:"مركز تجاري",mallWebsite:"موقع المركز التجاري",directory:"فنادق دليل KAVESO"},
  fr:{mapsSearch:"Google Maps — rechercher des hôtels",mapsNear:"Google Maps — hôtels près de cet endroit",osm:"OpenStreetMap",mall:"Centre commercial",mallWebsite:"Site du centre commercial",directory:"Hôtels du répertoire KAVESO"},
  es:{mapsSearch:"Google Maps — buscar hoteles",mapsNear:"Google Maps — hoteles cerca de esta ubicación",osm:"OpenStreetMap",mall:"Centro comercial",mallWebsite:"Web del centro comercial",directory:"Hoteles del directorio KAVESO"},
  de:{mapsSearch:"Google Maps — Hotels suchen",mapsNear:"Google Maps — Hotels in der Nähe",osm:"OpenStreetMap",mall:"Einkaufszentrum",mallWebsite:"Website des Einkaufszentrums",directory:"KAVESO-Verzeichniseinträge"},
  pt:{mapsSearch:"Google Maps — pesquisar hotéis",mapsNear:"Google Maps — hotéis perto deste local",osm:"OpenStreetMap",mall:"Centro comercial",mallWebsite:"Site do centro comercial",directory:"Hotéis do diretório KAVESO"},
  zh:{mapsSearch:"Google 地图 — 搜索酒店",mapsNear:"Google 地图 — 此位置附近的酒店",osm:"OpenStreetMap",mall:"购物中心",mallWebsite:"购物中心网站",directory:"KAVESO目录酒店"},
  tr:{mapsSearch:"Google Maps — otel ara",mapsNear:"Google Maps — bu konuma yakın oteller",osm:"OpenStreetMap",mall:"Alışveriş merkezi",mallWebsite:"Alışveriş merkezi web sitesi",directory:"KAVESO rehber kayıtları"},
  it:{mapsSearch:"Google Maps — cerca hotel",mapsNear:"Google Maps — hotel vicino a questa posizione",osm:"OpenStreetMap",mall:"Centro commerciale",mallWebsite:"Sito del centro commerciale",directory:"Hotel nell’elenco KAVESO"},
  ru:{mapsSearch:"Google Maps — поиск отелей",mapsNear:"Google Maps — отели рядом с этим местом",osm:"OpenStreetMap",mall:"Торговый центр",mallWebsite:"Сайт торгового центра",directory:"Отели каталога KAVESO"},
  ja:{mapsSearch:"Google マップ — ホテルを検索",mapsNear:"Google マップ — この場所の近くのホテル",osm:"OpenStreetMap",mall:"ショッピングモール",mallWebsite:"モールのウェブサイト",directory:"KAVESOディレクトリ掲載ホテル"}
};
const extra = key => (extraLabels[getLang()] || extraLabels.en)[key] || extraLabels.en[key];

const getLang = () => {
  try { const lang=localStorage.getItem("kaveso-language")||"en"; return labels[lang]?lang:"en"; }
  catch { return "en"; }
};
const t = key => labels[getLang()][key] || labels.en[key];
const cache = new Map();
// Bound public-network requests so a slow map provider cannot leave the hotel button spinning forever.
const fetchWithTimeout = async (url, options = {}, timeoutMs = 12000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => {
  switch (character) {
    case "&": return "&amp;";
    case "<": return "&lt;";
    case ">": return "&gt;";
    case '"': return "&quot;";
    case "'": return "&#39;";
    default: return character;
  }
});
const renderCuratedHotels = (panel, query) => {
  const hotels = findCuratedHotels(query);
  if (!hotels.length) return false;
  const copy = curatedLabels[getLang()] || curatedLabels.en;
  panel.innerHTML = "<p><strong>" + escapeHtml(copy.title) + "</strong></p>" +
    hotels.map(h => {
      const mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(h.name + ", " + h.address);
      const website = h.website ? '<a href="' + escapeHtml(h.website) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(copy.website) + ' ↗</a>' : "";
      const phone = h.phone ? '<small>' + escapeHtml(h.phone) + '</small>' : "";
      const requestButton = '<button type="button" class="nearby-hotel-request" data-hotel-request data-hotel-name="' + escapeHtml(h.name) + '" data-hotel-ref="' + escapeHtml(h.id) + '">' + escapeHtml(copy.request) + '</button>';
      return '<article class="nearby-hotel"><strong>' + escapeHtml(h.name) + '</strong><small>' + escapeHtml(h.address) + '</small>' + phone +
        '<a href="' + mapUrl + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(copy.map) + ' ↗</a>' + website + requestButton +
        '<small>' + escapeHtml(copy.source) + ': <a href="' + escapeHtml(h.source) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(copy.reference) + ' ↗</a></small></article>';
    }).join("") +
    '<p class="nearby-hotels-credit">' + escapeHtml(copy.disclaimer) + '</p>';
  panel.hidden = false;
  return true;
};
const kmBetween = (a,b,c,d) => {
  const rad=x=>x*Math.PI/180, R=6371, dLat=rad(c-a), dLon=rad(d-b);
  const q=Math.sin(dLat/2)**2+Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(dLon/2)**2;
  return 2*R*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));
};
const style = document.createElement("style");
style.textContent = `
.company-location-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}
.company-location-actions .company-action-link,.company-location-actions .nearby-hotels-button{display:inline-flex;align-items:center;justify-content:center;flex:1 1 calc(50% - 7px);min-width:0;min-height:40px;margin:0;padding:9px 10px;border:1px solid #d9d6ff;border-radius:9px;background:#f7f6ff;color:#574bc9;text-align:center;text-decoration:none;font:700 10px 'DM Sans',sans-serif;cursor:pointer}
.company-location-actions .nearby-hotels-button{background:linear-gradient(110deg,#7568e9,#4b9ddd);border-color:transparent;color:#fff}
.company-location-actions .company-action-link:hover{background:#eceaff;border-color:#a99eff}
.nearby-hotels-results{flex-basis:100%;width:100%;margin-top:4px;padding:12px;border:1px solid #e4e6f1;border-radius:10px;background:#fbfbff}
.nearby-hotels-results[hidden]{display:none}
.nearby-hotels-results p{min-height:0;margin:4px 0 9px;font-size:11px;line-height:1.55;color:#65708a}
.nearby-hotel{padding:9px 0;border-bottom:1px solid #eceef5}
.nearby-hotel:last-of-type{border-bottom:0}
.nearby-hotel strong{display:block;color:#202b50;font-size:12px}
.nearby-hotel small{display:block;margin-top:3px;color:#78839b;font-size:10px}
.nearby-hotel a{display:inline-block;margin:5px 8px 0 0;color:#5d53ce;font-size:10px;font-weight:700}
.nearby-hotels-credit{margin-top:8px!important;font-size:9px!important;color:#929bb0!important}
@media(max-width:420px){.company-location-actions .company-action-link,.company-location-actions .nearby-hotels-button{flex:1 1 100%;min-height:42px}}
`;

style.textContent += ".hotel-search-cta>.nearby-hotels-results{display:block;flex:0 0 100%;width:100%;box-sizing:border-box;min-width:0}\n.hotel-search-cta>.nearby-hotels-results[hidden]{display:none}\n.company-location-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}\n.company-location-actions>.nearby-hotels-results{display:block;flex:0 0 100%;width:100%;box-sizing:border-box}\n.company-location-actions>.nearby-hotels-results[hidden]{display:none}\n.company-location-actions>.nearby-hotels-button{border:1px solid #d9d1ff;border-radius:9px;padding:9px 12px;background:#f2edff;color:#5d43b7;font:700 12px 'DM Sans',sans-serif;cursor:pointer}\n.company-location-actions>.nearby-hotels-button:disabled{opacity:.6;cursor:wait}\n";
style.textContent += `
.nearby-hotels-results{padding:15px;background:#fff;border-color:#dcd6ef}
.nearby-hotel{padding:14px 0 13px;border-bottom:1px solid #e8e3f1}
.nearby-hotel strong{display:block!important;margin:0 0 6px;color:#251a49!important;font-size:16px!important;font-weight:800!important;line-height:1.45!important;letter-spacing:.1px;overflow-wrap:anywhere}
.nearby-hotel small{display:block;margin-top:4px;color:#5f6077;font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.nearby-hotel a{display:inline-block;margin:8px 12px 0 0;color:#6244bd;font-size:11px;font-weight:800}
.nearby-hotel .nearby-hotel-request{margin-top:8px}
@media(max-width:620px){.nearby-hotels-results{padding:12px}.nearby-hotel strong{font-size:15px!important}.nearby-hotel small{font-size:11px}}
`;
document.head.appendChild(style);
// Capture clicks before other directory-card handlers can intercept them.
window.addEventListener("click", async event => {
  const target=event.target instanceof Element ? event.target : event.target?.parentElement;
  const button=target?.closest("[data-nearby-hotels], #searchNearbyHotelsBtn");
  if(!button)return;
  event.preventDefault();
  event.stopPropagation();
  const actions=button.closest(".company-location-actions") || button.closest(".hotel-search-cta") || button.parentElement;
  let panel=actions?.querySelector("[data-hotel-results]");
  if(!panel){
    panel=document.createElement("div");
    panel.className="nearby-hotels-results";
    panel.dataset.hotelResults="";
    panel.setAttribute("aria-live","polite");
    panel.hidden=true;
    actions?.appendChild(panel);
  }
  if(!panel)return;
  panel.hidden=false;
  panel.innerHTML="<p>"+t("loading")+"</p>";
  button.disabled=true;
  const standalone=button.id==="searchNearbyHotelsBtn";
  const company=standalone?(document.getElementById("hotelLocationSearch")?.value||"").trim():button.dataset.nearbyHotels;
  const city=standalone?"":(button.dataset.city||"");
  const country=standalone?"":(button.dataset.country||"");
  if(!company){panel.innerHTML="<p>"+t("emptySearch")+"</p>";button.disabled=false;return;}
  const query=standalone?company:(city?(city.toLocaleLowerCase().includes(country.toLocaleLowerCase())?city:[city,country].filter(Boolean).join(", ")):company);
  // Always provide a working external destination immediately; the in-app directory lookup continues below.
  const mapsUrl="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent("hotels near "+query);
  const osmUrl="https://www.openstreetmap.org/search?query="+encodeURIComponent("hotel "+query);
  panel.innerHTML="<p>"+t("loading")+"</p><p><a href='"+mapsUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("mapsNear") + " ↗</a> · <a href='"+osmUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("osm") + " ↗</a></p>";
  // Show curated city matches immediately; live OpenStreetMap results can replace them later.
  const curatedVisibleImmediately=renderCuratedHotels(panel, query);
  if(curatedVisibleImmediately){
    panel.insertAdjacentHTML("afterbegin","<p><strong>"+escapeHtml((curatedLabels[getLang()]||curatedLabels.en).matches)+"</strong> · "+escapeHtml((curatedLabels[getLang()]||curatedLabels.en).checking)+"</p>");
  }else{
    panel.innerHTML="<p>"+t("loading")+"</p><p><a href='"+mapsUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("mapsNear") + " ↗</a> · <a href='"+osmUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("osm") + " ↗</a></p>";
  }
  // Keep the visitor on KAVESO so the in-page hotel names and distances remain visible.
  // External map links stay available as a manual fallback.
  try {
    const matchedMall=findShoppingMall(query);
    let place=cache.get(query);
    let data=null;
    // Prefer KAVESO's same-origin endpoint: it avoids browser CORS failures and caches public map data.
    try{
      const proxyParams=new URLSearchParams({q:query});
      if(matchedMall){proxyParams.set("lat",String(matchedMall.lat));proxyParams.set("lon",String(matchedMall.lon));}
      const proxyResponse=await fetchWithTimeout("/api/nearby-hotels?"+proxyParams.toString(),{headers:{Accept:"application/json"}},35000);
      if(proxyResponse.ok){
        const proxyData=await proxyResponse.json();
        if(proxyData.place&&Array.isArray(proxyData.elements)){
          place=proxyData.place;
          data={elements:proxyData.elements};
          cache.set(query,place);
        }
      }
    }catch(_proxyError){}
    if(matchedMall){
      if(!place)place={lat:matchedMall.lat,lon:matchedMall.lon,display:matchedMall.address,mall:matchedMall};
      else place.mall=matchedMall;
      cache.set(query,place);
    }
    // Browser-side geocoding remains as a fallback if the serverless endpoint is temporarily unavailable.
    if(!place){
      let matches=[];
      try{
        const geoUrl="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(query);
        const geo=await fetchWithTimeout(geoUrl,{headers:{Accept:"application/json"}},9000);
        if(geo.ok)matches=await geo.json();
      }catch(_error){}
      if(!matches.length){
        const photonUrl="https://photon.komoot.io/api/?limit=1&q="+encodeURIComponent(query);
        const photon=await fetchWithTimeout(photonUrl,{headers:{Accept:"application/json"}},9000);
        if(photon.ok){
          const result=await photon.json();
          const feature=result.features?.[0];
          if(feature?.geometry?.coordinates)matches=[{lat:feature.geometry.coordinates[1],lon:feature.geometry.coordinates[0],display_name:feature.properties?.name||query}];
        }
      }
      if(!matches.length)throw new Error("Location not found");
      place={lat:Number(matches[0].lat),lon:Number(matches[0].lon),display:matches[0].display_name||query};
      cache.set(query,place);
    }
    if(!data){
      const around=10000;
      const overpassQuery='[out:json][timeout:25];(nwr["tourism"~"hotel|hostel|guest_house|motel|apartment|resort|chalet|alpine_hut"](around:'+around+','+place.lat+','+place.lon+');nwr["accommodation"](around:'+around+','+place.lat+','+place.lon+'););out center tags;';
      const overpassServers=[
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
        "https://overpass.nchc.org.tw/api/interpreter"
      ];
      let lastError=null;
      for(const endpoint of overpassServers){
        try{
          let response=null;
          try{response=await fetchWithTimeout(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(overpassQuery)},15000);}catch(_error){}
          if(!response?.ok)response=await fetchWithTimeout(endpoint+"?data="+encodeURIComponent(overpassQuery),{headers:{Accept:"application/json"}},15000);
          if(!response.ok)throw new Error("Overpass HTTP "+response.status);
          const candidate=await response.json();
          if(Array.isArray(candidate.elements)){data=candidate;break;}
          throw new Error("Invalid hotel response");
        }catch(error){lastError=error;}
      }
      if(!data||!Array.isArray(data.elements))throw lastError||new Error("Hotel search unavailable");
    }
    const hotels=(data.elements||[]).map(item=>{
      const tags=item.tags||{},lat=Number(item.lat??item.center?.lat),lon=Number(item.lon??item.center?.lon);
      // OSM names may be stored in a language-specific tag or as brand/operator.
      const name=tags.name||tags["name:en"]||tags["name:ar"]||tags["name:fr"]||tags["name:de"]||tags["name:es"]||tags["name:it"]||tags["name:pt"]||tags["name:ru"]||tags["name:zh"]||tags["name:ja"]||tags["name:tr"]||tags.official_name||tags.brand||tags.operator;
      if(!name||!Number.isFinite(lat)||!Number.isFinite(lon))return null;
      const address=tags["addr:full"]||[tags["addr:housenumber"],tags["addr:street"],tags["addr:suburb"],tags["addr:city"]||tags["addr:town"]||tags["addr:village"]||tags["addr:place"],tags["addr:postcode"]].filter(Boolean).join(", ");
      return {name,lat,lon,distance:kmBetween(place.lat,place.lon,lat,lon),address,phone:tags.phone||tags["contact:phone"]||"",website:tags.website||tags["contact:website"]||"",type:tags.tourism};
    }).filter(Boolean).filter(h=>!findCuratedHotels(query).some(curated=>curated.name.toLocaleLowerCase().trim()===h.name.toLocaleLowerCase().trim())).sort((a,b)=>a.distance-b.distance).slice(0,15);
    if(!hotels.length){
      if (!renderCuratedHotels(panel, query)) {
        const mapsUrl="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent("hotels near "+query);
        const osmUrl="https://www.openstreetmap.org/search?query="+encodeURIComponent("hotel "+query);
        panel.innerHTML="<p>"+t("none")+"</p><p><a href='"+mapsUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("mapsSearch") + " ↗</a> <a href='"+osmUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("osm") + " ↗</a></p><p class='nearby-hotels-credit'>"+t("attribution")+"</p>";
      }
    }
    else {
      const mallNote=place.mall?'<p><strong>'+escapeHtml(extra("mall"))+':</strong> '+escapeHtml(place.mall.name)+' · '+escapeHtml(place.mall.city)+', '+escapeHtml(place.mall.country)+' · <a href="'+escapeHtml(place.mall.website)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(extra("mallWebsite"))+' ↗</a></p>':'';
      panel.innerHTML=mallNote+"<p>"+t("approx")+"</p>"+hotels.map(h=>{
        const mapUrl="https://www.openstreetmap.org/?mlat="+h.lat+"&mlon="+h.lon+"#map=17/"+h.lat+"/"+h.lon;
        const requestButton='<button type="button" class="nearby-hotel-request" data-hotel-request data-hotel-name="'+escapeHtml(h.name)+'" data-hotel-ref="osm">'+t("request")+'</button>';
        const links='<a href="'+mapUrl+'" target="_blank" rel="noopener noreferrer">'+t("map")+'</a>'+(h.website&&(h.website.startsWith('http://')||h.website.startsWith('https://'))?'<a href="'+escapeHtml(h.website)+'" target="_blank" rel="noopener noreferrer">' + t("website") + '</a>':'')+(h.phone?'<small>'+escapeHtml(h.phone)+'</small>':'')+requestButton;
        return '<article class="nearby-hotel"><strong>'+escapeHtml(h.name)+'</strong><small>'+h.distance.toFixed(1)+' km '+t("distance")+(h.address?' · '+escapeHtml(h.address):'')+'</small>'+links+'</article>';
      }).join("")+'<p class="nearby-hotels-credit">'+t("attribution")+'</p>';
      const curatedPanel=document.createElement("div");
      if(renderCuratedHotels(curatedPanel,query)){
        panel.insertAdjacentHTML("beforeend",'<section class="nearby-curated-additions"><strong>'+escapeHtml(extra("directory"))+'</strong>'+curatedPanel.innerHTML+'</section>');
      }
    }
  } catch(error) {
    // Keep the action useful even when public geocoding/Overpass services are blocked or rate-limited.
    const mapsQuery=encodeURIComponent("hotels near "+query);
    const mapsUrl="https://www.google.com/maps/search/?api=1&query="+mapsQuery;
    const osmUrl="https://www.openstreetmap.org/search?query="+encodeURIComponent("hotel "+query);
    if (!renderCuratedHotels(panel, query)) {
      panel.innerHTML="<p>"+t("error")+"</p><p><a href='"+mapsUrl+"' target='_blank' rel='noopener noreferrer' style='display:inline-flex;align-items:center;justify-content:center;margin:4px 6px 4px 0;padding:10px 13px;border-radius:8px;background:#574bc9;color:#fff;text-decoration:none;font-weight:700'>" + extra("mapsNear") + " ↗</a><a href='"+osmUrl+"' target='_blank' rel='noopener noreferrer'>" + extra("osm") + " ↗</a></p>";
    }
  } finally { button.disabled=false; }
}, true);
// Enter in the hotel location field performs the same search as the visible button.
document.getElementById("hotelLocationSearch")?.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    document.getElementById("searchNearbyHotelsBtn")?.click();
  }
});
const localizeButtons=()=>{
 document.querySelectorAll("[data-nearby-hotels]").forEach(button=>{const label=t("button");if(button.textContent!==label)button.textContent=label;});
 document.querySelectorAll("[data-company-map]").forEach(link=>link.textContent=t("mapCompany"));
 document.querySelectorAll("[data-company-website]").forEach(link=>link.textContent=t("website")+" ↗");
};
window.addEventListener("kaveso-language-changed",localizeButtons);
new MutationObserver(localizeButtons).observe(document.body,{childList:true,subtree:true});
localizeButtons();

// Signal that the delegated hotel search handler was installed successfully.
window.__KAVESO_HOTEL_MODULE_READY__ = true;
