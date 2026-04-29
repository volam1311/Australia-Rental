function RentalHeader({ rental, ratingSummary }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{rental.title}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {rental.suburb}, {rental.state} {rental.postcode}
        </p>
      </div>
      <div className="text-right">
        <p className="text-lg font-semibold text-gray-900">${rental.rent}/week</p>
        <p className="mt-1 text-sm text-gray-600">Avg rating: {ratingSummary}</p>
      </div>
    </div>
  );
}

export default RentalHeader;