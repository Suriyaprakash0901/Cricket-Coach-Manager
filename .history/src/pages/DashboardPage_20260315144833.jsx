export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-6">
      <section className="cricket-gradient-border rounded-2xl p-6 shadow-lg shadow-black/40">
        <h1 className="text-2xl font-bold text-cricket-gold">Welcome, Coach</h1>
        <p className="mt-2 text-sm text-gray-200">
          Manage your squad, plan playing XIs, and track batting and bowling
          performance — all in the browser with an in-memory SQLite database
          that persists to local storage.
        </p>
      </section>
    </div>
  )
}
