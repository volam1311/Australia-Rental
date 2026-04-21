import { useNavigate } from "react-router-dom";

function Instruction() {
  const navigate = useNavigate();

  const steps = [
    {
      title: "Search Properties",
      description:
        "Browse thousands of rental listings with our advanced search filters",
    },
    {
      title: "Apply For Rental",
      description:
        "Apply for a rental to start your new rental journey",
    },
    {
      title: "Create Account",
      description:
        "Create an account to rate your rentals",
    },
    {
      title: "Rate Your Rentals",
      description:
        "Rate your rentals to help others find the best places to live",
    },
  ];

  return (
    <section className="bg-gray-50 py-14">
      <div className="mx-auto max-w-4xl px-6">
        <h2 className="text-center text-3xl font-semibold text-gray-900">
          How It Works
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Finding your perfect rental home is simple and straightforward
        </p>

        <div className="mt-10 rounded-2xl border border-gray-100 bg-white p-8 shadow-md">
          <div className="flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <span className="text-2xl">🔍</span>
            </div>
          </div>

          <ol className="mt-8 space-y-6">
            {steps.map((s, idx) => (
              <li key={s.title} className="flex gap-4">
                <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                  {idx + 1}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{s.title}</p>
                  <p className="mt-1 text-sm text-gray-600">{s.description}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:gap-6">
            <button
              type="button"
              onClick={() => navigate("/search-rentals")}
              className="flex-1 rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Start Searching
            </button>
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="flex-1 rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Create Account
            </button>
          </div>
     
        </div>
      </div>
    </section>
  );
}

export default Instruction;