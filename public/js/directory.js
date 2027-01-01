
(() => {
 let companies=[
 ["Microsoft","Technology","United States","Software, cloud computing, AI and enterprise technology."],
 ["Apple Inc.","Technology","United States","Consumer electronics, software, digital services and devices."],
 ["Google","Technology","United States","Internet services, cloud computing, artificial intelligence and digital platforms."],
 ["Meta Platforms","Technology","United States","Social technology, digital communication and virtual reality platforms."],
 ["NVIDIA","Technology","United States","Accelerated computing, graphics processors and artificial intelligence platforms."],
 ["Intel","Technology","United States","Semiconductors, processors and computing technologies."],
 ["AMD","Technology","United States","Semiconductors, processors and high-performance computing."],
 ["Huawei","Technology","China","Telecommunications equipment, consumer devices and digital infrastructure."],
 ["Sony Group","Technology","Japan","Consumer electronics, imaging, entertainment and digital technology."],
 ["LG Electronics","Technology","South Korea","Consumer electronics, home appliances and connected technologies."],
 ["Qualcomm","Technology","United States","Wireless communications, mobile processors and semiconductor technologies."],
 ["Cisco","Technology","United States","Networking, cybersecurity and enterprise communications technology."],
 ["Samsung Electronics","Technology","South Korea","Consumer electronics and semiconductors."],
 ["Siemens","Manufacturing","Germany","Industrial technology and automation."],
 ["Toyota Motor Corporation","Manufacturing","Japan","Automotive manufacturing and mobility."],
 ["Schneider Electric","Energy","France","Energy management and industrial automation."],
 ["Saudi Aramco","Energy","Saudi Arabia","Integrated energy and chemicals."],
 ["Eni","Energy","Italy","Energy and transition technologies."],
 ["Maersk","Logistics","Denmark","Shipping and supply-chain services."],
 ["DHL Group","Logistics","Germany","Express, freight and logistics services."],
 ["Nestlé","Agriculture","Switzerland","Food, beverages and nutrition."],
 ["Unilever","Manufacturing","United Kingdom","Consumer goods and personal care."],
 ["AstraZeneca","Healthcare","United Kingdom","Biopharmaceutical research and medicines."],
 ["Novartis","Healthcare","Switzerland","Innovative medicines and pharmaceutical research."],
 ["Caterpillar","Manufacturing","United States","Construction and mining equipment."],
 ["Tata Consultancy Services","Technology","India","IT services and business solutions."],
 ["Alibaba Group","Technology","China","Digital commerce and cloud technology."],
 ["Vale","Manufacturing","Brazil","Mining and raw materials."],
 ["JBS","Agriculture","Brazil","Food production and agribusiness."],
 ["Emirates","Logistics","United Arab Emirates","International airline and air cargo."],
 ["Iberdrola","Energy","Spain","Electricity and renewable energy."],
 ["ABB","Manufacturing","Switzerland","Electrification, robotics and automation."],
 ["Hitachi","Technology","Japan","Digital systems and infrastructure."],
 ["Bayer","Healthcare","Germany","Healthcare and life sciences."],
 ["DP World","Logistics","United Arab Emirates","Ports and global supply chains."],
 ["MSC","Logistics","Switzerland","Global container shipping, inland transport and logistics services."],
 ["CMA CGM","Logistics","France","International shipping, container transport and logistics solutions."],
 ["COSCO Shipping","Logistics","China","Global shipping, port operations and integrated logistics."],
 ["Hapag-Lloyd","Logistics","Germany","International container shipping and supply-chain services."],
 ["FedEx","Logistics","United States","Global express delivery, freight and e-commerce logistics."],
 ["UPS","Logistics","United States","Package delivery, freight forwarding and supply-chain services."],
 ["Kuehne+Nagel","Logistics","Switzerland","Global sea, air, road logistics and contract logistics services."],
 ["DSV","Logistics","Denmark","International transport and logistics by air, sea and road."],
 ["DB Schenker","Logistics","Germany","Global land transport, air and ocean freight and contract logistics."],
 ["CEVA Logistics","Logistics","France","Worldwide freight management, contract logistics and supply-chain services."],
 ["Expeditors","Logistics","United States","Global freight forwarding, customs brokerage and trade services."],
 ["Ocean Network Express (ONE)","Logistics","Singapore","International container shipping services and digital cargo solutions."],
 ["ZIM","Logistics","Israel","Global container shipping and tailored maritime transport services."],
 ["Global Sources","International Trade","Hong Kong","B2B sourcing platform connecting international buyers with suppliers and manufacturers."],
 ["Made-in-China.com","International Trade","China","B2B sourcing platform for products, manufacturers and export suppliers."],
 ["IndiaMART","International Trade","India","Indian B2B marketplace connecting buyers with suppliers and manufacturers."],
 ["Europages","International Trade","France","Business directory helping companies discover suppliers and service providers across Europe."],
 ["TradeKey","International Trade","Saudi Arabia","International B2B marketplace for importers, exporters and wholesale trade."],
 ["HKTDC Sourcing","International Trade","Hong Kong","Sourcing platform connecting global buyers with suppliers and Hong Kong traders."],
 ["Qatar Airways Cargo","Logistics","Qatar","International air cargo transportation and specialized freight solutions."],
 ["Amazon","E-commerce","United States","Global online marketplace and retailer serving consumers and businesses."],
 ["AliExpress","E-commerce","China","Cross-border online marketplace connecting international shoppers with sellers."],
 ["Temu","E-commerce","United States","Online marketplace offering products from merchants and manufacturers."],
 ["eBay","E-commerce","United States","Global marketplace for new, used, collectible and refurbished goods."],
 ["Walmart Marketplace","E-commerce","United States","Online retail marketplace operated by Walmart."],
 ["Etsy","E-commerce","United States","Marketplace focused on handmade, vintage and creative goods."],
 ["JD.com","E-commerce","China","Major online retailer and marketplace with integrated logistics."],
 ["Taobao","E-commerce","China","Chinese consumer marketplace connecting shoppers and merchants."],
 ["Tmall","E-commerce","China","Online marketplace for brands and business retailers in China."],
 ["Pinduoduo","E-commerce","China","Chinese online commerce platform with social and value-focused shopping."],
 ["Rakuten","E-commerce","Japan","Japanese-origin global internet services and online shopping marketplace."],
 ["Flipkart","E-commerce","India","Major Indian online shopping marketplace."],
 ["Shopee","E-commerce","Singapore","E-commerce marketplace serving Southeast Asian and other markets."],
 ["Lazada","E-commerce","Singapore","Online shopping marketplace serving Southeast Asia."],
 ["Mercado Libre","E-commerce","Uruguay","Leading Latin American online marketplace and commerce ecosystem."],
 ["Coupang","E-commerce","South Korea","South Korean online retailer and commerce platform."],
 ["Ozon","E-commerce","Russia","Online marketplace and e-commerce platform serving Russia and nearby markets."],
 ["Wildberries","E-commerce","Russia","Large online retail marketplace with broad product categories."],
 ["Jumia","E-commerce","Nigeria","African e-commerce platform connecting shoppers and sellers."],
 ["noon","E-commerce","United Arab Emirates","Middle Eastern online marketplace and digital retail platform."],
 ["Trendyol","E-commerce","Turkey","Turkish e-commerce marketplace for fashion and general merchandise."],
 ["Zalando","E-commerce","Germany","European online fashion and lifestyle platform."],
 ["SHEIN","E-commerce","Singapore","Global online fashion and lifestyle retailer."],
 ["ASOS","E-commerce","United Kingdom","Online fashion and beauty retailer serving international customers."],
 ["Wayfair","E-commerce","United States","Online retailer specializing in home goods and furnishings."],
 ["Best Buy","E-commerce","United States","Consumer electronics retailer with online shopping services."],
 ["Target","E-commerce","United States","Omnichannel retailer offering products through stores and online."],
 ["Costco","E-commerce","United States","Membership warehouse retailer with online shopping."],
 ["Newegg","E-commerce","United States","Online retailer and marketplace focused on computer hardware and electronics."],
 ["Shopify","E-commerce Platform","Canada","Commerce platform enabling businesses to build and operate online stores."],
 ["DHgate","E-commerce","China","Cross-border marketplace connecting buyers with wholesale suppliers."],
 ["1688.com","E-commerce","China","Domestic Chinese B2B wholesale marketplace connecting buyers and suppliers."],
 ["TikTok Shop","E-commerce","United States","Social commerce marketplace integrated with TikTok."],
 ["Allegro","E-commerce","Poland","Major Polish online marketplace."],
 ["bol","E-commerce","Netherlands","Online retail marketplace serving the Netherlands and Belgium."],
 ["Cdiscount","E-commerce","France","French online marketplace and retailer."],
 ["OTTO","E-commerce","Germany","German online retail marketplace and department-store platform."],
 ["Kaufland Global Marketplace","E-commerce","Germany","Marketplace platform helping merchants sell across European markets."]
 ];
 const officialWebsites={
  "Microsoft":"https://www.microsoft.com","Apple Inc.":"https://www.apple.com","Google":"https://www.google.com","Meta Platforms":"https://about.meta.com","NVIDIA":"https://www.nvidia.com","Intel":"https://www.intel.com","AMD":"https://www.amd.com","Huawei":"https://www.huawei.com","Sony Group":"https://www.sony.com","LG Electronics":"https://www.lg.com","Qualcomm":"https://www.qualcomm.com","Cisco":"https://www.cisco.com","Samsung Electronics":"https://www.samsung.com","Siemens":"https://www.siemens.com",
  "Toyota Motor Corporation":"https://global.toyota","Schneider Electric":"https://www.se.com","Saudi Aramco":"https://www.aramco.com",
  "Eni":"https://www.eni.com","Maersk":"https://www.maersk.com","DHL Group":"https://www.dhl.com","Nestlé":"https://www.nestle.com",
  "Unilever":"https://www.unilever.com","AstraZeneca":"https://www.astrazeneca.com","Novartis":"https://www.novartis.com",
  "Caterpillar":"https://www.caterpillar.com","Tata Consultancy Services":"https://www.tcs.com","Alibaba Group":"https://www.alibabagroup.com",
  "Vale":"https://www.vale.com","JBS":"https://www.jbs.com.br","Emirates":"https://www.emirates.com","Iberdrola":"https://www.iberdrola.com",
  "ABB":"https://global.abb","Hitachi":"https://www.hitachi.com","Bayer":"https://www.bayer.com","DP World":"https://www.dpworld.com","MSC":"https://www.msc.com","CMA CGM":"https://www.cma-cgm.com","COSCO Shipping":"https://www.coscoshipping.com","Hapag-Lloyd":"https://www.hapag-lloyd.com","FedEx":"https://www.fedex.com","UPS":"https://www.ups.com","Kuehne+Nagel":"https://home.kuehne-nagel.com","DSV":"https://www.dsv.com","DB Schenker":"https://www.dbschenker.com","CEVA Logistics":"https://www.cevalogistics.com","Expeditors":"https://www.expeditors.com","Ocean Network Express (ONE)":"https://www.one-line.com","ZIM":"https://www.zim.com","Global Sources":"https://www.globalsources.com","Made-in-China.com":"https://www.made-in-china.com","IndiaMART":"https://www.indiamart.com","Europages":"https://www.europages.com","TradeKey":"https://www.tradekey.com","HKTDC Sourcing":"https://sourcing.hktdc.com","Qatar Airways Cargo":"https://www.qrcargo.com","Amazon":"https://www.amazon.com","AliExpress":"https://www.aliexpress.com","Temu":"https://www.temu.com","eBay":"https://www.ebay.com","Walmart Marketplace":"https://www.walmart.com","Etsy":"https://www.etsy.com","JD.com":"https://www.jd.com","Taobao":"https://www.taobao.com","Tmall":"https://www.tmall.com","Pinduoduo":"https://www.pinduoduo.com","Rakuten":"https://www.rakuten.com","Flipkart":"https://www.flipkart.com","Shopee":"https://shopee.com","Lazada":"https://www.lazada.com","Mercado Libre":"https://www.mercadolibre.com","Coupang":"https://www.coupang.com","Ozon":"https://www.ozon.ru","Wildberries":"https://www.wildberries.ru","Jumia":"https://www.jumia.com","noon":"https://www.noon.com","Trendyol":"https://www.trendyol.com","Zalando":"https://www.zalando.com","SHEIN":"https://www.shein.com","ASOS":"https://www.asos.com","Wayfair":"https://www.wayfair.com","Best Buy":"https://www.bestbuy.com","Target":"https://www.target.com","Costco":"https://www.costco.com","Newegg":"https://www.newegg.com","Shopify":"https://www.shopify.com","DHgate":"https://www.dhgate.com","1688.com":"https://www.1688.com","TikTok Shop":"https://www.tiktok.com/shop","Allegro":"https://allegro.pl","bol":"https://www.bol.com","Cdiscount":"https://www.cdiscount.com","OTTO":"https://www.otto.de","Kaufland Global Marketplace":"https://www.kauflandglobalmarketplace.com"
 };
 const websiteLink=name=>officialWebsites[name]||'';
 const safeWebsiteUrl=value=>{
  try{const u=new URL(String(value||''));return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}
 };
 const canonicalSector=value=>{
 const v=String(value||'').trim().toLowerCase();
 if(['logistics','transport','transport & logistics'].includes(v))return 'Transport & Logistics';
 if(['manufacturing','industry','industry & manufacturing'].includes(v))return 'Industry & Manufacturing';
 if(['international trade','e-commerce','e-commerce platform','trade','commerce','trade & commerce'].includes(v))return 'Trade & Commerce';
 if(['agriculture','agribusiness','agriculture & agribusiness'].includes(v))return 'Agriculture & Agribusiness';
 if(['technology','technology & digital economy','digital economy'].includes(v))return 'Technology & Digital Economy';
 if(['telecom','telecommunications','telecommunication'].includes(v))return 'Telecommunications';
 return value||'Business';
};
 let verifiedMemberProfiles=[];
 window.addEventListener('kaveso-directory-updated',event=>{
  const incoming=event.detail||{};
  verifiedMemberProfiles=Array.isArray(incoming.verifiedCompanies)?incoming.verifiedCompanies.filter(company=>company&&company.id&&company.name):[];
  const mergeCompany=company=>{
   const name=String(company.name||'').trim();
   if(!name)return;
   const url=safeWebsiteUrl(company.website||company.source_url);
   if(url)officialWebsites[name]=url;
   const existing=companies.find(c=>c[0].toLocaleLowerCase()===name.toLocaleLowerCase());
   if(!existing)companies.push([name,canonicalSector(company.industry||'Business'),company.country||'',company.description||'Company profile on KAVESO.',company.city||'']);
   else{
    if(company.industry)existing[1]=canonicalSector(company.industry);
    if(company.country)existing[2]=company.country;
    if(company.description)existing[3]=company.description;
    if(company.city)existing[4]=company.city;
   }
  };
  (incoming.publicCompanies||[]).forEach(mergeCompany);
  (incoming.verifiedCompanies||[]).forEach(mergeCompany);
 });
 const start=()=>{
  const input=document.getElementById('search'),button=document.getElementById('directorySearchBtn'),kind=document.getElementById('kind'),cards=document.getElementById('cards'),hero=document.getElementById('heroSearch'),suggestions=document.getElementById('directorySuggestions');
  const sectorInput=document.getElementById('sectorSearch'),sectorSuggestions=document.getElementById('sectorSuggestions'),quickChoices=document.getElementById('sectorQuickChoices'),subcategoryChoices=document.getElementById('subcategoryChoices'),sectorNote=document.getElementById('sectorSelectionNote');
  const sectorCompanyList=document.getElementById('sectorCompanyList');
  const sectorMap={
   'Transport & Logistics':['Shipping & Ocean Freight','Air Cargo','Road Transport','Courier & Parcel Delivery','Warehousing','Freight Forwarding','Supply Chain'],
   'Telecommunications':['Mobile Network Operators','Fixed-line & Broadband','Internet Service Providers','Satellite Communications','Telecom Infrastructure'],
   'Industry & Manufacturing':['Automotive','Electronics & Semiconductors','Machinery & Equipment','Metals & Steel','Industrial Materials','Food Manufacturing','Chemicals & Materials','Industrial Automation'],
   'Trade & Commerce':['B2B Sourcing','Wholesale Trade','E-commerce Marketplaces','Retail & Online Stores','Import & Export','Business Directories'],
   'Agriculture & Agribusiness':['Crop Production','Livestock','Seeds & Fertilizers','Agricultural Machinery','Food Processing','Agricultural Trade'],
   'Technology & Digital Economy':['Software & Cloud','Artificial Intelligence','Cybersecurity','Blockchain','IT Services','Digital Platforms'],
   'Energy':['Oil & Gas','Renewable Energy','Solar & Wind','Electricity','Energy Equipment'],
   'Healthcare':['Pharmaceuticals','Medical Devices','Biotechnology','Healthcare Services','Diagnostics'],
   'Construction':['Engineering','Building Materials','Infrastructure','Mining Equipment','Construction Machinery']
  };
  let activeSector='',activeSubcategory='';

  if(!input||!button||!cards||!suggestions||input.dataset.kavesoFallback==='ready')return;
  input.dataset.kavesoFallback='ready';
  const smartResults=document.getElementById('smartDiscoveryResults');
  const sectorHints=[
   ['Transport & Logistics',['logistics','shipping','freight','cargo','transport','supply chain','warehouse','courier','air cargo','ocean freight']],
   ['Telecommunications',['telecom','telecommunications','mobile network','wireless','broadband','internet provider','satellite communications']],
   ['Industry & Manufacturing',['manufacturing','factory','factories','production','industrial','automotive','machinery','manufacturer']],
   ['Trade & Commerce',['trade','commerce','international trade','b2b marketplace','marketplace','import','export','sourcing','wholesale','suppliers','e-commerce','ecommerce','online shopping','online store','amazon','aliexpress','temu','ebay','shopify']],
   ['Agriculture & Agribusiness',['agriculture','agri','farming','agribusiness','farm','crop','livestock','seeds','fertilizer']],
   ['Technology & Digital Economy',['technology','tech','software','artificial intelligence',' ai ','digital','semiconductor','it services','blockchain']],
   ['Energy',['energy','renewable','solar','wind power','electricity','oil','gas']],
   ['Healthcare',['healthcare','medical','medicine','pharma','pharmaceutical','biotech','hospital']],
   ['Construction',['construction','mining','equipment','infrastructure']]
  ];
  const countryNames=[...new Set(companies.map(c=>c[2]))];
  const runSmartDiscovery=()=>{
   if(!input||!smartResults)return;
   const query=input.value.trim().toLocaleLowerCase();
   if(!query){smartResults.hidden=true;smartResults.innerHTML='';return;}
   const padded=' '+query+' ';
   const sector=sectorHints.find(([,hints])=>hints.some(h=>padded.includes(h)||query.includes(h.trim())));
   const country=countryNames.find(name=>query.includes(name.toLocaleLowerCase()));
   const stop=new Set(['find','looking','look','need','want','for','with','from','in','the','and','company','companies','partner','partners','supplier','suppliers','buyer','buyers','business','businesses','a','an','to','of','please','me']);
   const words=query.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!stop.has(w));
   const ranked=companies.map(c=>{
    const hay=(c[0]+' '+c[1]+' '+c[2]+' '+c[3]).toLocaleLowerCase();
    let score=0;
    if(sector&&canonicalSector(c[1])===sector[0])score+=6;
    if(country&&c[2]===country)score+=5;
    words.forEach(w=>{if(hay.includes(w))score+=2;});
    if(!sector&&!country&&score===0)return null;
    return {company:c,score};
   }).filter(Boolean).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
   if(!ranked.length){smartResults.hidden=false;smartResults.innerHTML='<span class="smart-empty">No close match in the current starter directory. Try a broader sector or country. The directory is still growing.</span>';return;}
   smartResults.hidden=false;
   smartResults.innerHTML=ranked.map(({company:c},i)=>'<div class="smart-match-wrap"><button type="button" class="smart-match" data-smart-index="'+i+'"><b>'+esc(c[0])+'</b><small>'+esc(c[1]+' · '+c[2])+'</small><span>'+esc(c[3])+'</span></button>'+(websiteLink(c[0])?'<a class="company-website-link" href="'+websiteLink(c[0])+'" target="_blank" rel="noopener noreferrer">Official website ↗</a>':'')+'</div>').join('');
   smartResults.querySelectorAll('[data-smart-index]').forEach((button,i)=>button.addEventListener('click',()=>{
    input.value=ranked[i].company[0];selectedCompany=ranked[i].company[0];hideSuggestions();draw();
    document.getElementById('directory')?.scrollIntoView({behavior:'smooth',block:'start'});
   }));
  };
  

  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const renderSectorChoices=()=>{
    const sectorMeta={
     'Transport & Logistics':['🚚','Shipping, freight & delivery'],
     'Telecommunications':['📡','Mobile, broadband & internet networks'],
     'Industry & Manufacturing':['🏭','Factories & production'],
     'Trade & Commerce':['🌐','Import, export & e-commerce'],
     'Agriculture & Agribusiness':['🌱','Farming & food business'],
     'Technology & Digital Economy':['✦','Software, AI & digital services'],
     'Energy':['⚡','Power & renewable energy'],
     'Healthcare':['✚','Medical & health services'],
     'Construction':['🏗','Engineering & building']
    };
    quickChoices.innerHTML=Object.keys(sectorMap).map(name=>{
     const meta=sectorMeta[name]||['◇','Explore this business sector'];
     return '<button type="button" class="sector-chip'+(activeSector===name?' active':'')+'" data-sector-choice="'+esc(name)+'"><span class="sector-chip-icon" aria-hidden="true">'+meta[0]+'</span><span class="sector-chip-copy"><strong>'+esc(name)+'</strong><small>'+esc(meta[1])+'</small></span><span class="sector-chip-arrow" aria-hidden="true">↗</span></button>';
    }).join('');
    quickChoices.querySelectorAll('[data-sector-choice]').forEach(b=>b.addEventListener('click',()=>chooseSector(b.dataset.sectorChoice)));
   };
  const renderSubcategories=()=>{
   if(!activeSector){subcategoryChoices.hidden=true;subcategoryChoices.innerHTML='';return;}
   subcategoryChoices.hidden=false;
   subcategoryChoices.innerHTML='<span class="subcategory-label">Specializations in '+esc(activeSector)+'</span>'+sectorMap[activeSector].map(name=>'<button type="button" class="subcategory-chip'+(activeSubcategory===name?' active':'')+'" data-subcategory="'+esc(name)+'">'+esc(name)+'</button>').join('');
   subcategoryChoices.querySelectorAll('[data-subcategory]').forEach(b=>b.addEventListener('click',()=>{activeSubcategory=activeSubcategory===b.dataset.subcategory?'':b.dataset.subcategory;renderSubcategories();input.value='';selectedCompany='';sectorNote.textContent=activeSubcategory?'Showing matching companies and services automatically for '+activeSubcategory+'. If no exact match is listed, the full sector directory is shown alphabetically.':'Sector selected: '+activeSector+'. All available companies and services are shown automatically in alphabetical order.';draw();showSectorCompanySuggestions();input.focus();}));
  };
  const chooseSector=(name,subcategory='')=>{
   activeSector=name;activeSubcategory=subcategory;if(kind)kind.value=name;if(sectorInput)sectorInput.value=name;if(sectorSuggestions)sectorSuggestions.hidden=true;
   input.value='';selectedCompany='';cards.innerHTML='';hideSuggestions();renderSectorChoices();renderSubcategories();
   sectorNote.textContent=activeSubcategory?'Showing companies and services for '+activeSubcategory+' automatically.':'Sector selected: '+name+'. All available companies and services appear automatically below, alphabetically; no typing is required.';
   draw();showSectorCompanySuggestions();document.getElementById('directory')?.scrollIntoView({behavior:'smooth',block:'start'});
  };
  renderSectorChoices();
  sectorInput?.addEventListener('input',()=>{
   const q=sectorInput.value.trim().toLowerCase();
   if(!q){sectorSuggestions.hidden=true;return;}
   const matches=Object.keys(sectorMap).flatMap(sector=>[{sector,label:sector,detail:'Main sector'},...sectorMap[sector].map(sub=>({sector,label:sub,detail:sector}))]).filter(x=>(x.label+' '+x.sector).toLowerCase().includes(q)).slice(0,10);
   sectorSuggestions.innerHTML=matches.length?matches.map(x=>'<button type="button" class="sector-suggestion" data-sector="'+esc(x.sector)+'"><span>'+esc(x.label)+'</span><small>'+esc(x.detail)+'</small></button>').join(''):'<div class="directory-suggestion-empty">No sector match. Try a broader activity.</div>';
   sectorSuggestions.hidden=false;
   sectorSuggestions.querySelectorAll('[data-sector]').forEach(b=>b.addEventListener('click',()=>{const item=matches.find(x=>x.label===b.querySelector('span')?.textContent);chooseSector(b.dataset.sector,item&&item.label!==item.sector?item.label:'');}));
  });
  sectorInput?.addEventListener('keydown',e=>{if(e.key==='Escape')sectorSuggestions.hidden=true;if(e.key==='Enter'){e.preventDefault();const first=sectorSuggestions.querySelector('[data-sector]');if(first)chooseSector(first.dataset.sector);}});
  companies.forEach(c=>{c[1]=canonicalSector(c[1]);});
  const countryFilter=document.getElementById('countryFilter');
  const availableCountries=[...new Set(companies.map(c=>String(c[2]||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  if(countryFilter){
   countryFilter.innerHTML='<option value="All countries">All countries</option>'+availableCountries.map(country=>'<option value="'+esc(country)+'">'+esc(country)+'</option>').join('');
  }
  let selectedCompany='';
  const hotelSearchGroup=document.getElementById('hotelSearchGroup');
  const hotelLocationInput=document.getElementById('hotelLocationSearch');
  // Headquarters / principal operating hubs used only to center hotel discovery.
  // These are lookup hints, not a claim that every company has only one office.
  const hotelCompanyLocations={
   'Microsoft':'Redmond, United States','Apple Inc.':'Cupertino, United States','Google':'Mountain View, United States','Meta Platforms':'Menlo Park, United States','NVIDIA':'Santa Clara, United States','Intel':'Santa Clara, United States','AMD':'Santa Clara, United States','Huawei':'Shenzhen, China','Sony Group':'Tokyo, Japan','LG Electronics':'Seoul, South Korea','Qualcomm':'San Diego, United States','Cisco':'San Jose, United States','Samsung Electronics':'Suwon, South Korea','Siemens':'Munich, Germany','Toyota Motor Corporation':'Toyota City, Japan',
   'Schneider Electric':'Rueil-Malmaison, France','Saudi Aramco':'Dhahran, Saudi Arabia','Eni':'Rome, Italy','Maersk':'Copenhagen, Denmark',
   'DHL Group':'Bonn, Germany','Nestlé':'Vevey, Switzerland','Unilever':'London, United Kingdom','AstraZeneca':'Cambridge, United Kingdom',
   'Novartis':'Basel, Switzerland','Caterpillar':'Irving, United States','Tata Consultancy Services':'Mumbai, India','Alibaba Group':'Hangzhou, China',
   'Vale':'Rio de Janeiro, Brazil','JBS':'São Paulo, Brazil','Emirates':'Dubai, United Arab Emirates','Iberdrola':'Bilbao, Spain',
   'ABB':'Zurich, Switzerland','Hitachi':'Tokyo, Japan','Bayer':'Leverkusen, Germany','DP World':'Dubai, United Arab Emirates',
   'MSC':'Geneva, Switzerland','CMA CGM':'Marseille, France','COSCO Shipping':'Beijing, China','Hapag-Lloyd':'Hamburg, Germany',
   'FedEx':'Memphis, United States','UPS':'Atlanta, United States','Kuehne+Nagel':'Schindellegi, Switzerland','DSV':'Hedehusene, Denmark',
   'DB Schenker':'Essen, Germany','CEVA Logistics':'Marseille, France','Expeditors':'Seattle, United States','Ocean Network Express (ONE)':'Singapore',
   'ZIM':'Haifa, Israel','Global Sources':'Hong Kong','Made-in-China.com':'Nanjing, China','IndiaMART':'Noida, India',
   'Europages':'Paris, France','TradeKey':'Karachi, Pakistan','HKTDC Sourcing':'Hong Kong','Qatar Airways Cargo':'Doha, Qatar','Amazon':'Seattle, United States',
   'AliExpress':'Hangzhou, China','Temu':'Boston, United States','eBay':'San Jose, United States','Walmart Marketplace':'Bentonville, United States','Etsy':'Brooklyn, United States',
   'JD.com':'Beijing, China','Taobao':'Hangzhou, China','Tmall':'Hangzhou, China','Pinduoduo':'Shanghai, China',
   'Rakuten':'Tokyo, Japan','Flipkart':'Bengaluru, India','Shopee':'Singapore','Lazada':'Singapore',
   'Mercado Libre':'Montevideo, Uruguay','Coupang':'Seoul, South Korea','Ozon':'Moscow, Russia','Wildberries':'Moscow, Russia',
   'Jumia':'Lagos, Nigeria','noon':'Dubai, United Arab Emirates','Trendyol':'Istanbul, Turkey','Zalando':'Berlin, Germany',
   'SHEIN':'Singapore','ASOS':'London, United Kingdom','Wayfair':'Boston, United States','Best Buy':'Richfield, United States',
   'Target':'Minneapolis, United States','Costco':'Issaquah, United States','Newegg':'City of Industry, United States','Shopify':'Ottawa, Canada',
   'DHgate':'Beijing, China','1688.com':'Hangzhou, China','TikTok Shop':'Singapore','Allegro':'Warsaw, Poland',
   'bol':'Utrecht, Netherlands','Cdiscount':'Bordeaux, France','OTTO':'Hamburg, Germany','Kaufland Global Marketplace':'Neckarsulm, Germany'
  };
  const syncHotelSearch=()=>{
   if(!hotelSearchGroup)return;
   const shouldShow=Boolean(selectedCompany||activeSubcategory);
   hotelSearchGroup.hidden=!shouldShow;
   if(hotelLocationInput){
    if(selectedCompany){
     const company=companies.find(c=>c[0].toLocaleLowerCase()===selectedCompany.toLocaleLowerCase());
     const knownLocation=hotelCompanyLocations[selectedCompany]||hotelCompanyLocations[company?.[0]];
     const companyFallback=company?[company[4],company[2]].filter(Boolean).join(', '):selectedCompany;
     hotelLocationInput.value=knownLocation||companyFallback;
     hotelLocationInput.placeholder='Search hotels near '+selectedCompany+' or enter another city/address...';
    }else{
     hotelLocationInput.value='';
     hotelLocationInput.placeholder='Enter a company, city or address for '+activeSubcategory+'...';
    }
   }
  };
  const shortlistKey='kaveso_saved_companies_v1';
  let savedCompanies=[];
  try{const stored=JSON.parse(localStorage.getItem(shortlistKey)||'[]');if(Array.isArray(stored))savedCompanies=stored.filter(x=>typeof x==='string');}catch{}
  const isSaved=name=>savedCompanies.some(x=>x.toLocaleLowerCase()===name.toLocaleLowerCase());
  const renderSavedCompanies=()=>{
   const panel=document.getElementById('savedCompanyPanel');
   if(!panel)return;
   panel.innerHTML='<div class="saved-company-heading"><strong>My shortlist</strong><span>'+savedCompanies.length+' saved</span></div>'+
    (savedCompanies.length?savedCompanies.map(name=>'<div class="saved-company-row"><span>'+esc(name)+'</span><button type="button" data-remove-saved="'+esc(name)+'" aria-label="Remove '+esc(name)+' from shortlist">Remove</button></div>').join(''):'<p class="saved-company-empty">Save interesting companies from the directory and they will appear here on this device.</p>');
   panel.hidden=savedCompanies.length===0;
  };
  const persistShortlist=()=>{
   try{localStorage.setItem(shortlistKey,JSON.stringify(savedCompanies));}catch{}
   renderSavedCompanies();
  };
  const draw=()=>{
   syncHotelSearch();
   const sector=kind?.value||'All industries';
   const country=countryFilter?.value||'All countries';
   const searchTerm=input?.value.trim().toLocaleLowerCase()||'';
   const specializationAliases={
    'Mobile Network Operators':['mobile','wireless','telecom','telecommunications'],
    'Fixed-line & Broadband':['broadband','fixed-line','internet'],
    'Internet Service Providers':['internet','isp','broadband'],
    'Satellite Communications':['satellite'],
    'Telecom Infrastructure':['telecom','network','infrastructure'],
    'Shipping & Ocean Freight':['shipping','ocean','container','maritime'],
    'Air Cargo':['air cargo','cargo','freight','aviation'],
    'Road Transport':['road','transport','freight','truck'],
    'Courier & Parcel Delivery':['courier','parcel','delivery','express'],
    'Warehousing':['warehouse','warehousing','logistics','storage'],
    'Freight Forwarding':['freight','forwarding','logistics'],
    'Supply Chain':['supply chain','logistics'],
    'Automotive':['automotive','vehicle','car','motor'],
    'Electronics & Semiconductors':['electronics','semiconductor','chip','devices'],
    'Machinery & Equipment':['machinery','equipment','industrial machine','heavy equipment'],
    'Metals & Steel':['metal','metals','steel','aluminium','aluminum','iron','copper','nickel','ore','mining'],
    'Industrial Materials':['materials','raw materials','industrial materials','chemicals','plastics','cement'],
    'Food Manufacturing':['food','beverage','food production','food processing'],
    'Chemicals & Materials':['chemical','chemicals','materials','plastics','industrial'],
    'Industrial Automation':['automation','robotics','control systems','industrial technology'],
    'B2B Sourcing':['b2b','sourcing','supplier','marketplace'],
    'Wholesale Trade':['wholesale','bulk','supplier','b2b'],
    'E-commerce Marketplaces':['e-commerce','marketplace','online marketplace','ecommerce'],
    'Retail & Online Stores':['online retailer','online shopping','retail','marketplace'],
    'Import & Export':['import','export','international trade','cross-border'],
    'Business Directories':['business directory','directory','supplier directory'],
    'Crop Production':['crop','agriculture','farming','grain'],
    'Livestock':['livestock','cattle','dairy','animal'],
    'Seeds & Fertilizers':['seed','fertilizer','agriculture','crop'],
    'Agricultural Machinery':['agricultural machinery','tractor','farm equipment'],
    'Food Processing':['food processing','food production','beverage'],
    'Agricultural Trade':['agriculture','agricultural','farm','food'],
    'Software & Cloud':['software','cloud','saas','computing'],
    'Artificial Intelligence':['artificial intelligence',' ai ','machine learning','ai '],
    'Cybersecurity':['cybersecurity','security','cyber'],
    'Blockchain':['blockchain','distributed ledger','crypto'],
    'IT Services':['it services','consulting','technology services','digital'],
    'Digital Platforms':['digital platform','technology','e-commerce'],
    'Oil & Gas':['oil','gas','petroleum','energy'],
    'Renewable Energy':['renewable','solar','wind','clean energy'],
    'Solar & Wind':['solar','wind'],
    'Electricity':['electricity','power','utility'],
    'Energy Equipment':['energy equipment','electrical','electrification'],
    'Pharmaceuticals':['pharma','pharmaceutical','medicines','biopharma'],
    'Medical Devices':['medical device','medical equipment','healthcare'],
    'Biotechnology':['biotechnology','biopharma','biotech'],
    'Healthcare Services':['healthcare','hospital','medical services'],
    'Diagnostics':['diagnostics','diagnostic','testing'],
    'Engineering':['engineering','industrial','infrastructure'],
    'Building Materials':['building materials','cement','construction materials'],
    'Infrastructure':['infrastructure','construction','transport'],
    'Mining Equipment':['mining','equipment','heavy machinery'],
    'Construction Machinery':['construction machinery','equipment','machinery']
   };
   const matchesSpecialization=c=>{if(!activeSubcategory)return true;const hay=(c[0]+' '+c[1]+' '+c[3]).toLocaleLowerCase();const terms=specializationAliases[activeSubcategory]||[activeSubcategory.toLocaleLowerCase()];const sectorHasMatches=companies.some(x=>canonicalSector(x[1])===activeSector&&terms.some(term=>(x[0]+' '+x[1]+' '+x[3]).toLocaleLowerCase().includes(term)));return !sectorHasMatches||terms.some(term=>hay.includes(term));};
   const rows=(selectedCompany?companies.filter(c=>c[0].toLocaleLowerCase()===selectedCompany.toLocaleLowerCase()):activeSector?companies.filter(c=>canonicalSector(c[1])===activeSector&&matchesSpecialization(c)&&(!searchTerm||c[0].toLocaleLowerCase().includes(searchTerm))):[]).filter(c=>(sector==='All industries'||canonicalSector(c[1]).toLowerCase()===sector.toLowerCase())&&(country==='All countries'||String(c[2]||'').trim()===country)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{sensitivity:'base'}));
   cards.innerHTML=rows.length?rows.map(c=>{const directSite=safeWebsiteUrl(websiteLink(c[0]));const site=directSite||'https://www.google.com/search?q='+encodeURIComponent(c[0]+' official website '+c[2]);let domain='';try{if(directSite)domain=new URL(directSite).hostname;}catch{}const logo=domain?'https://www.google.com/s2/favicons?domain='+encodeURIComponent(domain)+'&sz=128':'';const member=verifiedMemberProfiles.find(company=>String(company.name||'').toLocaleLowerCase()===c[0].toLocaleLowerCase());const mapQuery=encodeURIComponent([c[0],c[4],c[2]].filter(Boolean).join(', '));const mapUrl='https://www.google.com/maps/search/?api=1&query='+mapQuery;const directionsUrl='https://www.google.com/maps/search/?api=1&query='+mapQuery;return '<article class="card"><div class="type">'+esc(c[1])+' · '+(member?'Verified KAVESO member':'Public directory listing')+'</div><div class="company-title-row">'+(logo?'<img class="company-logo" src="'+esc(logo)+'" alt="'+esc(c[0])+' logo" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'grid\'"><span class="company-logo-fallback" style="display:none">'+esc(c[0].slice(0,1).toUpperCase())+'</span>':'<span class="company-logo-fallback">'+esc(c[0].slice(0,1).toUpperCase())+'</span>')+'<h3>'+(site?'<a class="company-name-link" href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">'+esc(c[0])+'</a>':esc(c[0]))+'</h3></div><p>'+esc(c[3])+'</p><div class="place">⌖ '+esc([c[4],c[2]].filter(Boolean).join(', ')||'Location not specified')+'</div><span class="tag">'+(member?'Verified KAVESO company':'Public information · Not a KAVESO member')+'</span>'+(member?'<button type="button" class="shortlist-toggle" data-inquiry-company-id="'+esc(member.id)+'">Send business inquiry</button>':'')+'<div class="company-location-actions">'+(site?'<a class="company-action-link" data-company-info data-company-website href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">Company information ↗</a>':'')+'<a class="company-action-link" data-company-map href="'+directionsUrl+'" target="_blank" rel="noopener noreferrer">Company location ↗</a><button type="button" class="company-action-link nearby-hotels-button" data-nearby-hotels="'+esc(c[0])+'" data-city="'+esc(hotelCompanyLocations[c[0]]||c[4]||'')+'" data-country="'+esc(c[2]||'')+'">Nearby hotels</button></div><button type="button" class="shortlist-toggle" data-select-company="'+esc(c[0])+'">Select company</button><button type="button" class="shortlist-toggle" data-save-company="'+esc(c[0])+'">'+(isSaved(c[0])?'★ Saved to shortlist':'☆ Save to shortlist')+'</button></article>';}).join(''):(activeSector?'<div class="empty">No companies match this specialization yet. Clear the specialization to see all companies in '+esc(activeSector)+'.</div>':'');
   renderSavedCompanies();
  };
  cards.addEventListener('click',e=>{
   const hotelCompanyButton=e.target.closest('[data-select-company]');
   if(hotelCompanyButton){
    selectedCompany=hotelCompanyButton.dataset.selectCompany||'';
    input.value=selectedCompany;
    if(smartResults)smartResults.hidden=true;
    hideSuggestions();
    draw();
    hotelLocationInput?.scrollIntoView({behavior:'smooth',block:'center'});
    hotelLocationInput?.focus({preventScroll:true});
    return;
   }
   const inquiryButton=e.target.closest('[data-inquiry-company-id]');
   if(inquiryButton){window.dispatchEvent(new CustomEvent('kaveso-open-inquiry',{detail:{companyId:inquiryButton.dataset.inquiryCompanyId}}));return;}
   const button=e.target.closest('[data-save-company]');
   if(!button)return;
   const name=button.dataset.saveCompany;
   if(isSaved(name))savedCompanies=savedCompanies.filter(x=>x.toLocaleLowerCase()!==name.toLocaleLowerCase());
   else savedCompanies.push(name);
   persistShortlist();draw();
  });
  document.getElementById('savedCompanyPanel')?.addEventListener('click',e=>{
   const button=e.target.closest('[data-remove-saved]');
   if(!button)return;
   const name=button.dataset.removeSaved;
   savedCompanies=savedCompanies.filter(x=>x.toLocaleLowerCase()!==name.toLocaleLowerCase());
   persistShortlist();draw();
  });
  renderSavedCompanies();
  const hideSuggestions=()=>{suggestions.hidden=true;suggestions.innerHTML='';};
  const showSectorCompanySuggestions=()=>{
   if(!activeSector||!suggestions)return;
   if(sectorCompanyList){sectorCompanyList.hidden=true;sectorCompanyList.innerHTML='';}
   const selectedCountry=countryFilter?.value||'All countries';
   const all=companies.filter(c=>canonicalSector(c[1])===activeSector&&(selectedCountry==='All countries'||String(c[2]||'').trim()===selectedCountry)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{sensitivity:'base'}));
   const aliases={
    'B2B Sourcing':['b2b','sourcing','supplier','marketplace'],
    'Wholesale Trade':['wholesale','bulk','supplier','b2b'],
    'E-commerce Marketplaces':['e-commerce','marketplace','online marketplace'],
    'Retail & Online Stores':['online retailer','online shopping','retail','marketplace'],
    'Import & Export':['import','export','international trade','cross-border'],
    'Business Directories':['business directory','directory','supplier directory'],
    'Shipping & Ocean Freight':['shipping','ocean','container'],
    'Air Cargo':['air cargo','cargo','freight'],
    'Road Transport':['road','transport','freight'],
    'Courier & Parcel Delivery':['courier','parcel','delivery','express'],
    'Warehousing':['warehouse','warehousing','logistics'],
    'Freight Forwarding':['freight','forwarding','logistics'],
    'Supply Chain':['supply chain','logistics'],
    'Agricultural Trade':['agriculture','agricultural','farm','food'],
    'Mobile Network Operators':['mobile','wireless','telecom','telecommunications'],
    'Fixed-line & Broadband':['broadband','fixed-line','internet'],
    'Internet Service Providers':['internet','isp','broadband'],
    'Satellite Communications':['satellite'],
    'Telecom Infrastructure':['telecom','network','infrastructure']
   };
   const terms=activeSubcategory?(aliases[activeSubcategory]||[activeSubcategory.toLowerCase().split(' ')[0]]):[];
   const matches=all.filter(c=>!terms.length||terms.some(term=>(c[0]+' '+c[1]+' '+c[3]).toLowerCase().includes(term)));
   const shown=activeSubcategory&&matches.length?matches:all;
   const heading=activeSubcategory&&matches.length?'COMPANIES & SERVICES · '+activeSubcategory.toUpperCase():'ALL COMPANIES & SERVICES · '+activeSector.toUpperCase();
   if(sectorCompanyList){
    sectorCompanyList.innerHTML='<div class="sector-company-list-heading"><strong>'+heading+'</strong><span>'+shown.length+' entries · A–Z</span></div>'+(shown.length?'<div class="sector-company-list-items">'+shown.map((c,i)=>'<button type="button" class="sector-company-item" data-sector-company-index="'+i+'"><strong>'+esc(c[0])+'</strong><small>'+esc(c[1]+' · '+c[2])+'</small></button>').join('')+'</div>':'<p class="directory-suggestion-empty">No listed companies in this selection yet.</p>');
    sectorCompanyList.hidden=false;
    sectorCompanyList.querySelectorAll('[data-sector-company-index]').forEach(item=>item.addEventListener('click',()=>{const c=shown[Number(item.dataset.sectorCompanyIndex)];if(!c)return;input.value=c[0];selectedCompany=c[0];hideSuggestions();input.setAttribute('aria-expanded','false');if(smartResults)smartResults.hidden=true;draw();cards.scrollIntoView({behavior:'smooth',block:'start'});}));
   }
   suggestions.innerHTML='<div class="directory-suggestion-heading">'+heading+' · '+shown.length+' RESULTS · A–Z</div>'+(shown.length?shown.map((c,i)=>'<button type="button" class="directory-suggestion" data-sector-company-index="'+i+'"><span>'+esc(c[0])+'</span><small>'+esc(c[1]+' · '+c[2])+'</small></button>').join(''):'<div class="directory-suggestion-empty">No listed institutions in this specialization yet. Choose the main sector to view its full directory.</div>');
   suggestions.hidden=false;
   input.setAttribute('aria-expanded','true');
   suggestions.querySelectorAll('[data-sector-company-index]').forEach(item=>item.addEventListener('click',()=>{const c=shown[Number(item.dataset.sectorCompanyIndex)];if(!c)return;input.value=c[0];selectedCompany=c[0];hideSuggestions();input.setAttribute('aria-expanded','false');if(smartResults)smartResults.hidden=true;draw();}));
  };
  const showSuggestions=()=>{
   const q=input.value.trim().toLocaleLowerCase();
   if(!q){hideSuggestions();return;}
   const sectorMatches=Object.keys(sectorMap).flatMap(sector=>[{sector,label:sector,detail:'Main sector',subcategory:''},...sectorMap[sector].map(sub=>({sector,label:sub,detail:sector,subcategory:sub}))]).filter(x=>(x.label+' '+x.sector).toLocaleLowerCase().includes(q)).slice(0,5);
   const selectedCountry=countryFilter?.value||'All countries';
   const companyMatches=companies.filter(c=>c[0].toLocaleLowerCase().includes(q)&&(!activeSector||canonicalSector(c[1])===activeSector)&&(!activeSubcategory||(c[0]+' '+c[3]+' '+(c[1]||'')).toLocaleLowerCase().includes(activeSubcategory.toLocaleLowerCase().split(' ')[0]))&&(selectedCountry==='All countries'||String(c[2]||'').trim()===selectedCountry)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{sensitivity:'base'})).slice(0,7);
   const sectorHtml=sectorMatches.map(x=>'<button type="button" class="directory-suggestion sector-unified-suggestion" data-unified-sector="'+esc(x.sector)+'" data-unified-subcategory="'+esc(x.subcategory)+'"><span>'+esc(x.label)+'</span><small>SECTOR / ACTIVITY · '+esc(x.detail)+'</small></button>').join('');
   const companyHtml=companyMatches.map((c,i)=>'<button type="button" class="directory-suggestion" role="option" data-index="'+i+'"><span>'+esc(c[0])+'</span><small>COMPANY · '+esc(c[1]+' · '+c[2])+'</small></button>').join('');
   suggestions.innerHTML=sectorHtml+companyHtml||'<div class="directory-suggestion-empty">No matching company, sector or activity found.</div>';
   suggestions.hidden=false;
   suggestions.querySelectorAll('[data-unified-sector]').forEach(item=>item.addEventListener('click',()=>{
    const sector=item.dataset.unifiedSector,sub=item.dataset.unifiedSubcategory||'';
    chooseSector(sector,sub);input.value='';input.focus();
   }));
   suggestions.querySelectorAll('.directory-suggestion[data-index]').forEach(item=>item.addEventListener('click',()=>{
    const c=companyMatches[Number(item.dataset.index)];
    if(!c)return;
    input.value=c[0];selectedCompany=c[0];hideSuggestions();smartResults.hidden=true;draw();input.focus();
   }));
  };
  document.querySelectorAll('.industry-tile[data-sector]').forEach(tile=>{
   const chooseTileSector=()=>{chooseSector(canonicalSector(tile.dataset.sector));document.getElementById('directory')?.scrollIntoView({behavior:'smooth',block:'start'});};
   tile.addEventListener('click',chooseTileSector);
   tile.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseTileSector();}});
  });
  input.addEventListener('input',()=>{selectedCompany='';draw();showSuggestions();});
  input.addEventListener('focus',showSuggestions);
  input.addEventListener('keydown',e=>{if(e.key==='Escape')hideSuggestions();if(e.key==='Enter'){e.preventDefault();const first=suggestions.querySelector('.directory-suggestion');if(!suggestions.hidden&&first){first.click();}else{hideSuggestions();runSmartDiscovery();}}});
  button.addEventListener('click',()=>{hideSuggestions();const query=input.value.trim();const exact=companies.find(c=>c[0].toLocaleLowerCase()===query.toLocaleLowerCase());if(exact){selectedCompany=exact[0];smartResults.hidden=true;draw();}else if(activeSector){selectedCompany='';smartResults.hidden=true;draw();sectorNote.textContent=(activeSubcategory?'Companies in '+activeSubcategory:'Companies in '+activeSector)+' · '+cards.querySelectorAll('.card').length+' results, alphabetical order.';document.getElementById('directory')?.scrollIntoView({behavior:'smooth',block:'start'});}else{selectedCompany='';runSmartDiscovery();}});
  kind?.addEventListener('change',()=>{activeSector=kind.value==='All industries'?'':canonicalSector(kind.value);activeSubcategory='';renderSectorChoices();renderSubcategories();selectedCompany='';draw();if(activeSector)showSectorCompanySuggestions();else if(sectorCompanyList){sectorCompanyList.hidden=true;sectorCompanyList.innerHTML='';}showSuggestions();});
  countryFilter?.addEventListener('change',()=>{selectedCompany='';smartResults.hidden=true;draw();if(activeSector)showSectorCompanySuggestions();showSuggestions();});
  document.addEventListener('click',e=>{if(!e.target.closest('.directory-autocomplete'))hideSuggestions();});
  hero?.addEventListener('input',()=>{input.value=hero.value;selectedCompany='';cards.innerHTML='';showSuggestions();});
  cards.innerHTML='';
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
