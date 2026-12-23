// Curated starter hotel directory for KAVESO.
// Entries are sourced from University of Sétif accommodation listings and hotel-owned pages.
// This is a verified starter dataset, not a complete list of every hotel in Sétif or Algeria.
export const curatedHotels = [
  {id:"renea-setif",name:"Rénéa Hotel",city:"Sétif",country:"Algeria",address:"Avenue de l’ALN, 19000 Sétif, Algeria",phone:"+213 36 99 20 20",website:"https://reneahotel.com/",source:"https://reneahotel.com/contact"},
  {id:"azdif-setif",name:"Hôtel Azdif",city:"Sétif",country:"Algeria",address:"12 Rue Abane Ramdane, 19000 Sétif, Algeria",phone:"+213 30 760 760",website:"https://hotel-azdif.com/",source:"https://hotel-azdif.com/contact/"},
  {id:"tadj-el-mouada-setif",name:"Hôtel Tadj El Mouada",city:"Sétif",country:"Algeria",address:"15 Rue Haffad Abdelmadjid, 19000 Sétif, Algeria",phone:"+213 36 45 33 33",website:"https://www.hoteltadj.com",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"zidane-setif",name:"Hôtel Zidane",city:"Sétif",country:"Algeria",address:"Cité Mohamed Hamdi Laararssa, 19000 Sétif, Algeria",phone:"+213 36 51 45 45",website:"https://www.hotel-zidane.com",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"setif-hotel",name:"Sétif Hôtel",city:"Sétif",country:"Algeria",address:"Avenue du 1er Novembre 1954, 19000 Sétif, Algeria",phone:"+213 36 53 84 84",website:"https://www.setifhotel.com",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"el-kenz-setif",name:"Hôtel El Kenz",city:"Sétif",country:"Algeria",address:"11 Rue Saïd Guendouz, 19000 Sétif, Algeria",phone:"+213 36 45 31 31",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"el-bachir-setif",name:"Hôtel El Bachir",city:"Sétif",country:"Algeria",address:"Place de l’Indépendance, Aïn El Fouara, 19000 Sétif, Algeria",phone:"+213 36 82 87 79",website:"https://www.elbachirhotel.com",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"el-rabie-setif",name:"Hôtel El Rabie",city:"Sétif",country:"Algeria",address:"Place de l’Indépendance, Aïn El Fouara, 19000 Sétif, Algeria",phone:"+213 36 45 34 10",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"el-hidhab-setif",name:"Hôtel El Hidhab",city:"Sétif",country:"Algeria",address:"Avenue de l’ALN, 19000 Sétif, Algeria",phone:"+213 36 51 46 46",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"setifis-setif",name:"Hôtel Setifis",city:"Sétif",country:"Algeria",address:"01 Avenue Saïd Boukhrissa, 19000 Sétif, Algeria",phone:"+213 36 74 31 24",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"frantz-fanon-setif",name:"Hôtel Frantz Fanon",city:"Sétif",country:"Algeria",address:"Rue Frantz Fanon, 19000 Sétif, Algeria",phone:"+213 36 66 59 05",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"rue-dor-setif",name:"Hôtel Rue d’Or",city:"Sétif",country:"Algeria",address:"32 Rue Colonel Amirouche, 19000 Sétif, Algeria",phone:"+213 36 66 55 56",website:"https://www.ruedorhotel.com",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"bayazid-setif",name:"Hôtel Bayazid",city:"Sétif",country:"Algeria",address:"Lot 94, Sections 9, 10 et 13, Sétif 19000, Algeria",phone:"+213 44 75 25 02",website:"https://hotelbayazid.com/",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"ferdi-setif",name:"Hôtel Ferdi",city:"Sétif",country:"Algeria",address:"115 Rue Kamli Hocine, Bab Biskra, 19000 Sétif, Algeria",phone:"+213 36 84 53 77",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"},
  {id:"el-mokhtar-setif",name:"Hôtel El Mokhtar",city:"Sétif",country:"Algeria",address:"39 Avenue du 08 Mai 1945, 19000 Sétif, Algeria",phone:"+213 36 45 30 21",website:"",source:"https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"}
];

const normalize = value => String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase();
export function findCuratedHotels(query) {
  const q = normalize(query);
  if (!q || !/(setif|sétif|سطيف)/i.test(q)) return [];
  return curatedHotels;
}
