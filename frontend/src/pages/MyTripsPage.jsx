import { useEffect, useState } from "react";
import api from "../api/axios";

export default function MyTripsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveStatusMap, setLiveStatusMap] = useState({});
  const [busyId, setBusyId] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/bookings/");
      setBookings(res.data);
    } catch {
      setError("Could not load your trips.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const refreshLiveStatus = async (flightId) => {
    setBusyId(`live-${flightId}`);
    try {
      const res = await api.get(`/flights/${flightId}/live-status/`);
      setLiveStatusMap((prev) => ({ ...prev, [flightId]: res.data }));
    } catch {
      setLiveStatusMap((prev) => ({
        ...prev,
        [flightId]: { source: "Tracker", live_status: "Unable to fetch" },
      }));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setBusyId(`cancel-${bookingId}`);
    try {
      await api.post(`/bookings/${bookingId}/cancel/`);
      await fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error || "Could not cancel booking.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container page-content">
      <div className="page-header">
        <div>
          <h1>My Trips</h1>
          <p className="subtitle">View your bookings and track real-time flight updates</p>
        </div>
        <button onClick={fetchBookings} className="btn btn-outline btn-sm">
          Refresh Trips
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-screen">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="card empty-state">
          <h3>No trips booked yet</h3>
          <p className="subtitle">Search for a flight to create your first booking.</p>
        </div>
      ) : (
        <div className="trips-list">
          {bookings.map((b) => {
            const f = b.flight_details;
            const live = liveStatusMap[b.flight];

            return (
              <div key={b.id} className="card trip-card">
                <div className="flight-card-top">
                  <div>
                    <span className="ref-code">{b.booking_reference}</span>
                    <span className="airline-name">
                      {" "}
                      • Booked {new Date(b.booked_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="badge-group">
                    <span className={`badge badge-${b.booking_status}`}>
                      {b.booking_status}
                    </span>
                    <span className={`badge badge-${b.payment_status}`}>
                      Payment: {b.payment_status}
                    </span>
                  </div>
                </div>

                {f && (
                  <>
                    <div className="route-row">
                      <strong>
                        {f.flight_number} ({f.airline})
                      </strong>
                      <span>
                        {f.origin} ✈ {f.destination}
                      </span>
                      <span className={`badge badge-${f.status}`}>
                        Flight: {f.status_display || f.status}
                      </span>
                    </div>

                    <div className="flight-meta">
                      <div>
                        <small>Departure</small>
                        <p>{new Date(f.departure_time).toLocaleString()}</p>
                      </div>
                      <div>
                        <small>Passenger</small>
                        <p>
                          {b.passenger_name} ({b.seats} seat{b.seats > 1 ? "s" : ""})
                        </p>
                      </div>
                      <div>
                        <small>Total Paid</small>
                        <p>₹{Number(b.total_price).toLocaleString()}</p>
                      </div>
                    </div>
                  </>
                )}

                {live && (
                  <div className="live-status-box">
                    <strong>Live Status ({live.source}):</strong> {live.live_status}
                  </div>
                )}

                <div className="card-actions" style={{ marginTop: "0.75rem" }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => refreshLiveStatus(b.flight)}
                    disabled={busyId === `live-${b.flight}`}
                  >
                    {busyId === `live-${b.flight}`
                      ? "Tracking..."
                      : "Track Live Flight Status"}
                  </button>

                  {b.booking_status === "confirmed" && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleCancel(b.id)}
                      disabled={busyId === `cancel-${b.id}`}
                    >
                      {busyId === `cancel-${b.id}` ? "Cancelling..." : "Cancel Booking"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}