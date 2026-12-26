export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://giovanis-tires.vercel.app").replace(/\/+$/, "");
export const BUSINESS_NAME = "Ελαστικά Γιοβάνης";
export const BUSINESS_LEGAL_NAME = "Βουλκανιζατέρ Γιοβάνης Θοδωρής";
export const BUSINESS_PHONE = "+302109015391";
export const BUSINESS_DISPLAY_PHONE = "210 901 5391";
export const BUSINESS_EMAIL = "shozhos@gmail.com";
export const BUSINESS_ADDRESS = {
  streetAddress: "Κάρπου 22",
  addressLocality: "Αθήνα",
  postalCode: "11631",
  addressCountry: "GR",
};
export const BUSINESS_GEO = { latitude: 37.958283, longitude: 23.736241 };
export const SHOP_DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=37.958283%2C23.736241";
export const SHOP_HOURS = [
  { label: "Δευτέρα–Παρασκευή", time: "08:00–18:00", schema: "Mo-Fr 08:00-18:00" },
  { label: "Σάββατο", time: "08:00–14:00", schema: "Sa 08:00-14:00" },
];
export const GUIDE_TITLE = "Πότε χρειάζονται αλλαγή τα ελαστικά του αυτοκινήτου;";
export const pagePaths = {
  home: "/",
  products: "/products",
  guide: "/blog/pote-allazoume-elastika",
};

const pageUrls = Object.fromEntries(Object.entries(pagePaths).map(([page, path]) => [page, SITE_URL + path]));
const shareImage = SITE_URL + "/images/shop-card.jpg";

export const seoPages = {
  home: {
    title: "Ελαστικά Γιοβάνης | Βουλκανιζατέρ στην Αθήνα",
    description: "Ελαστικά αυτοκινήτου, αλλαγή και ζυγοστάθμιση στην Κάρπου 22, Αθήνα. Βρείτε τη διάστασή σας στον κατάλογο ή καλέστε στο 210 901 5391.",
    canonicalUrl: pageUrls.home,
    imageUrl: shareImage,
  },
  products: {
    title: "Ελαστικά αυτοκινήτου ανά διάσταση | Ελαστικά Γιοβάνης",
    description: "Αναζητήστε ελαστικά αυτοκινήτου ανά διάσταση, μάρκα και εποχή. Για διαθεσιμότητα και τοποθέτηση, επικοινωνήστε με το κατάστημά μας στην Αθήνα.",
    canonicalUrl: pageUrls.products,
    imageUrl: shareImage,
  },
  guide: {
    title: "Πότε αλλάζουμε ελαστικά αυτοκινήτου; | Ελαστικά Γιοβάνης",
    description: "Μάθετε πώς να αναγνωρίζετε φθορά στο πέλμα και ζημιές στα πλαϊνά, πώς να διαβάζετε την ημερομηνία DOT και πότε να ζητήσετε έλεγχο.",
    canonicalUrl: pageUrls.guide,
    imageUrl: shareImage,
    type: "article",
  },
  dashboard: {
    title: "Διαχείριση | Ελαστικά Γιοβάνης",
    robots: "noindex, nofollow",
  },
};

const shop = {
  "@type": "AutoRepair",
  "@id": pageUrls.home + "#katastima",
  name: BUSINESS_LEGAL_NAME,
  url: pageUrls.home,
  telephone: BUSINESS_PHONE,
  email: BUSINESS_EMAIL,
  address: { "@type": "PostalAddress", ...BUSINESS_ADDRESS },
  openingHours: SHOP_HOURS.map(({ schema }) => schema),
  geo: { "@type": "GeoCoordinates", ...BUSINESS_GEO },
  hasMap: SHOP_DIRECTIONS,
};

export const pageSchemas = {
  home: { "@context": "https://schema.org", ...shop },
  guide: {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: pageUrls.guide,
    headline: GUIDE_TITLE,
    description: seoPages.guide.description,
    inLanguage: "el-GR",
    author: { "@type": "Organization", name: BUSINESS_NAME, url: pageUrls.home },
    publisher: { "@type": "Organization", name: BUSINESS_NAME, url: pageUrls.home },
  },
};
