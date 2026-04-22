const OFFERS = [
  "A wide range of properties to choose from",
  "Verified listings to ensure legitimacy",
  "Advanced search filters to find exactly what you need",
  "Easy application process to apply for a rental",
  "Create an account to rate your rentals",
  "View your rated rentals to help others find the best places to live",
];

function AboutOffers() {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-semibold text-gray-900">What we offer</h2>
      <p className="mt-2 text-sm text-gray-600">
        Everything you need to search confidently and act quickly when you find
        the right place.
      </p>
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {OFFERS.map((text) => (
          <li
            key={text}
            className="flex gap-3 rounded-xl border border-gray-100 bg-gray-50/80 px-4 py-3 text-sm text-gray-800"
          >
            <span
              className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white"
              aria-hidden
            >
              ✓
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default AboutOffers;