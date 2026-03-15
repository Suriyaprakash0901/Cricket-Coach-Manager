import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/squad', label: 'Squad', icon: '👥' },
  { to: '/matches', label: 'Matches', icon: '🏏' },
  { to: '/dashboards', label: 'Dashboards', icon: '📊' },
]

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-pitch">
      <aside className="w-56 shrink-0 border-r border-cricket-green/40 bg-[#0a180a]/90">
        <div className="flex h-full flex-col p-3">
          <div className="mb-6 flex items-center gap-2 px-2 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cricket-gold to-cricket-green text-sm font-black text-black">
              CC
            </div>
            <span className="text-sm font-semibold text-white">
              Cricket Coach Manager
            </span>
          </div>
          <nav className="flex-1 flex flex-col gap-1">
            {navItems.map(({ to, label, icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-cricket-gold text-black'
                      : 'text-gray-300 hover:bg-cricket-green/20 hover:text-white'
                  }`
                }
              >
                <span className="text-lg" aria-hidden>
                  {icon}
                </span>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto pt-4 border-t border-cricket-green/20">
            <button
              onClick={async () => {
                try {
                  const { exportDatabaseFile } = await import('../db/database.js')
                  exportDatabaseFile()
                } catch (e) {
                  alert('Export failed: ' + e.message)
                }
              }}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-cricket-green/60 px-4 py-3 text-sm font-semibold text-gray-200 hover:bg-cricket-green/30 hover:text-white transition-all group shadow-sm"
              title="Download cricket_coach.db (full data backup)"
            >
              <span className="text-xl" aria-hidden>💾</span>
              Export DB
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto bg-gradient-to-b from-[#0f1f0f] to-black/90">
        <Outlet />
      </main>
    </div>
  )
}
