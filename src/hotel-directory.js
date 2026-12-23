// Curated starter hotel directory for KAVESO.
// Entries are sourced from University of Sétif accommodation listings and hotel-owned pages.
// This is a verified starter dataset, not a complete list of every hotel in Sétif or Algeria.


]; Curated starter hotel directory for KAVESO.
// Entries are sourced from University of Sétif accommodation listings and hotel-owned pages.
// This is a verified starter dataset, not a complete list of every hotel in Sétif or Algeria.
export const curatedHotels = [
  {
    id: "park-mall-hotel-setif",
    name: "Park Mall Hotel & Conference Center",
    city: "Sétif",
    country: "Algeria",
    address: "Avenue de l’ALN, 19000 Sétif, Algeria",
    phone: "+213 36 81 41 41",
    website: "https://parkmallhotel.com/",
    source: "https://parkmallhotel.com/contact"
  },
  {
    id: "almanara-hotel-el-eulma",
    name: "Al Manara Hotel",
    city: "El Eulma",
    country: "Algeria",
    address: "Rue du 1er Novembre 1954, 19600 El Eulma, Sétif, Algeria",
    phone: "+213 36 47 85 85",
    website: "https://almanarahotel-dz.com/",
    source: "https://almanarahotel-dz.com/"
  }, Curated starter hotel directory for KAVESO.
// Entries are sourced from University of Sétif accommodation listings and hotel-owned pages.
// This is a verified starter dataset, not a complete list of every hotel in Sétif or Algeria.
export const curatedHotels = [
  {
    id: "setifis-setif",
    name: "Hôtel Setifis",
    city: "Sétif",
    country: "Algeria",
    address: "01 Avenue Saïd Boukhrissa, 19000 Sétif, Algeria",
    phone: "+213 36 74 31 24",
    website: "",
    source: "https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"
  },
  {
    id: "rue-dor-setif",
    name: "Hôtel Rue d’Or",
    city: "Sétif",
    country: "Algeria",
    address: "32 Rue Colonel Amirouche, 19000 Sétif, Algeria",
    phone: "+213 36 66 55 56",
    website: "https://www.ruedorhotel.com",
    source: "https://events.univ-setif.dz/event/16/page/117-hotel-accommodation"
  },

const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function findCuratedHotels(query) {
  const q = normalize(query);
  if (!q) return [];
  const cityTokens = {
    setif: ["setif", "سطيف"],
    "el-eulma": ["el eulma", "el-eulma", "العلمة"],
    dubai: ["dubai", "uae", "united arab emirates", "دبي"],
    singapore: ["singapore", "سنغافورة"],
    london: ["london", "لندن", "united kingdom", "uk"]
  };
  const city = Object.keys(cityTokens).find(key => cityTokens[key].some(token => q.includes(normalize(token))));
  if (!city) return [];
  return curatedHotels.filter(hotel => normalize(hotel.city).replace(/ /g, "-") === city);
}
