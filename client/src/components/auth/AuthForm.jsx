export default function AuthForm({
  title,
  subtitle,
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  submitLabel,
  loadingLabel,
  loading,
  error,
  passwordAutoComplete,
  passwordHint,
  passwordMinLength,
  confirmPassword,
  onConfirmPasswordChange,
  successMessage,
}) {
  const showConfirm =
    typeof confirmPassword === "string" && typeof onConfirmPasswordChange === "function";

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="mt-2 text-sm text-gray-600">{subtitle}</p>

      {successMessage ? (
        <p className="mt-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          {successMessage}
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Email</span>
          <input
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            required
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">Password</span>
          <input
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            type="password"
            autoComplete={passwordAutoComplete}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            required
            minLength={passwordMinLength}
          />
          {passwordHint ? (
            <p className="mt-1 text-xs text-gray-500">{passwordHint}</p>
          ) : null}
        </label>

        {showConfirm ? (
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Confirm password</span>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => onConfirmPasswordChange(e.target.value)}
              required
              minLength={passwordMinLength}
            />
          </label>
        ) : null}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? loadingLabel : submitLabel}
        </button>
      </form>
    </main>
  );
}

