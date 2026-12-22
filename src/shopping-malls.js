// Curated shopping-mall directory. Coordinates are sourced from official mall information
// where available; this starter catalogue is expandable, not a claim of global completeness.
export const shoppingMalls = [
  {
    id: "park-mall-setif",
    name: "Park Mall Sétif",
    aliases: ["Park Mall", "بارك مول", "بارك مول سطيف", "Centre Commercial & de Loisirs Park Mall"],
    city: "Sétif",
    country: "Algeria",
    address: "Avenue de l’ALN, Sétif 19000, Algeria",
    lat: 36.19099,
    lon: 5.40901,
    website: "https://parkmallsetif-dz.com/",
    source: "https://parkmallsetif-dz.com/contact/"
  }
];

const normalize = value => String(value || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLocaleLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ")
  .trim();

export function findShoppingMall(query) {
  const needle = normalize(query);
  if (!needle) return null;
  return shoppingMalls.find(mall =>
    [mall.name, ...mall.aliases].some(alias => {
      const candidate = normalize(alias);
      return needle === candidate || needle.includes(candidate) || candidate.includes(needle);
    })
  ) || null;
}
