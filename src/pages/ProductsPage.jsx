import { BUSINESS_PHONE } from "../constants/seoData";
import TireFinder from "../components/products/TireFinder";

export default function ProductsPage({
  searchLabel,
  search,
  setSearch,
  onSearch,
  onNavigate,
  chips,
  filteredProducts,
  sortBy,
  setSortBy,
  sidebarOpen,
  setSidebarOpen,
  renderSidebar,
  viewMode,
  setViewMode,
  clearAll,
  isLoading,
  dataError,
  isPreview,
}) {
  return (
    <main className="products-page" id="main-content">
      <div className="products-topbar">
        <a className="back-btn" href="/" onClick={onNavigate}>Αρχική</a>
        <h1 className="topbar-title">
          Κατάλογος ελαστικών {searchLabel && <span>{searchLabel}</span>}
        </h1>
        <div className="topbar-right">
          <button className="mob-filter-btn" onClick={() => setSidebarOpen(true)}>
            Φίλτρα {chips.length > 0 && `(${chips.length})`}
          </button>
          <select aria-label="Ταξινόμηση" className="sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="relevance">Σχετικότητα</option>
            <option value="price_asc">Τιμή Σετ 4: Χαμηλότερη</option>
            <option value="price_desc">Τιμή Σετ 4: Υψηλότερη</option>
            <option value="name">Αλφαβητικά</option>
          </select>
        </div>
      </div>
      <div className="catalog-search-wrap">
        <TireFinder search={search} setSearch={setSearch} onSearch={onSearch} />
      </div>
      {chips.length > 0 && (
        <div className="active-filters">
          <span className="active-label">Φίλτρα:</span>
          {chips.map((c, i) => (
            <button key={i} type="button" className="af-chip" onClick={c.clear}>
              {c.label}
              <span className="af-x">×</span>
            </button>
          ))}
          <button className="clear-all-btn" onClick={clearAll}>
            Καθαρισμός όλων
          </button>
        </div>
      )}
      <div className="products-layout">
        <button
          type="button"
          className={`mob-filter-overlay ${sidebarOpen ? "open" : ""}`}
          onClick={() => setSidebarOpen(false)}
          aria-label="Κλείσιμο φίλτρων"
        />
        <div className={`sidebar ${sidebarOpen ? "mob-open" : ""}`}>
          {sidebarOpen && (
            <div
              style={{
                padding: "12px 14px",
                borderBottom: "1px solid #1a1a1a",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 14 }}>Φίλτρα</span>
              <button
                aria-label="Κλείσιμο φίλτρων"
                onClick={() => setSidebarOpen(false)}
                style={{ background: "none", border: "none", color: "#888", fontSize: 20, cursor: "pointer" }}
              >
                ×
              </button>
            </div>
          )}
          {renderSidebar()}
        </div>
        <div className="products-main">
          {isPreview && <p className="catalog-preview-label">Προεπισκόπηση με ενδεικτικά προϊόντα.</p>}
          <div className="view-row">
            <span className="catalog-count" aria-live="polite">
              {isLoading || dataError ? "" : `${filteredProducts.length} αποτελέσματα`}
            </span>
            <button className={`view-btn ${viewMode === "grid" ? "active" : ""}`} onClick={() => setViewMode("grid")}>
              Πλέγμα
            </button>
            <button className={`view-btn ${viewMode === "list" ? "active" : ""}`} onClick={() => setViewMode("list")}>
              Λίστα
            </button>
          </div>
          {isLoading ? (
            <div className="no-results">
              <h2>Φορτώνεται ο κατάλογος</h2>
              <p>Περιμένετε λίγο για να εμφανιστούν τα προϊόντα.</p>
            </div>
          ) : dataError ? (
            <div className="no-results">
              <h2>Δεν ήταν δυνατή η φόρτωση</h2>
              <p>Δοκιμάστε ξανά αργότερα ή καλέστε μας για διαθεσιμότητα.</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="no-results">
              <h2>Δεν βρέθηκαν ελαστικά</h2>
              <p>Δοκιμάστε να αλλάξετε τα φίλτρα.</p>
              <button className="buy-btn" style={{ marginTop: 20, padding: "9px 22px" }} onClick={clearAll}>
                Καθαρισμός φίλτρων
              </button>
            </div>
          ) : (
            <div className={`products-grid ${viewMode === "list" ? "list" : ""}`}>
              {filteredProducts.map((t) => (
                <div key={t.id} className={`product-card ${viewMode === "list" ? "lc" : ""}`}>
                  {t.imageUrl && (
                    <div className="product-img">
                      <img
                        src={t.imageUrl}
                        alt={`Ελαστικό ${t.brand} ${t.name}`}
                        className="product-thumb"
                        loading="lazy"
                        width="320"
                        height="210"
                      />
                    </div>
                  )}
                  <div className="product-info">
                    <div className="brand-tag">{t.brand}</div>
                    <div className="product-name">{t.name}</div>
                    <div className="product-dim">
                      {t.width}/{t.aspect} R{t.rim} · {t.type}
                    </div>
                    <div className="label-row">
                      <span className={`lbadge lb-f-${t.fuel}`}>⛽{t.fuel}</span>
                      <span className={`lbadge lb-w-${t.wet}`}>💧{t.wet}</span>
                      <span className="lbadge lb-noise">🔊{t.noise}dB</span>
                      <span className="lbadge lb-info">
                        {t.load}/{t.speed}
                      </span>
                    </div>
                    <div className="product-footer">
                      <div className="price">
                        {t.price}€ <span>/σετ 4</span>
                      </div>
                      <a className="buy-btn" href={`tel:${BUSINESS_PHONE}`}>Για διαθεσιμότητα</a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
