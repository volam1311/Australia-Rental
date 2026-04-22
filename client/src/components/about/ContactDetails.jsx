function ContactDetails() {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-center text-lg font-semibold text-gray-900">
        Contact us
      </h2>
      <p className="mt-2 text-center text-sm text-gray-600">
        Questions, feedback, or partnership ideas — we&apos;d love to hear from
        you.
      </p>

      <dl className="mx-auto mt-6 max-w-md space-y-4 text-sm">
        <div className="flex flex-col gap-1 rounded-xl bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <dt className="font-medium text-gray-500">Email</dt>
          <dd>
            <a
              className="font-medium text-blue-600 hover:underline"
              href="mailto:vophuclam1311@gmail.com"
            >
              vophuclam1311@gmail.com
            </a>
          </dd>
        </div>

        <div className="flex flex-col gap-1 rounded-xl bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <dt className="font-medium text-gray-500">Phone</dt>
          <dd>
            <a
              className="font-medium text-blue-600 hover:underline"
              href="tel:+61426595167"
            >
              0426 595 167
            </a>
          </dd>
        </div>

        <div className="flex flex-col gap-1 rounded-xl bg-gray-50 px-4 py-3">
          <dt className="font-medium text-gray-500">Address</dt>
          <dd className="text-gray-800">
            2 George Street, Brisbane City QLD, Australia
          </dd>
        </div>
      </dl>
    </section>
  );
}
export default ContactDetails;