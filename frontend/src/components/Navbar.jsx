import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="container nav-content">
        <Link to="/" className="brand">
          ✈ AirBooking
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <NavLink to="/" end className="nav-link">
                Search Flights
              </NavLink>
              <NavLink to="/my-trips" className="nav-link">
                My Trips
              </NavLink>
              {user.is_staff && (
                <NavLink to="/admin" className="nav-link">
                  Admin Dashboard
                </NavLink>
              )}
              <span className="user-badge">
                {user.username} {user.is_staff ? "(Admin)" : ""}
              </span>
              <button onClick={handleLogout} className="btn btn-outline btn-sm">
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Login
              </NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}