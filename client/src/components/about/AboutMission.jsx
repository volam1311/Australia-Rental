function AboutMission() {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-semibold text-gray-900">Our mission</h2>
      <p className="mt-3 text-sm leading-relaxed text-gray-700">
        Aussie Rentals is a student project built for QUT&apos;s CAB230 (Web
        Computing) unit in 2026. It aims to make searching for your next front
        door simple: browse listings with flexible filters, view details on a
        map, and rate the places you have rented to help others.
      </p>
      <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
        Demo disclaimer: all listings, ratings and figures on this site are
        sample data for educational purposes only. This is not a real rental
        marketplace and no listing is available to rent.
      </p>
    </section>
  );
}

export default AboutMission;