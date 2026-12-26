import { useEffect, useMemo, useState } from "react";
import {
  addCustomBrandToStorage,
  BLANK,
  INITIAL_TIRES,
  loadCustomBrandsFromStorage,
  loadProductFormFromStorage,
  PRICE_FILTER_MAX,
  PRODUCT_FORM_STORAGE_KEY,
  serializeProductForm,
} from "./constants/appData";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import PageMetadata from "./components/SEO";
import { pagePaths } from "./constants/seoData";
import { catalogHref, readCatalogSearch } from "./constants/catalogSearch";
import PasswordGate from "./components/overlays/PasswordGate";
import Toast from "./components/overlays/Toast";
import DeleteConfirmModal from "./components/overlays/DeleteConfirmModal";
import EditTireModal from "./components/overlays/EditTireModal";
import ProductsSidebar from "./components/products/ProductsSidebar";
import HomePage from "./pages/HomePage";
import GuidePage from "./pages/GuidePage";
import ProductsPage from "./pages/ProductsPage";
import DashboardPage from "./pages/DashboardPage";
import { isSupabaseConfigured } from "./lib/supabase";
import { createProduct, deleteProduct, listProducts, updateProduct, uploadProductImage } from "./lib/tireService";

const DASHBOARD_UNLOCK_KEY = "giovanis-tires.dashboard-unlocked";
const configuredAdminPassword = import.meta.env.VITE_ADMIN_PASSWORD || "2003";
const isOfflinePreview = typeof window !== "undefined" && window.location.protocol === "file:";
const useLiveCatalog = isSupabaseConfigured && !isOfflinePreview;
const getLocation = () => isOfflinePreview
  ? new URL(window.location.hash.slice(1) || "/", "https://preview.invalid")
  : window.location;
const pageFor = (pathname) => {
  const path = pathname.replace(/\/$/, "") || "/";
  return Object.keys(pagePaths).find((key) => pagePaths[key] === path) || "home";
};
const defaultFilters = {
  brands: [], types: [], priceMin: 0, priceMax: PRICE_FILTER_MAX,
  widths: [], rims: [], fuel: [], wet: [], speed: [], maxNoise: 75,
};
const initialCatalog = () => readCatalogSearch(typeof window === "undefined" ? "" : getLocation().search);
const getInitialPage = () => typeof window === "undefined" ? "home" : pageFor(getLocation().pathname);
const normalizeRimValue = (value) => String(value ?? "").trim().replace(/^R/i, "");
const normalizeTireType = (value) => (value === "Καλοκαιρινό" ? "Θερινό" : value);
const normalizeTireRecord = (tire) => ({ ...tire, type: normalizeTireType(tire.type) });

const getErrorMessage = (error, fallback) => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return fallback;
};

const normalizeTireInput = (values, imageUrl) => ({
  brand: values.brand.trim(),
  name: values.name.trim(),
  width: values.width,
  aspect: values.aspect,
  rim: String(values.rim).replace(/^R/i, ""),
  type: normalizeTireType(values.type),
  price: Number(values.price),
  stock: Number(values.stock),
  fuel: values.fuel || "A",
  wet: values.wet || "A",
  noise: Number(values.noise) || 70,
  load: Number(values.load) || 91,
  speed: values.speed || "V",
  description: values.description?.trim() || "",
  imageUrl: imageUrl || "",
});

export default function App({ initialPage, prerender = false }) {
  const [page, setPage] = useState(() => initialPage || getInitialPage());
  const [dashTab, setDashTab] = useState("overview");
  const [tires, setTires] = useState(() => (useLiveCatalog ? [] : INITIAL_TIRES.map(normalizeTireRecord)));
  const [productsLoading, setProductsLoading] = useState(useLiveCatalog);
  const [dataError, setDataError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [showPwGate, setShowPwGate] = useState(false);
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [authShake, setAuthShake] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [dashboardUnlocked, setDashboardUnlocked] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(DASHBOARD_UNLOCK_KEY) === "true";
  });

  const [activeSearch, setActiveSearch] = useState(() => initialCatalog().dimensions);
  const [search, setSearch] = useState(activeSearch);
  const [viewMode, setViewMode] = useState("grid");
  const [sortBy, setSortBy] = useState("relevance");
  const [brandSearch, setBrandSearch] = useState("");
  const [filters, setFilters] = useState(() => ({ ...defaultFilters, types: initialCatalog().types }));

  const [form, setForm] = useState(() => loadProductFormFromStorage());
  const [customBrands, setCustomBrands] = useState(() => loadCustomBrandsFromStorage());
  const [formErrors, setFormErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [editTire, setEditTire] = useState(null);
  const [delTire, setDelTire] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [invSearch, setInvSearch] = useState("");
  const [dimSearch, setDimSearch] = useState({ width: "", aspect: "", rim: "" });
  const [dimApplied, setDimApplied] = useState(null);
  const [openBrands, setOpenBrands] = useState({});

  const navigateTo = (href, keepCatalogFilters = false) => {
    const url = new URL(href, window.location.origin === "null" ? "https://preview.invalid" : window.location.origin);
    const nextPage = pageFor(url.pathname);
    const nextPath = url.pathname + url.search + url.hash;
    const current = getLocation();
    if (nextPath !== current.pathname + current.search + current.hash) {
      window.history.pushState(null, "", isOfflinePreview ? "#" + nextPath : nextPath);
    }

    setPage(nextPage);
    if (nextPage === "products") {
      const { dimensions, types } = readCatalogSearch(url.search);
      setActiveSearch(dimensions);
      setSearch(dimensions);
      setFilters((current) => ({ ...(keepCatalogFilters ? current : defaultFilters), types }));
      if (!keepCatalogFilters) setBrandSearch("");
    }
    setMenuOpen(false);
    setSidebarOpen(false);
    if (url.hash) {
      window.requestAnimationFrame(() => document.getElementById(url.hash.slice(1))?.scrollIntoView());
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const onNavigate = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateTo(event.currentTarget.getAttribute("href"));
  };

  const onSearch = (event) => {
    event.preventDefault();
    const inCatalog = page === "products";
    navigateTo(catalogHref(search, inCatalog ? filters.types : []), inCatalog);
  };

  const replaceCatalogAddress = (dimensions, types) => {
    const path = catalogHref(dimensions, types);
    window.history.replaceState(null, "", isOfflinePreview ? "#" + path : path);
  };

  const updateCatalogDimensions = (dimensions) => {
    setActiveSearch(dimensions);
    setSearch(dimensions);
    replaceCatalogAddress(dimensions, filters.types);
  };

  const toggleBrand = (brand) => setOpenBrands((state) => ({ ...state, [brand]: !state[brand] }));
  const toggle = (key, value) => {
    const selected = filters[key];
    const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
    setFilters((current) => ({ ...current, [key]: next }));
    if (key === "types") replaceCatalogAddress(activeSearch, next);
  };
  const setF = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const showToast = (msg, sub = "") => {
    setToast({ msg, sub });
    window.setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(PRODUCT_FORM_STORAGE_KEY, JSON.stringify(serializeProductForm(form)));
    } catch {
      // Ignore storage write failures (private mode/quota).
    }
  }, [form]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const initialHash = getLocation().hash;
    if (initialHash) document.getElementById(initialHash.slice(1))?.scrollIntoView();

    const handlePopState = () => {
      const location = getLocation();
      setPage(pageFor(location.pathname));
      const { dimensions, types } = readCatalogSearch(location.search);
      setActiveSearch(dimensions);
      setSearch(dimensions);
      setFilters({ ...defaultFilters, types });
      setBrandSearch("");
      setMenuOpen(false);
      setSidebarOpen(false);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (dashboardUnlocked) {
      window.sessionStorage.setItem(DASHBOARD_UNLOCK_KEY, "true");
      return;
    }

    window.sessionStorage.removeItem(DASHBOARD_UNLOCK_KEY);
  }, [dashboardUnlocked]);

  useEffect(() => {
    if (!useLiveCatalog) {
      setProductsLoading(false);
      setTires(INITIAL_TIRES.map(normalizeTireRecord));
      setDataError("");
      return;
    }

    let isMounted = true;

    const loadProducts = async () => {
      setProductsLoading(true);
      try {
        const items = await listProducts();
        if (!isMounted) return;

        setTires(items.map(normalizeTireRecord));
        setDataError("");
      } catch (error) {
        if (!isMounted) return;

        setTires([]);
        setDataError(
          getErrorMessage(error, "Το Supabase απάντησε με σφάλμα. Έλεγξε το schema, τα policies και τα env vars."),
        );
      } finally {
        if (isMounted) {
          setProductsLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDashClick = () => {
    if (!useLiveCatalog) {
      showToast("Το dashboard θέλει Supabase", "Συμπλήρωσε πρώτα τα env vars και το schema.");
      setMenuOpen(false);
      return;
    }

    if (dashboardUnlocked) {
      setPage("dashboard");
      window.scrollTo({ top: 0, behavior: "instant" });
      setMenuOpen(false);
      return;
    }

    setShowPwGate(true);
    setAuthError("");
    setAuthPassword("");
    setMenuOpen(false);
  };

  const handleAuthSubmit = async () => {
    if (!authPassword) {
      setAuthError("Συμπλήρωσε το password.");
      setAuthShake(true);
      window.setTimeout(() => setAuthShake(false), 400);
      return;
    }

    setAuthLoading(true);
    setAuthError("");

    try {
      if (authPassword !== configuredAdminPassword) {
        throw new Error("Λάθος password.");
      }

      setDashboardUnlocked(true);
      setShowPwGate(false);
      setPage("dashboard");
      window.scrollTo({ top: 0, behavior: "instant" });
      setAuthPassword("");
      showToast("Συνδέθηκες επιτυχώς", "Το dashboard ξεκλείδωσε.");
    } catch (error) {
      setAuthError(getErrorMessage(error, "Απέτυχε η σύνδεση."));
      setAuthShake(true);
      window.setTimeout(() => setAuthShake(false), 400);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setDashboardUnlocked(false);
    navigateTo(pagePaths.home);
    showToast("Αποσυνδέθηκες", "Το dashboard έκλεισε.");
  };

  const validate = () => {
    const errors = {};

    if (!form.brand.trim()) errors.brand = "Επιλέξτε μάρκα";
    if (!form.width) errors.width = "Επιλέξτε πλάτος";
    if (!form.aspect) errors.aspect = "Επιλέξτε ύψος";
    if (!form.rim) errors.rim = "Επιλέξτε ζάντα";
    if (!form.type) errors.type = "Επιλέξτε εποχή";
    if (!form.price || Number.isNaN(Number(form.price)) || Number(form.price) <= 0) {
      errors.price = "Βάλτε τιμή σετ 4 ελαστικών σε €";
    }
    if (form.stock === "" || Number.isNaN(Number(form.stock)) || Number(form.stock) < 0) {
      errors.stock = "Βάλτε αριθμό αποθέματος";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const resolveImageUrl = async (values) => {
    if (!values.imageFile) {
      return values.imageUrl?.trim() || "";
    }

    return uploadProductImage({
      file: values.imageFile,
      brand: values.brand,
      name: values.name,
    });
  };

  const handleAdd = async () => {
    if (!validate()) return;
    if (!useLiveCatalog) {
      showToast("Το backend δεν είναι έτοιμο", "Βάλε Supabase env vars και τρέξε το schema.");
      return;
    }

    setIsSaving(true);

    try {
      const imageUrl = await resolveImageUrl(form);
      const payload = normalizeTireInput(form, imageUrl);
      const created = await createProduct(payload);

      setTires((items) => [normalizeTireRecord(created), ...items]);
      setCustomBrands(addCustomBrandToStorage(payload.brand));
      setForm(BLANK);
      setFormErrors({});
      setDashTab("inventory");
      showToast("✅ Προστέθηκε!", `${payload.brand} ${payload.name} · ${payload.width}/${payload.aspect} R${payload.rim}`);
    } catch (error) {
      showToast("Δεν αποθηκεύτηκε", getErrorMessage(error, "Απέτυχε η δημιουργία προϊόντος."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditSave = async () => {
    if (!editTire) return;

    setIsSaving(true);

    try {
      const imageUrl = await resolveImageUrl(editTire);
      const payload = normalizeTireInput(editTire, imageUrl);
      const updated = await updateProduct(editTire.id, payload);

      setTires((items) => items.map((item) => (item.id === updated.id ? normalizeTireRecord(updated) : item)));
      showToast("💾 Αποθηκεύτηκε!", `${updated.brand} ${updated.name}`);
      setEditTire(null);
    } catch (error) {
      showToast("Δεν αποθηκεύτηκε", getErrorMessage(error, "Απέτυχε η ενημέρωση προϊόντος."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!delTire) return;

    setIsSaving(true);

    try {
      await deleteProduct(delTire.id);
      setTires((items) => items.filter((item) => item.id !== delTire.id));
      showToast("🗑 Διαγράφηκε", delTire.name);
      setDelTire(null);
    } catch (error) {
      showToast("Δεν διαγράφηκε", getErrorMessage(error, "Απέτυχε η διαγραφή προϊόντος."));
    } finally {
      setIsSaving(false);
    }
  };

  const normalizedActiveSearch = useMemo(() => {
    if (!activeSearch) return null;

    return {
      ...activeSearch,
      rim: normalizeRimValue(activeSearch.rim),
    };
  }, [activeSearch]);

  const filteredProducts = useMemo(() => {
    let list = tires.filter((tire) => {
      if (normalizedActiveSearch?.width && tire.width !== normalizedActiveSearch.width) return false;
      if (normalizedActiveSearch?.aspect && tire.aspect !== normalizedActiveSearch.aspect) return false;
      if (normalizedActiveSearch?.rim && tire.rim !== normalizedActiveSearch.rim) return false;
      if (filters.brands.length && !filters.brands.includes(tire.brand)) return false;
      if (filters.types.length && !filters.types.includes(tire.type)) return false;
      if (tire.price < filters.priceMin || tire.price > filters.priceMax) return false;
      if (filters.widths.length && !filters.widths.includes(tire.width)) return false;
      if (filters.rims.length && !filters.rims.includes(tire.rim)) return false;
      if (filters.fuel.length && !filters.fuel.includes(tire.fuel)) return false;
      if (filters.wet.length && !filters.wet.includes(tire.wet)) return false;
      if (filters.speed.length && !filters.speed.includes(tire.speed)) return false;
      if (tire.noise > filters.maxNoise) return false;
      return true;
    });

    if (sortBy === "price_asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));

    return list;
  }, [tires, normalizedActiveSearch, filters, sortBy]);

  const brandCounts = useMemo(() => {
    const counts = {};
    tires.forEach((tire) => {
      counts[tire.brand] = (counts[tire.brand] || 0) + 1;
    });
    return counts;
  }, [tires]);

  const typeCounts = useMemo(() => {
    const counts = {};
    tires.forEach((tire) => {
      counts[tire.type] = (counts[tire.type] || 0) + 1;
    });
    return counts;
  }, [tires]);

  const widthCounts = useMemo(() => {
    const counts = {};
    tires.forEach((tire) => {
      counts[tire.width] = (counts[tire.width] || 0) + 1;
    });
    return counts;
  }, [tires]);

  const rimCounts = useMemo(() => {
    const counts = {};
    tires.forEach((tire) => {
      counts[tire.rim] = (counts[tire.rim] || 0) + 1;
    });
    return counts;
  }, [tires]);

  const chips = [];
  if (normalizedActiveSearch?.width) chips.push({ label: `Πλάτος ${normalizedActiveSearch.width}`, clear: () => updateCatalogDimensions({ ...activeSearch, width: "" }) });
  if (normalizedActiveSearch?.aspect) chips.push({ label: `Προφίλ ${normalizedActiveSearch.aspect}`, clear: () => updateCatalogDimensions({ ...activeSearch, aspect: "" }) });
  if (normalizedActiveSearch?.rim) chips.push({ label: `R${normalizedActiveSearch.rim}`, clear: () => updateCatalogDimensions({ ...activeSearch, rim: "" }) });
  filters.brands.forEach((brand) => chips.push({ label: brand, clear: () => toggle("brands", brand) }));
  filters.types.forEach((type) => chips.push({ label: type, clear: () => toggle("types", type) }));
  filters.widths.forEach((width) => chips.push({ label: `${width}mm`, clear: () => toggle("widths", width) }));
  filters.rims.forEach((rim) => chips.push({ label: `R${rim}`, clear: () => toggle("rims", rim) }));
  filters.fuel.forEach((fuel) => chips.push({ label: `Καύσιμο ${fuel}`, clear: () => toggle("fuel", fuel) }));
  filters.wet.forEach((wet) => chips.push({ label: `Υγρό ${wet}`, clear: () => toggle("wet", wet) }));
  filters.speed.forEach((speed) => chips.push({ label: `Ταχ. ${speed}`, clear: () => toggle("speed", speed) }));
  if (filters.priceMin > 0 || filters.priceMax < PRICE_FILTER_MAX) {
    chips.push({
      label: `${filters.priceMin}€–${filters.priceMax}€`,
      clear: () => setFilters((current) => ({ ...current, priceMin: 0, priceMax: PRICE_FILTER_MAX })),
    });
  }
  if (filters.maxNoise < 75) {
    chips.push({ label: `≤${filters.maxNoise}dB`, clear: () => setFilters((current) => ({ ...current, maxNoise: 75 })) });
  }

  const clearAll = () => {
    const { dimensions } = readCatalogSearch("");
    setFilters(defaultFilters);
    setBrandSearch("");
    setActiveSearch(dimensions);
    setSearch(dimensions);
    replaceCatalogAddress(dimensions, []);
  };

  const searchLabel = normalizedActiveSearch
    ? [
        [normalizedActiveSearch.width, normalizedActiveSearch.aspect].filter(Boolean).join("/"),
        normalizedActiveSearch.rim && `R${normalizedActiveSearch.rim}`,
      ].filter(Boolean).join(" ")
    : "";
  const filtBrands = [...new Set(tires.map((tire) => tire.brand))]
    .sort()
    .filter((brand) => brand.toLowerCase().includes(brandSearch.toLowerCase()));

  const totalV = tires.reduce((sum, tire) => sum + tire.price * tire.stock, 0);
  const outOfStk = tires.filter((tire) => tire.stock === 0).length;
  const lowStk = tires.filter((tire) => tire.stock > 0 && tire.stock <= 3).length;
  const avgPrice = tires.length ? Math.round(tires.reduce((sum, tire) => sum + tire.price, 0) / tires.length) : 0;

  const brandBreakdown = useMemo(() => {
    const counts = {};
    tires.forEach((tire) => {
      counts[tire.brand] = (counts[tire.brand] || 0) + 1;
    });

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
  }, [tires]);

  const maxBC = brandBreakdown[0]?.[1] || 1;

  const uniqueBrands = [...new Set(tires.map((tire) => tire.brand))].sort();
  const invFiltered = tires.filter((tire) => {
    const textMatch =
      tire.brand.toLowerCase().includes(invSearch.toLowerCase()) ||
      tire.name.toLowerCase().includes(invSearch.toLowerCase());
    const dimMatch =
      !dimApplied ||
      ((!dimApplied.width || tire.width === dimApplied.width) &&
        (!dimApplied.aspect || tire.aspect === dimApplied.aspect) &&
        (!dimApplied.rim || tire.rim === dimApplied.rim));

    return textMatch && dimMatch;
  });

  const filteredBrands = uniqueBrands.filter((brand) => invFiltered.some((tire) => tire.brand === brand));

  const formStep = useMemo(() => {
    if (form.brand && form.name) {
      if (form.width && form.aspect && form.rim && form.type && form.price && form.stock) return 3;
      return 2;
    }

    return 1;
  }, [form]);

  const SidebarContent = () => (
    <ProductsSidebar
      brandSearch={brandSearch}
      setBrandSearch={setBrandSearch}
      filters={filters}
      typeCounts={typeCounts}
      filtBrands={filtBrands}
      brandCounts={brandCounts}
      widthCounts={widthCounts}
      rimCounts={rimCounts}
      toggle={toggle}
      setFilters={setFilters}
    />
  );

  return (
    <>
      {!prerender && <PageMetadata page={page} />}
      <a className="shop-skip" href="#main-content" onClick={(event) => {
        event.preventDefault();
        const main = document.getElementById("main-content");
        main?.setAttribute("tabindex", "-1");
        main?.focus();
      }}>Μετάβαση στο περιεχόμενο</a>

      <PasswordGate
        show={showPwGate}
        authShake={authShake}
        passwordVisible={passwordVisible}
        passwordValue={authPassword}
        authError={authError}
        isSubmitting={authLoading}
        setPasswordVisible={setPasswordVisible}
        setPasswordValue={setAuthPassword}
        handleSubmit={handleAuthSubmit}
        close={() => {
          setShowPwGate(false);
          setAuthPassword("");
          setAuthError("");
        }}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
      <DeleteConfirmModal tire={delTire} onClose={() => setDelTire(null)} onDelete={handleDelete} />
      <EditTireModal
        tire={editTire}
        setEditTire={setEditTire}
        onClose={() => setEditTire(null)}
        onSave={handleEditSave}
        onDeleteRequest={() => {
          if (!editTire) return;
          setDelTire(editTire);
          setEditTire(null);
        }}
        isSaving={isSaving}
      />

      <Header page={page} menuOpen={menuOpen} setMenuOpen={setMenuOpen} setPage={(key) => navigateTo(pagePaths[key])} handleDashClick={handleDashClick} />
      {page === "home" && <HomePage tiresLength={tires.length} isLoading={productsLoading} setPage={(key) => navigateTo(pagePaths[key])} search={search} setSearch={setSearch} onSearch={onSearch} onNavigate={onNavigate} />}
      {page === "guide" && <GuidePage onNavigate={onNavigate} />}

      {page === "products" && (
        <ProductsPage
          searchLabel={searchLabel}
          search={search}
          setSearch={setSearch}
          onSearch={onSearch}
          onNavigate={onNavigate}
          chips={chips}
          filteredProducts={filteredProducts}
          sortBy={sortBy}
          setSortBy={setSortBy}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          renderSidebar={SidebarContent}
          viewMode={viewMode}
          setViewMode={setViewMode}
          clearAll={clearAll}
          isLoading={productsLoading}
          dataError={dataError}
          isPreview={!useLiveCatalog}
        />
      )}

      {page === "dashboard" && (
        <DashboardPage
          dashTab={dashTab}
          setDashTab={setDashTab}
          tires={tires}
          outOfStk={outOfStk}
          lowStk={lowStk}
          totalV={totalV}
          avgPrice={avgPrice}
          brandBreakdown={brandBreakdown}
          maxBC={maxBC}
          formStep={formStep}
          form={form}
          customBrands={customBrands}
          formErrors={formErrors}
          setF={setF}
          setForm={setForm}
          setFormErrors={setFormErrors}
          handleAdd={handleAdd}
          invSearch={invSearch}
          setInvSearch={setInvSearch}
          dimSearch={dimSearch}
          setDimSearch={setDimSearch}
          dimApplied={dimApplied}
          setDimApplied={setDimApplied}
          filteredBrands={filteredBrands}
          openBrands={openBrands}
          toggleBrand={toggleBrand}
          invFiltered={invFiltered}
          setEditTire={setEditTire}
          setDelTire={setDelTire}
          isSaving={isSaving}
          onSignOut={handleSignOut}
        />
      )}
      {page !== "home" && <Footer onNavigate={onNavigate} onAdmin={handleDashClick} />}
    </>
  );
}
