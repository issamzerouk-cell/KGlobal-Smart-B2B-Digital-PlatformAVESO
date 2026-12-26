// KAVESO curated global hotel directory.
// Each record has a published hotel/operator source. This is an expandable source-referenced
// starter catalogue; live nearby discovery supplements it with OpenStreetMap data.
export const curatedHotels = [
  // Algeria: preserve exactly one hotel in Sétif and one in El Eulma.
  {id:"park-mall-hotel-setif",name:"Park Mall Hotel & Conference Center",city:"Sétif",country:"Algeria",address:"Avenue de l’ALN, 19000 Sétif, Algeria",phone:"+213 36 81 41 41",website:"https://parkmallhotel.com/",source:"https://parkmallhotel.com/contact"},
  {id:"almanara-hotel-el-eulma",name:"Al Manara Hotel",city:"El Eulma",country:"Algeria",address:"Rue du 1er Novembre 1954, 19600 El Eulma, Sétif, Algeria",phone:"+213 36 47 85 85",website:"https://almanarahotel-dz.com/",source:"https://almanarahotel-dz.com/"},

  // Algeria — Algiers commercial and airport business districts.
  {id:"algiers-marriott-bab-ezzouar",name:"Algiers Marriott Hotel Bab Ezzouar",city:"Algiers",country:"Algeria",address:"Trust Complex Buildings, Nouveau Quartier des Affaires, Bab Ezzouar, Algiers, Algeria, 16311",phone:"+213 0 23741313",website:"https://www.marriott.com/en-us/hotels/algmc-algiers-marriott-hotel-bab-ezzouar/overview/",source:"https://www.marriott.com/en-us/hotels/algmc-algiers-marriott-hotel-bab-ezzouar/overview/"},
  {id:"hyatt-regency-algiers-airport",name:"Hyatt Regency Algiers Airport",city:"Algiers",country:"Algeria",address:"Houari Boumediene Airport, 16033 Algiers, Algeria",phone:"+213 23 55 12 34",website:"https://www.hyatt.com/hyatt-regency/en-US/algra-hyatt-regency-algiers-airport",source:"https://www.hyatt.com/hyatt-regency/en-US/algra-hyatt-regency-algiers-airport/hotel-info"},

  // Algeria — Constantine commercial and conference hotel.
  {id:"constantine-marriott-hotel",name:"Constantine Marriott Hotel",city:"Constantine",country:"Algeria",address:"Oued Rhumel Street, Cite des Arcades Romaines, Constantine, Algeria",phone:"+213 31 731073",website:"https://www.marriott.com/en-us/hotels/czlmc-constantine-marriott-hotel/overview/",source:"https://www.marriott.com/en-us/hotels/czlmc-constantine-marriott-hotel/overview/"},

  // Algeria — Annaba city-centre business district.
  {id:"sheraton-annaba-hotel",name:"Sheraton Annaba Hotel",city:"Annaba",country:"Algeria",address:"Boulevard Victor Hugo, 123, Annaba, Algeria, 23000",phone:"+213 38 45 20 00",website:"https://www.marriott.com/en-us/hotels/aaesi-sheraton-annaba-hotel/overview/",source:"https://www.marriott.com/en-us/hotels/aaesi-sheraton-annaba-hotel/overview/"},
  {id:"seybouse-international-annaba",name:"Hôtel Seybouse International",city:"Annaba",country:"Algeria",address:"Boulevard du 1er Novembre 1954, Annaba 23000, Algeria",phone:"+213 38 59 42 70",website:"https://hotel-seybouse.dz/",source:"https://hotel-seybouse.dz/contact.php"},

  // United Arab Emirates — Dubai International Financial Centre.
  {id:"four-seasons-difc-dubai",name:"Four Seasons Hotel Dubai International Financial Centre",city:"Dubai",country:"United Arab Emirates",address:"Gate Village, Building 9, DIFC, Dubai, United Arab Emirates",phone:"+971 4 506 0000",website:"https://www.fourseasons.com/dubaidifc/",source:"https://www.fourseasons.com/dubaidifc/contact-us/"},
  {id:"waldorf-astoria-difc-dubai",name:"Waldorf Astoria Dubai International Financial Centre",city:"Dubai",country:"United Arab Emirates",address:"Burj Daman, Al Mustaqbal Street, DIFC, PO Box 507251, Dubai, United Arab Emirates",phone:"+971 4 515 9999",website:"https://www.hilton.com/en/hotels/dxbwawa-waldorf-astoria-dubai-international-financial-centre/",source:"https://www.hilton.com/en/hotels/dxbwawa-waldorf-astoria-dubai-international-financial-centre/"},
  {id:"ritz-carlton-difc-dubai",name:"The Ritz-Carlton, Dubai International Financial Centre",city:"Dubai",country:"United Arab Emirates",address:"DIFC, off Sheikh Zayed Road, PO Box 482032, Dubai, United Arab Emirates",phone:"+971 4 372 2222",website:"https://www.ritzcarlton.com/en/hotels/dxbif-the-ritz-carlton-dubai-international-financial-centre/overview/",source:"https://www.ritzcarlton.com/en/hotels/dxbif-the-ritz-carlton-dubai-international-financial-centre/overview/"},

  // Singapore — central business district / Marina Bay.
  {id:"raffles-singapore",name:"Raffles Singapore",city:"Singapore",country:"Singapore",address:"1 Beach Road, Singapore 189673",phone:"+65 6337 1886",website:"https://www.raffles.com/singapore/",source:"https://www.raffles.com/singapore/FAQs/"},
  {id:"mandarin-oriental-singapore",name:"Mandarin Oriental, Singapore",city:"Singapore",country:"Singapore",address:"5 Raffles Avenue, Singapore 039797",phone:"+65 6338 0066",website:"https://www.mandarinoriental.com/en/singapore/marina-bay",source:"https://cms.mandarinoriental.com/en/singapore/marina-bay/contact-us"},

  // United Kingdom — London commercial / City and Clerkenwell areas.
  {id:"yotel-london-city",name:"YOTEL London City",city:"London",country:"United Kingdom",address:"96–100 Clerkenwell Road, London EC1M 5RJ, United Kingdom",phone:"+44 20 3146 1310",website:"https://www.yotel.com/en/hotels/yotel-london-city",source:"https://www.yotel.com/en/hotels/yotel-london-city"},
  {id:"leonardo-royal-london-city",name:"Leonardo Royal Hotel London City",city:"London",country:"United Kingdom",address:"8–14 Cooper's Row, London EC3N 2BQ, United Kingdom",phone:"+44 20 7863 3700",website:"https://www.leonardo-hotels.com/london/leonardo-royal-hotel-london-city",source:"https://www.leonardo-hotels.com/london/leonardo-royal-hotel-london-city"},

  // France — Paris / Palais des Congrès and La Défense business corridor.
  {id:"hyatt-regency-paris-etoile",name:"Hyatt Regency Paris Étoile",city:"Paris",country:"France",address:"3 Place du Général Kœnig, 75017 Paris, France",phone:"+33 1 40 68 12 34",website:"https://www.hyatt.com/hyatt-regency/en-US/parhr-hyatt-regency-paris-etoile",source:"https://www.hyatt.com/hyatt-regency/en-US/parhr-hyatt-regency-paris-etoile"},

  // United States — New York / Midtown Manhattan and Grand Central.
  {id:"hyatt-grand-central-new-york",name:"Hyatt Grand Central New York",city:"New York",country:"United States",address:"109 East 42nd Street at Grand Central Terminal, New York, NY 10017, United States",phone:"+1 212 883 1234",website:"https://www.hyatt.com/hyatt-hotels/en-US/nycgh-hyatt-grand-central-new-york",source:"https://www.hyatt.com/hyatt-hotels/en-US/nycgh-hyatt-grand-central-new-york/hotel-info"},

  // China — Shanghai / Pudong Lujiazui and central commercial districts.
  {id:"andaz-xintiandi-shanghai",name:"Andaz Xintiandi, Shanghai",city:"Shanghai",country:"China",address:"88 Songshan Road, Shanghai 200021, China",phone:"",website:"https://www.hyatt.com/andaz/en-US/shaaz-andaz-xintiandi-shanghai",source:"https://www.hyatt.com/andaz/en-US/shaaz-andaz-xintiandi-shanghai/hotel-info"},
  {id:"alila-shanghai",name:"Alila Shanghai",city:"Shanghai",country:"China",address:"500 Weihai Road, Jing’an District, Shanghai 200041, China",phone:"",website:"https://www.hyatt.com/alila-hotels-and-resorts/en-US/shaal-alila-shanghai",source:"https://www.hyatt.com/alila-hotels-and-resorts/en-US/shaal-alila-shanghai/hotel-info"},
  {id:"hyatt-on-the-bund-shanghai",name:"Hyatt on the Bund, Shanghai",city:"Shanghai",country:"China",address:"199 Huang Pu Road, Shanghai 200080, China",phone:"",website:"https://www.hyatt.com/grand-hyatt/en-US/shang-hyatt-on-the-bund-shanghai",source:"https://www.hyatt.com/grand-hyatt/en-US/shang-hyatt-on-the-bund-shanghai/hotel-info"},
  {id:"grand-hyatt-shanghai",name:"Grand Hyatt Shanghai",city:"Shanghai",country:"China",address:"Jin Mao Tower, 88 Century Avenue, Pudong, Shanghai 200121, China",phone:"",website:"https://www.hyatt.com/grand-hyatt/en-US/shagh-grand-hyatt-shanghai",source:"https://www.hyatt.com/grand-hyatt/en-US/shagh-grand-hyatt-shanghai/hotel-info"},
  {id:"park-hyatt-beijing",name:"Park Hyatt Beijing",city:"Beijing",country:"China",address:"2 Jianguomenwai Street, Chaoyang District, Beijing 100022, China",phone:"",website:"https://www.hyatt.com/park-hyatt/en-US/beiph-park-hyatt-beijing",source:"https://www.hyatt.com/park-hyatt/en-US/beiph-park-hyatt-beijing/hotel-info"},
  {id:"grand-hyatt-beijing",name:"Grand Hyatt Beijing",city:"Beijing",country:"China",address:"1 East Chang An Avenue, Beijing 100738, China",phone:"",website:"https://www.hyatt.com/grand-hyatt/en-US/beigh-grand-hyatt-beijing",source:"https://www.hyatt.com/grand-hyatt/en-US/beigh-grand-hyatt-beijing/hotel-info"},

  // Singapore — Marina Bay / Asia Square financial district.
  {id:"westin-singapore",name:"The Westin Singapore",city:"Singapore",country:"Singapore",address:"12 Marina View, Asia Square Tower 2, Singapore 018961",phone:"+65 6922 6888",website:"https://www.marriott.com/en-us/hotels/sinwi-the-westin-singapore/overview/",source:"https://www.marriott.com/en-us/hotels/sinwi-the-westin-singapore/overview/"},
  // Singapore — Marina Bay / South Beach commercial district.
  {id:"jw-marriott-singapore-south-beach",name:"JW Marriott Hotel Singapore South Beach",city:"Singapore",country:"Singapore",address:"30 Beach Road, Access via Nicoll Highway, Singapore 189763",phone:"+65 6818 1888",website:"https://www.marriott.com/en-us/hotels/sinjw-jw-marriott-hotel-singapore-south-beach/overview/",source:"https://www.marriott.com/en-us/hotels/sinjw-jw-marriott-hotel-singapore-south-beach/overview/"},
  // United Kingdom — Canary Wharf financial district, London.
  {id:"london-marriott-canary-wharf",name:"London Marriott Hotel Canary Wharf",city:"London",country:"United Kingdom",address:"22 Hertsmere Road, Canary Wharf, London E14 4ED, United Kingdom",phone:"+44 20 7093 1000",website:"https://www.marriott.com/en-gb/hotels/loncw-london-marriott-hotel-canary-wharf/overview/",source:"https://www.marriott.com/en-gb/hotels/loncw-london-marriott-hotel-canary-wharf/overview/"},
  // Germany — Frankfurt exhibition and business district.
  {id:"frankfurt-marriott-hotel",name:"Frankfurt Marriott Hotel",city:"Frankfurt",country:"Germany",address:"Hamburger Allee 2, Frankfurt, Hessen 60486, Germany",phone:"+49 69 7955 0",website:"https://www.marriott.com/en-us/hotels/fradt-frankfurt-marriott-hotel/overview/",source:"https://www.marriott.com/en-us/hotels/fradt-frankfurt-marriott-hotel/overview/"},
  // China — Guangzhou Zhujiang New Town / Guangzhou International Finance Center.
  {id:"four-seasons-guangzhou",name:"Four Seasons Hotel Guangzhou",city:"Guangzhou",country:"China",address:"5 Zhujiang West Road, Zhujiang New Town, Tianhe District, Guangzhou 510623, China",phone:"+86 20 8883 3888",website:"https://www.fourseasons.com/guangzhou/",source:"https://www.fourseasons.com/guangzhou/contact-us/"},
  // China — Guangzhou Tianhe central business district.
  {id:"guangzhou-marriott-tianhe",name:"Guangzhou Marriott Hotel Tianhe",city:"Guangzhou",country:"China",address:"228 Tianhe Road, Tianhe District, Guangzhou, Guangdong 510620, China",phone:"+86 20 8992 8888",website:"https://www.marriott.com/en-us/hotels/canti-guangzhou-marriott-hotel-tianhe/overview/",source:"https://www.marriott.com/en-us/hotels/canti-guangzhou-marriott-hotel-tianhe/overview/"},
  // China — Shenzhen Futian CBD / Convention and Exhibition Centre.
  {id:"four-seasons-shenzhen",name:"Four Seasons Hotel Shenzhen",city:"Shenzhen",country:"China",address:"138 Fuhua Third Road, Futian District, Shenzhen, Guangdong 518048, China",phone:"+86 755 8826 8888",website:"https://www.fourseasons.com/shenzhen/",source:"https://www.fourseasons.com/shenzhen/contact-us/"},
  // China — Shenzhen Nanshan CBD / technology and innovation district.
  {id:"shenzhen-marriott-nanshan",name:"Shenzhen Marriott Hotel Nanshan",city:"Shenzhen",country:"China",address:"No. 88, Haide Yi Road, Nanshan District, Shenzhen, Guangdong 518054, China",phone:"+86 755 8666 6666",website:"https://www.marriott.com/en-us/hotels/szxwt-shenzhen-marriott-hotel-nanshan/overview/",source:"https://www.marriott.com/en-us/hotels/szxwt-shenzhen-marriott-hotel-nanshan/overview/"},
  // United States — Seattle, a major technology and trade hub.
  {id:"hyatt-regency-seattle",name:"Hyatt Regency Seattle",city:"Seattle",country:"United States",address:"808 Howell Street, Seattle, WA 98101, United States",phone:"+1 206 973 1234",website:"https://www.hyatt.com/hyatt-regency/en-US/sears-hyatt-regency-seattle",source:"https://www.hyatt.com/hyatt-regency/en-US/sears-hyatt-regency-seattle"},
  // Hong Kong — Admiralty / Central business district.
  {id:"conrad-hong-kong",name:"Conrad Hong Kong",city:"Hong Kong",country:"Hong Kong",address:"Pacific Place, 88 Queensway, Hong Kong",phone:"+852 2521 3838",website:"https://www.hilton.com/en/hotels/hkghcci-conrad-hong-kong/",source:"https://www.hilton.com/en/hotels/hkghcci-conrad-hong-kong/"},
  // India — Bandra Kurla Complex, Mumbai financial district.
  {id:"trident-bandra-kurla-mumbai",name:"Trident, Bandra Kurla, Mumbai",city:"Mumbai",country:"India",address:"C 56, G Block, Bandra Kurla Complex, Mumbai 400 098, India",phone:"+91 22 6672 7777",website:"https://www.tridenthotels.com/hotels-in-mumbai-bandra-kurla/",source:"https://www.tridenthotels.com/hotels-in-mumbai-bandra-kurla/"},
  // South Korea — Gangnam / COEX business district.
  {id:"grand-intercontinental-seoul-parnas",name:"Grand InterContinental Seoul Parnas",city:"Seoul",country:"South Korea",address:"521, Teheran-ro, Gangnam-gu, Seoul 06164, South Korea",phone:"+82 2 555 5656",website:"https://seoul.intercontinental.com/en",source:"https://seoul.intercontinental.com/en/about-us/customer-service/directions"},
  // Switzerland — Zurich central business district.
  {id:"zurich-marriott-hotel",name:"Zurich Marriott Hotel",city:"Zurich",country:"Switzerland",address:"Neumuehlequai 42, Zurich 8006, Switzerland",phone:"+41 44 360 7070",website:"https://www.marriott.com/en-us/hotels/zrhdt-zurich-marriott-hotel/overview/",source:"https://www.marriott.com/en-us/hotels/zrhdt-zurich-marriott-hotel/overview/"},
  // United States — Boston Back Bay business district.
  {id:"fairmont-copley-plaza-boston",name:"Fairmont Copley Plaza",city:"Boston",country:"United States",address:"138 St James Avenue, Boston, MA 02116, United States",phone:"+1 617 267 5300",website:"https://www.fairmont.com/en/hotels/boston/fairmont-copley-plaza.html",source:"https://www.fairmont.com/en/hotels/boston/fairmont-copley-plaza/location-contact.html"},
  // Germany — Frankfurt financial district and Alte Oper.
  {id:"sofitel-frankfurt-opera",name:"Sofitel Frankfurt Opera",city:"Frankfurt",country:"Germany",address:"Hochstrasse 44, 60313 Frankfurt am Main, Germany",phone:"+49 69 2566950",website:"https://sofitel.accor.com/en/hotels/8159.html",source:"https://sofitel.accor.com/en/hotels/8159.html"},
  // Saudi Arabia — King Abdullah Financial District, Riyadh.
  {id:"kimpton-kafd-riyadh",name:"Kimpton KAFD Riyadh",city:"Riyadh",country:"Saudi Arabia",address:"7422 Innovation Street 2, 2921 Al Aqeeq District, Riyadh 13519, Saudi Arabia",phone:"+966 11 440 9999",website:"https://www.ihg.com/kimptonhotels/hotels/us/en/riyadh/ruhka/hoteldetail",source:"https://www.ihg.com/kimptonhotels/hotels/us/en/riyadh/ruhka/hoteldetail"},
  // Qatar — West Bay / Doha financial and convention district.
  {id:"jw-marriott-marquis-doha",name:"JW Marriott Marquis City Center Doha",city:"Doha",country:"Qatar",address:"Conference Centre Street, West Bay, PO Box 9282, Doha, Qatar",phone:"+974 4429 5000",website:"https://www.marriott.com/en-us/hotels/dohjb-jw-marriott-marquis-city-center-doha/overview/",source:"https://www.marriott.com/en-us/hotels/dohjb-jw-marriott-marquis-city-center-doha/overview/"},
  // Canada — Toronto / Bloor-Yorkville business and institutional corridor.
  {id:"kimpton-saint-george-toronto",name:"Kimpton Saint George",city:"Toronto",country:"Canada",address:"280 Bloor Street West, Toronto, ON M5S 1V8, Canada",phone:"+1 416 968 0010",website:"https://www.kimptonsaintgeorge.com/",source:"https://www.kimptonsaintgeorge.com/things-to-do-in-toronto/maps-and-directions/"},
  // Japan — Tokyo / Nishi-Shinjuku commercial district.
  {id:"hyatt-regency-tokyo",name:"Hyatt Regency Tokyo",city:"Tokyo",country:"Japan",address:"2-7-2 Nishi-Shinjuku, Shinjuku-ku, Tokyo 160-0023, Japan",phone:"+81 3 3348 1234",website:"https://www.hyatt.com/hyatt-regency/en-US/tyoty-hyatt-regency-tokyo",source:"https://www.hyatt.com/hyatt-regency/en-US/tyoty-hyatt-regency-tokyo/hotel-info"},
  // Tokyo — Marunouchi business district / Tokyo Station.
  {id:"four-seasons-tokyo-marunouchi",name:"Four Seasons Hotel Tokyo at Marunouchi",city:"Tokyo",country:"Japan",address:"1-11-1 Pacific Century Place, Marunouchi, Chiyoda-ku, Tokyo 100-6277, Japan",phone:"+81 3 5222 7222",website:"https://www.fourseasons.com/tokyo/",source:"https://www.fourseasons.com/tokyo/"},
  // United Arab Emirates — Abu Dhabi Global Market / Al Maryah Island financial district.
  {id:"four-seasons-abu-dhabi",name:"Four Seasons Hotel Abu Dhabi at Al Maryah Island",city:"Abu Dhabi",country:"United Arab Emirates",address:"Abu Dhabi Global Market St. – Second, Al Maryah Island, Abu Dhabi, United Arab Emirates",phone:"+971 2 333 2222",website:"https://www.fourseasons.com/abudhabi/",source:"https://www.fourseasons.com/abudhabi/contact-us/"},
  {id:"rosewood-abu-dhabi",name:"Rosewood Abu Dhabi",city:"Abu Dhabi",country:"United Arab Emirates",address:"Al Maryah Island, P.O. Box 41184, Abu Dhabi, United Arab Emirates",phone:"+971 2 813 5550",website:"https://www.rosewoodhotels.com/en/abu-dhabi",source:"https://www.rosewoodhotels.com/en/abu-dhabi"},
  // Australia — Sydney CBD / Circular Quay and World Square.
  {id:"four-seasons-sydney",name:"Four Seasons Hotel Sydney",city:"Sydney",country:"Australia",address:"199 George Street, Sydney, NSW 2000, Australia",phone:"+61 2 9250 3100",website:"https://www.fourseasons.com/sydney/",source:"https://www.fourseasons.com/sydney/"},
  {id:"rydges-world-square-sydney",name:"Rydges World Square",city:"Sydney",country:"Australia",address:"389 Pitt Street, Sydney, NSW 2000, Australia",phone:"",website:"https://www.rydges.com/accommodation/sydney-nsw/world-square-sydney-cbd/",source:"https://www.rydges.com/accommodation/sydney-nsw/world-square-sydney-cbd/"},
  {id:"sydney-central-hotel",name:"Sydney Central Hotel",city:"Sydney",country:"Australia",address:"169–179 Thomas Street, Haymarket, NSW 2000, Australia",phone:"+61 2 9281 6888",website:"https://www.discoverasr.com/en/others/australia/sydney-central-hotel",source:"https://www.discoverasr.com/en/others/australia/sydney-central-hotel"}
];

const normalize = value => String(value || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  .replace(/[’'".,،؛:()\[\]{}\-_/\\]+/g, " ")
  .replace(/\s+/g, " ")
  .trim()
  .toLowerCase();
const cityTokens = {
  setif:["setif","sétif","سطيف"],
  annaba:["annaba","عنابة"],
  algiers:["algiers","alger","الجزائر","bab ezzouar","dar el beida"],
  constantine:["constantine","قسنطينة","قسطنطينة"],
  "el-eulma":["el eulma","el-eulma","العلمة"],
  dubai:["dubai","دبي","difc","business bay"],
  singapore:["singapore","سنغافورة","marina bay","asia square","downtown core"],
  london:["london","لندن","canary wharf","city of london"],
  paris:["paris","باريس"],
  "new-york":["new york","newyork","nyc","نيويورك"],
  shanghai:["shanghai","شنغهاي","شنغهاى","lujiazui","pudong"],
  shenzhen:["shenzhen","شنزن","شنتشن","futian","nanshan"],
  guangzhou:["guangzhou","canton","قوانغتشو","غوانزو","tianhe","zhujiang new town"],
  beijing:["beijing","بكين","beijing cbd","wangfujing"],
  tokyo:["tokyo","طوكيو"],
  seattle:["seattle","سياتل"],
  "hong-kong":["hong kong","hongkong","香港"],
  mumbai:["mumbai","بومباي","مومباي"],
  seoul:["seoul","سيول"],
  zurich:["zurich","zürich","زيورخ"],
  boston:["boston","بوسطن"],
  frankfurt:["frankfurt","فرانكفورت","bankenviertel"],
  riyadh:["riyadh","الرياض","kafd","king abdullah financial district"],
  doha:["doha","الدوحة"],
  toronto:["toronto","تورونتو"],
  sydney:["sydney","سيدني"],
  "abu-dhabi":["abu dhabi","abu-dhabi","أبوظبي","أبو ظبي"]
};

export function findCuratedHotels(query) {
  const q = normalize(query);
  if (!q) return [];

  // Exact hotel names are unambiguous, even when the name contains a city.
  const exactNameMatches = curatedHotels.filter(hotel => normalize(hotel.name) === q);
  if (exactNameMatches.length) return exactNameMatches;

  // Treat a query as a destination only when it is a known city/district
  // token, optionally followed by its country. This avoids interpreting
  // "Sheraton Annaba Hotel" as a city search while keeping "Canary Wharf".
  const countryWords = new Set([
    "algeria","united","kingdom","states","state","usa","uae","emirates",
    "china","singapore","france","germany","japan","south","korea",
    "switzerland","india","saudi","arabia","qatar","canada","australia",
    "turkey","italy","russia","portugal","spain","hong","kong"
  ]);
  const tokens = q.split(" ");
  const city = Object.keys(cityTokens).find(key =>
    cityTokens[key].some(token => {
      const normalizedToken = normalize(token);
      if (q === normalizedToken) return true;
      if (!q.startsWith(normalizedToken + " ")) return false;
      const remainder = q.slice(normalizedToken.length).trim().split(" ");
      return remainder.length > 0 && remainder.every(word => countryWords.has(word));
    })
  );
  if (city) {
    const cityAliases = new Set([
      normalize(city),
      ...cityTokens[city].map(normalize)
    ].map(value => value.split(" ").join("")));
    return curatedHotels.filter(hotel => cityAliases.has(normalize(hotel.city).split(" ").join("")));
  }

  // Partial hotel-name matching follows destination matching so district
  // searches return the full city collection, not one hotel whose name matches.
  const nameMatches = curatedHotels.filter(hotel => normalize(hotel.name).includes(q));
  if (nameMatches.length) return nameMatches;

  return curatedHotels.filter(hotel => normalize(hotel.address).includes(q));
}
