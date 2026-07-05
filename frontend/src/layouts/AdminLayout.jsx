import { NavLink, Outlet } from "react-router-dom";

const NAV = [
  { to: "/products", label: "Products", glyph: "01" },
  { to: "/categories", label: "Categories", glyph: "02" },
  { to: "/vendors", label: "Vendors", glyph: "03" },
  { to: "/orders", label: "Orders", glyph: "04" },
  { to: "/returns", label: "Returns", glyph: "05" },
  { to: "/reviews", label: "Reviews", glyph: "06" },
  { to: "/coupons", label: "Coupons", glyph: "07" },
];

const AdminLayout = () => {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="mx-auto flex max-w-350 w-full items-start">
        <aside className="sticky top-0 h-screen w-56 shrink-0 flex flex-col justify-between bg-gray-900 text-white z-20">
          <div>
            <div className="border-b border-white/10 px-5 py-5">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">
                Ledger
              </p>
              <p className="text-sm font-semibold mt-0.5">Storefront admin</p>
            </div>
            <nav className="px-2 py-3">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={`/admin/${item.to}`}
                  className={({ isActive }) =>
                    `mb-0.5 flex items-center gap-3 rounded px-3 py-2 text-sm transition-colors ${
                      isActive
                        ? "bg-white/10 text-white font-medium"
                        : "text-white/60 hover:bg-white/5 hover:text-white"
                    }`
                  }
                >
                  <span className="font-mono text-[11px] text-white/40">{item.glyph}</span>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="border-t border-white/10 px-5 py-4 text-[11px] text-white/40">
            Every change here writes straight to production.
          </div>
        </aside>

        {/* Content Area */}
        <main className="min-h-screen flex-1 px-8 py-7 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;