import { TYPES } from "./appData";
import { pagePaths } from "./seoData";

export const emptyDimensions = { width: "", aspect: "", rim: "" };
export function readCatalogSearch(query) {
  const params = new URLSearchParams(query);
  const dimensions = Object.fromEntries(
    Object.keys(emptyDimensions).map((name) => [name, params.get(name) || ""]),
  );
  const types = [...new Set(params.getAll("season"))].filter((type) => TYPES.includes(type));
  return { dimensions, types };
}

export function catalogHref(dimensions = emptyDimensions, types = []) {
  const params = new URLSearchParams(Object.entries(dimensions).filter(([, value]) => value));
  types.forEach((type) => params.append("season", type));
  return pagePaths.products + (params.size ? "?" + params : "");
}
