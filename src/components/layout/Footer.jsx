import BrandMark from "./BrandMark";
import { BUSINESS_DISPLAY_PHONE, BUSINESS_PHONE, SHOP_DIRECTIONS, pagePaths } from "../../constants/seoData";

export default function Footer({ onNavigate, onAdmin }) {
  return (
    <footer className="shop-footer">
      <div className="shop-container">
        <div className="shop-footer-main">
          <a href="/" className="shop-brand-link" aria-label="Ελαστικά Γιοβάνης, αρχική" onClick={onNavigate}><BrandMark /></a>
          <nav aria-label="Σύνδεσμοι υποσέλιδου">
            <a href={pagePaths.products} onClick={onNavigate}>Κατάλογος</a>
            <a href={pagePaths.guide} onClick={onNavigate}>Οδηγός ελαστικών</a>
            <a href={SHOP_DIRECTIONS}>Κάρπου 22, Αθήνα</a>
            <a href={`tel:${BUSINESS_PHONE}`}>{BUSINESS_DISPLAY_PHONE}</a>
          </nav>
        </div>
        <div className="shop-footer-bottom">
          <span>© {new Date().getFullYear()} Ελαστικά Γιοβάνης</span>
          <button type="button" onClick={onAdmin}>Διαχείριση</button>
        </div>
      </div>
    </footer>
  );
}
