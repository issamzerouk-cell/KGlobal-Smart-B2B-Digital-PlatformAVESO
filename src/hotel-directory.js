// Curated starter hotel directory for KAVESO.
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
    dubai: ["dubai", "uae", "united arab emirates", "دبي"],
    singapore: ["singapore", "سنغافورة"],
    london: ["london", "لندن", "united kingdom", "uk"]
  };
  const city = Object.keys(cityTokens).find(key => cityTokens[key].some(token => q.includes(normalize(token))));
  if (!city) return [];
  return curatedHotels.filter(hotel => normalize(hotel.city) === city);
}
