import { ASPECTS, RIMS, WIDTHS } from "../../constants/appData";
import { pagePaths } from "../../constants/seoData";

const dimensions = [
  ["width", "Πλάτος", "205", WIDTHS, "mm"],
  ["aspect", "Προφίλ", "55", ASPECTS, "%"],
  ["rim", "Ζάντα", "16", RIMS, "ίντσες"],
];

export default function TireFinder({ search, setSearch, onSearch }) {
  return (
    <form className="shop-search" method="get" action={pagePaths.products} onSubmit={onSearch}>
      {dimensions.map(([key, label, example, values, unit]) => (
        <label className="shop-field" key={key}>
          <span>{label} <small>{unit}</small></span>
          <select name={key} value={search[key]} onChange={(event) => setSearch({ ...search, [key]: event.target.value })}>
            <option value="">π.χ. {key === "rim" ? "R" : ""}{example}</option>
            {values.map((value) => <option key={value} value={value}>{key === "rim" ? `R${value}` : value}</option>)}
          </select>
        </label>
      ))}
      <button className="shop-button shop-button-primary" type="submit">Αναζήτηση</button>
    </form>
  );
}
