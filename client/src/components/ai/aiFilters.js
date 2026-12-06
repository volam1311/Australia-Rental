// Helpers for turning POST /ai/search (or /ai/parse-search) `filters` into SearchRentals filter state.

const STRING_KEYS = [
  "suburb",
  "state",
  "postcode",
  "minimumRent",
  "maximumRent",
  "minimumBedrooms",
  "maximumBedrooms",
  "minimumBathrooms",
  "maximumBathrooms",
  "minimumParking",
  "maximumParking",
  "minimumRating",
  "maximumRating",
];

/**
 * Builds a full filter state: every field the AI did not return goes back to `defaults`.
 * Values become strings because the filter inputs are controlled text inputs.
 */
export function mergeAiFilters(aiFilters, defaults) {
  const next = { ...defaults, propertyTypes: [...(defaults.propertyTypes || [])] };
  const f = aiFilters && typeof aiFilters === "object" ? aiFilters : {};

  for (const key of STRING_KEYS) {
    const v = f[key];
    if (v === undefined || v === null || v === "") continue;
    if (typeof v === "number" || typeof v === "string") next[key] = String(v);
  }
  if (Array.isArray(f.propertyTypes)) {
    next.propertyTypes = f.propertyTypes.filter((pt) => typeof pt === "string" && pt);
  }
  if (typeof f.sortBy === "string" && f.sortBy) {
    next.sortBy = f.sortBy;
    next.sortOrder = f.sortOrder === "desc" ? "desc" : "asc";
  }
  return next;
}

const LABELS = {
  suburb: (v) => `Suburb: ${v}`,
  state: (v) => `State: ${v}`,
  postcode: (v) => `Postcode: ${v}`,
  minimumRent: (v) => `Min rent: $${v}/wk`,
  maximumRent: (v) => `Max rent: $${v}/wk`,
  minimumBedrooms: (v) => `Min beds: ${v}`,
  maximumBedrooms: (v) => `Max beds: ${v}`,
  minimumBathrooms: (v) => `Min baths: ${v}`,
  maximumBathrooms: (v) => `Max baths: ${v}`,
  minimumParking: (v) => `Min parking: ${v}`,
  maximumParking: (v) => `Max parking: ${v}`,
  minimumRating: (v) => `Min rating: ${v}`,
  maximumRating: (v) => `Max rating: ${v}`,
};

/** Human-readable chip labels for the filters the AI returned. */
export function describeAiFilters(aiFilters) {
  const f = aiFilters && typeof aiFilters === "object" ? aiFilters : {};
  const chips = [];
  for (const key of STRING_KEYS) {
    const v = f[key];
    if (v === undefined || v === null || v === "") continue;
    chips.push(LABELS[key](v));
  }
  if (Array.isArray(f.propertyTypes)) {
    for (const pt of f.propertyTypes) chips.push(`Type: ${pt}`);
  }
  if (f.sortBy) {
    chips.push(`Sort: ${f.sortBy} (${f.sortOrder === "desc" ? "high to low" : "low to high"})`);
  }
  return chips;
}
