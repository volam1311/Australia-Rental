import { NavLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useCompareList } from "../ai/compareStore";

function NavBar() {
  const { isAuthed, logout } = useAuth();
  const compareCount = useCompareList().length;
  const linkClassName = ({ isActive }) =>
    [
      "text-white/95 text-sm font-medium hover:text-white transition-colors",
      isActive ? "underline underline-offset-8 decoration-2" : "no-underline",
    ].join(" ");

  return (
    <header className="bg-[#1f5eff]">
      <nav className="mx-auto flex h-14 items-center justify-between px-10">
        <NavLink
          to="/"
          className="text-white text-lg font-semibold tracking-wide"
        >
          Aussie Rentals
        </NavLink>
        <div className="flex items-center gap-6">
          <NavLink to="/" end className={linkClassName}>
            Home
          </NavLink>
          <NavLink to="/about" className={linkClassName}>
            About
          </NavLink>
          <NavLink to="/search-rentals" className={linkClassName}>
            Search Rentals
          </NavLink>
          <NavLink to="/compare" className={linkClassName}>
            Compare{compareCount > 0 ? ` (${compareCount})` : ""}
          </NavLink>
          {isAuthed ? (
            <>
              <NavLink to="/rated-rentals" className={linkClassName}>
                Rated Rentals
              </NavLink>
              <NavLink to="/favourites" className={linkClassName}>
                Favourites
              </NavLink>
              <button
                type="button"
                onClick={logout}
                className="text-white/95 text-sm font-medium hover:text-white transition-colors"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/register" className={linkClassName}>
                Register
              </NavLink>
              <NavLink to="/login" className={linkClassName}>
                Login
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default NavBar;

