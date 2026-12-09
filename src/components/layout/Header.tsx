import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Shop" },
  { to: "/category/clothing", label: "Clothing" },
  { to: "/category/home-living", label: "Home" },
  { to: "/contact", label: "Contact" },
];

export function Header() {
  const { count } = useCart();
  const { items: wishlist } = useWishlist();
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    setMenuOpen(false);
  };

  return (
    <header className="header">
      <div className="header__inner container">
        <button
          className="header__menu-btn"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className="header__burger" />
        </button>

        <Link to="/" className="header__brand" onClick={() => setMenuOpen(false)}>
          NOVARA
        </Link>

        <nav className="header__nav" aria-label="Primary">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) => `header__link ${isActive ? "is-active" : ""}`}
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <form className="header__search" onSubmit={submitSearch} role="search">
          <input
            type="search"
            placeholder="Search products"
            aria-label="Search products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <div className="header__actions">
          <Link to="/wishlist" className="header__icon-btn" aria-label={`Wishlist (${wishlist.length})`}>
            <HeartIcon />
            {wishlist.length > 0 && <span className="header__badge">{wishlist.length}</span>}
          </Link>
          <Link to="/cart" className="header__icon-btn" aria-label={`Cart (${count})`}>
            <BagIcon />
            {count > 0 && <span className="header__badge">{count}</span>}
          </Link>
          {isAuthenticated ? (
            <div className="header__account">
              <Link to="/account" className="header__icon-btn" aria-label="Account">
                <UserIcon />
              </Link>
              <button className="header__logout" onClick={logout} aria-label="Log out">
                Log out
              </button>
            </div>
          ) : (
            <Link to="/login" className="header__icon-btn" aria-label="Log in">
              <UserIcon />
            </Link>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu" role="dialog" aria-label="Mobile menu">
          <div className="mobile-menu__backdrop" onClick={() => setMenuOpen(false)} />
          <div className="mobile-menu__panel">
            <form className="mobile-menu__search" onSubmit={submitSearch}>
              <input
                type="search"
                placeholder="Search products"
                aria-label="Search products"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
            <nav className="mobile-menu__nav">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === "/"}
                  className={({ isActive }) => `mobile-menu__link ${isActive ? "is-active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {n.label}
                </NavLink>
              ))}
              <NavLink to="/wishlist" className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                Wishlist
              </NavLink>
              <NavLink to="/cart" className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                Cart
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink to="/account" className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                    Account
                  </NavLink>
                  {user?.role === "admin" && (
                    <NavLink to="/admin" className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                      Admin
                    </NavLink>
                  )}
                  <button
                    className="mobile-menu__link"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                  >
                    Log out
                  </button>
                </>
              ) : (
                <NavLink to="/login" className="mobile-menu__link" onClick={() => setMenuOpen(false)}>
                  Log in
                </NavLink>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}

function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function BagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
