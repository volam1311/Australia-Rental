function SearchFilters({
  states,
  propertyTypes,
  loadingMeta,
  filters,
  updateFilter,
  togglePropertyType,
}) {
  const sortByOptions = [
    { label: "Default (ID)", value: "id" },
    { label: "Title", value: "title" },
    { label: "Rent", value: "rent" },
    { label: "Property Type", value: "propertyType" },
    { label: "Latitude", value: "latitude" },
    { label: "Longitude", value: "longitude" },
    { label: "Postcode", value: "postcode" },
    { label: "State", value: "state" },
    { label: "Suburb", value: "suburb" },
    { label: "Bathrooms", value: "bathrooms" },
    { label: "Bedrooms", value: "bedrooms" },
    { label: "Parking Spaces", value: "parkingSpaces" },
    { label: "Average Rating", value: "averageRating" },
    { label: "Number of Ratings", value: "numRatings" },
  ];

  return (
    <section className="mt-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Title</span>
          <input
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={filters.title}
            onChange={(e) => updateFilter("title", e.target.value)}
            placeholder="e.g. studio (filters current page)"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">State</span>
          <select
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={filters.state}
            onChange={(e) => updateFilter("state", e.target.value)}
            disabled={loadingMeta}
          >
            <option value="">Any</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">Postcode</span>
          <input
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            inputMode="numeric"
            value={filters.postcode}
            onChange={(e) => updateFilter("postcode", e.target.value)}
            placeholder="e.g. 4000"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">Suburb</span>
          <input
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={filters.suburb}
            onChange={(e) => updateFilter("suburb", e.target.value)}
            placeholder="e.g. Auburn"
          />
        </label>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-700">Property types</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {propertyTypes.map((pt) => {
              const active = filters.propertyTypes.includes(pt);
              return (
                <button
                  key={pt}
                  type="button"
                  onClick={() => togglePropertyType(pt)}
                  className={[
                    "rounded-full border px-3 py-1 text-xs",
                    active
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                  ].join(" ")}
                >
                  {pt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Min rent</span>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              inputMode="numeric"
              value={filters.minimumRent}
              onChange={(e) => updateFilter("minimumRent", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Max rent</span>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              inputMode="numeric"
              value={filters.maximumRent}
              onChange={(e) => updateFilter("maximumRent", e.target.value)}
            />
          </label>
        </div>
      </div>

      <details className="mt-5">
        <summary className="cursor-pointer text-sm font-medium text-gray-800">
          Advanced filters
        </summary>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Min beds</span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="numeric"
                value={filters.minimumBedrooms}
                onChange={(e) => updateFilter("minimumBedrooms", e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Max beds</span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="numeric"
                value={filters.maximumBedrooms}
                onChange={(e) => updateFilter("maximumBedrooms", e.target.value)}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                Min baths
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="numeric"
                value={filters.minimumBathrooms}
                onChange={(e) => updateFilter("minimumBathrooms", e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                Max baths
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="numeric"
                value={filters.maximumBathrooms}
                onChange={(e) => updateFilter("maximumBathrooms", e.target.value)}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                Min parking
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="numeric"
                value={filters.minimumParking}
                onChange={(e) => updateFilter("minimumParking", e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                Max parking
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="numeric"
                value={filters.maximumParking}
                onChange={(e) => updateFilter("maximumParking", e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                Min rating
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="decimal"
                value={filters.minimumRating}
                onChange={(e) => updateFilter("minimumRating", e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                Max rating
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                inputMode="decimal"
                value={filters.maximumRating}
                onChange={(e) => updateFilter("maximumRating", e.target.value)}
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Sort by</span>
            <select
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              value={filters.sortBy}
              onChange={(e) => updateFilter("sortBy", e.target.value)}
            >
              {sortByOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Sort order</span>
            <select
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              value={filters.sortOrder}
              onChange={(e) => updateFilter("sortOrder", e.target.value)}
            >
              <option value="asc">Low to High</option>
              <option value="desc">High to Low</option>
            </select>
          </label>
        </div>
      </details>
    </section>
  );
}

export default SearchFilters;