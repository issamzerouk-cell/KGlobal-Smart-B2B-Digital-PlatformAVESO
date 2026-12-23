// Curated starter hotel directory for KAVESO.
// Entries are sourced from University of Sétif accommodation listings and hotel-owned pages.
// This is a verified starter dataset, not a complete list of every hotel in Sétif or Algeria.
export const curatedHotels = [
  {id:"park-mall-hotel-setif",name:"Park Mall Hotel & Conference Center",city:"Sétif",country:"Algeria",address:"Avenue de l’ALN, 19000 Sétif, Algeria",phone:"+213 36 81 41 41",website:"https://parkmallhotel.com/",source:"https://parkmallhotel.com/contact"},
  {id:"almanara-hotel-el-eulma",name:"Al Manara Hotel",city:"El Eulma",country:"Algeria",address:"Rue du 1er Novembre 1954, 19600 El Eulma, Sétif, Algeria",phone:"+213 36 47 85 85",website:"https://almanarahotel-dz.com/",source:"https://almanarahotel-dz.com/"}
];

const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function findCuratedHotels(query) {
  const q = normalize(query);
  if (!q || !/(setif|sétif|سطيف)/i.test(q)) return [];
  return curatedHotels;
}
