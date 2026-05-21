function RentalFacts({ rental }) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          <span className="text-gray-500">Property type</span>
          <span className="font-medium text-gray-900">{rental.propertyType}</span>
          <span className="text-gray-500">Parking</span>
          <span className="font-medium text-gray-900">{rental.parkingSpaces}</span>
          <span className="text-gray-500">Bedrooms</span>
          <span className="font-medium text-gray-900">{rental.bedrooms}</span>
          <span className="text-gray-500">Bathrooms</span>
          <span className="font-medium text-gray-900">{rental.bathrooms}</span>
          <span className="text-gray-500">Amenities</span>
          <span className="font-medium text-gray-900">{rental.amenities}</span>
        </div>
      </div>
      <div className="rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          <span className="text-gray-500">Street</span>
          <span className="font-medium text-gray-900">{rental.streetAddress}</span>
          <span className="text-gray-500">Locality</span>
          <span className="font-medium text-gray-900">{rental.locality}</span>
          <span className="text-gray-500">Agency</span>
          <span className="font-medium text-gray-900">{rental.agencyName}</span>
          <span className="text-gray-500">Weekly rent</span>
          <span className="font-medium text-gray-900">${rental.rent}/week</span>
          <span className="text-gray-500">Postcode</span>
          <span className="font-medium text-gray-900">{rental.postcode}</span>
        </div>
      </div>
    </div>
  );
}
export default RentalFacts;

