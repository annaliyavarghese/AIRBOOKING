import { useEffect, useState } from "react";
import api from "../api/axios";

const emptyFlight = {
  flight_number: "",
  airline: "",
  origin: "",
  destination: "",
  departure_time: "",
  arrival_time: "",
  price: "",
  total_seats: 100,
  available_seats: 100,
  status: "on_time",
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Flight create/edit form
  const [flightForm, setFlightForm] = useState(emptyFlight);
  const [editingFlightId, setEditingFlightId] = useState(null);
  const [savingFlight, setSavingFlight] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, pendingRes, usersRes, flightsRes] = await Promise.all([
        api.get("/admin/stats/"),
        api.get("/admin/users/pending/"),
        api.get("/admin/users/"),
        api.get("/admin/flights/"),
      ]);
      setStats(statsRes.data);
      setPendingUsers(pendingRes.data);
      setAllUsers(usersRes.data);
      setFlights(flightsRes.data);
    } catch {
      setError("Failed to load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleUserAction = async (userId, action) => {
    setMessage("");
    setError("");
    try {
      const res = await api.post(`/admin/users/${userId}/approve/`, { action });
      setMessage(res.data.message);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || "User action failed.");
    }
  };

  const handleFlightSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setSavingFlight(true);

    try {
      const payload = {
        ...flightForm,
        price: Number(flightForm.price),
        total_seats: Number(flightForm.total_seats),
        available_seats: Number(flightForm.available_seats),
      };

      if (editingFlightId) {
        await api.put(`/admin/flights/${editingFlightId}/`, payload);
        setMessage(`Flight ${payload.flight_number} updated.`);
      } else {
        await api.post("/admin/flights/", payload);
        setMessage(`Flight ${payload.flight_number} created.`);
      }

      setFlightForm(emptyFlight);
      setEditingFlightId(null);
      await loadDashboard();
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === "object") {
        setError(Object.values(data).flat().join(" "));
      } else {
        setError("Could not save flight.");
      }
    } finally {
      setSavingFlight(false);
    }
  };

  const startEditFlight = (flight) => {
    setEditingFlightId(flight.id);
    setFlightForm({
      flight_number: flight.flight_number,
      airline: flight.airline,
      origin: flight.origin,
      destination: flight.destination,
      departure_time: flight.departure_time?.slice(0, 16) || "",
      arrival_time: flight.arrival_time?.slice(0, 16) || "",
      price: flight.price,
      total_seats: flight.total_seats,
      available_seats: flight.available_seats,
      status: flight.status,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStatusChange = async (flightId, newStatus) => {
    setMessage("");
    setError("");
    try {
      const res = await api.put(`/admin/flights/${flightId}/status/`, {
        status: newStatus,
      });
      setMessage(res.data.message);
      await loadDashboard();
    } catch {
      setError("Failed to update flight status.");
    }
  };

  if (loading) {
    return <div className="loading-screen">Loading admin dashboard...</div>;
  }

  return (
    <div className="container page-content">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="subtitle">Manage user approvals, flights, and booking statistics</p>
        </div>
        <button onClick={loadDashboard} className="btn btn-outline btn-sm">
          Refresh Data
        </button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Booking Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="card stat-card">
            <small>Total Users</small>
            <h2>{stats.total_users}</h2>
          </div>
          <div className="card stat-card">
            <small>Pending Approvals</small>
            <h2>{stats.pending_users}</h2>
          </div>
          <div className="card stat-card">
            <small>Total Flights</small>
            <h2>{stats.total_flights}</h2>
          </div>
          <div className="card stat-card">
            <small>Confirmed Bookings</small>
            <h2>{stats.confirmed_bookings}</h2>
          </div>
          <div className="card stat-card">
            <small>Total Revenue</small>
            <h2>₹{Number(stats.total_revenue).toLocaleString()}</h2>
          </div>
        </div>
      )}

      {/* Pending User Approvals */}
      <section className="card admin-section">
        <h2>Pending User Registrations ({pendingUsers.length})</h2>
        {pendingUsers.length === 0 ? (
          <p className="subtitle" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
            No pending user approvals.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((u) => (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>{u.email}</td>
                    <td>{`${u.first_name} ${u.last_name}`.trim() || "-"}</td>
                    <td>
                      <span className={`badge badge-${u.approval_status}`}>
                        {u.approval_status}
                      </span>
                    </td>
                    <td className="card-actions">
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleUserAction(u.id, "approve")}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleUserAction(u.id, "reject")}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Flight */}
      <section className="card admin-section">
        <h2>{editingFlightId ? "Edit Flight Details" : "Add New Flight"}</h2>
        <form onSubmit={handleFlightSubmit} className="form" style={{ marginTop: "1rem" }}>
          <div className="search-grid">
            <div className="form-group">
              <label>Flight Number *</label>
              <input
                type="text"
                placeholder="e.g. AI202"
                required
                value={flightForm.flight_number}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, flight_number: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Airline *</label>
              <input
                type="text"
                placeholder="e.g. Air India"
                required
                value={flightForm.airline}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, airline: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Origin *</label>
              <input
                type="text"
                placeholder="e.g. COK"
                required
                value={flightForm.origin}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, origin: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Destination *</label>
              <input
                type="text"
                placeholder="e.g. DXB"
                required
                value={flightForm.destination}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, destination: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Departure Time *</label>
              <input
                type="datetime-local"
                required
                value={flightForm.departure_time}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, departure_time: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Arrival Time *</label>
              <input
                type="datetime-local"
                required
                value={flightForm.arrival_time}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, arrival_time: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Price (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={flightForm.price}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, price: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Total Seats *</label>
              <input
                type="number"
                min="1"
                required
                value={flightForm.total_seats}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, total_seats: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Available Seats *</label>
              <input
                type="number"
                min="0"
                required
                value={flightForm.available_seats}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, available_seats: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Status</label>
              <select
                value={flightForm.status}
                onChange={(e) =>
                  setFlightForm({ ...flightForm, status: e.target.value })
                }
              >
                <option value="on_time">On-time</option>
                <option value="delayed">Delayed</option>
                <option value="cancelled">Cancelled</option>
                <option value="landed">Landed</option>
              </select>
            </div>
          </div>

          <div className="search-actions">
            <button type="submit" className="btn btn-primary" disabled={savingFlight}>
              {savingFlight
                ? "Saving..."
                : editingFlightId
                ? "Update Flight"
                : "Create Flight"}
            </button>
            {editingFlightId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setEditingFlightId(null);
                  setFlightForm(emptyFlight);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Flight Management Table */}
      <section className="card admin-section">
        <h2>Manage Flights ({flights.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Flight</th>
                <th>Route</th>
                <th>Departure</th>
                <th>Price</th>
                <th>Seats</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {flights.map((f) => (
                <tr key={f.id}>
                  <td>
                    <strong>{f.flight_number}</strong>
                    <br />
                    <small>{f.airline}</small>
                  </td>
                  <td>
                    {f.origin} → {f.destination}
                  </td>
                  <td>{new Date(f.departure_time).toLocaleString()}</td>
                  <td>₹{Number(f.price).toLocaleString()}</td>
                  <td>
                    {f.available_seats}/{f.total_seats}
                  </td>
                  <td>
                    <select
                      value={f.status}
                      onChange={(e) => handleStatusChange(f.id, e.target.value)}
                    >
                      <option value="on_time">On-time</option>
                      <option value="delayed">Delayed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="landed">Landed</option>
                    </select>
                  </td>
                  <td>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => startEditFlight(f)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* All Users Account Management */}
      <section className="card admin-section">
        <h2>All Users ({allUsers.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Approval Status</th>
              </tr>
            </thead>
            <tbody>
              {allUsers.map((u) => (
                <tr key={u.id}>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>{u.is_staff ? "Admin" : "User"}</td>
                  <td>
                    <span className={`badge badge-${u.approval_status}`}>
                      {u.approval_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}