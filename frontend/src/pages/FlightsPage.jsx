import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function FlightsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search filters
  const [filters, setFilters] = useState({
    airport: "",
    date: "",
    available: true,
    min_seats: "",
  });

  // Live status map: { [flightId]: { source, live_status, ... } }
  const [liveStatuses, setLiveStatuses] = useState({});
  const [checkingLiveId, setCheckingLiveId] = useState(null);

  // Booking modal state
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    passenger_name: "",
    passenger_email: "",
    seats: 1,
    card_number: "4242 •••• •••• 4242",
    simulate_failure: false,
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const fetchFlights = async (activeFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (activeFilters.airport.trim()) params.airport = activeFilters.airport.trim();
      if (activeFilters.date) params.date = activeFilters.date;
      if (activeFilters.available) params.available = "true";
      if (activeFilters.min_seats) params.min_seats = activeFilters.min_seats;

      const res = await api.get("/flights/search/", { params });
      setFlights(res.data);
    } catch (err) {
      setError("Failed to load flights. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlights();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchFlights(filters);
  };

  const handleReset = () => {
    const reset = { airport: "", date: "", available: true, min_seats: "" };
    setFilters(reset);
    fetchFlights(reset);
  };

  const checkLiveStatus = async (flightId) => {
    setCheckingLiveId(flightId);
    try {
      const res = await api.get(`/flights/${flightId}/live-status/`);
      setLiveStatuses((prev) => ({ ...prev, [flightId]: res.data }));
    } catch {
      setLiveStatuses((prev) => ({
        ...prev,
        [flightId]: { source: "Tracker", live_status: "Unavailable" },
      }));
    } finally {
      setCheckingLiveId(null);
    }
  };

  const openBookingModal = (flight) => {
    setSelectedFlight(flight);
    setConfirmedBooking(null);
    setBookingError("");
    setBookingForm({
      passenger_name:
        `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
        user?.username ||
        "",
      passenger_email: user?.email || "",
      seats: 1,
      card_number: "4242 •••• •••• 4242",
      simulate_failure: false,
    });
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingError("");
    setBookingLoading(true);

    try {
      const res = await api.post("/bookings/", {
        flight_id: selectedFlight.id,
        passenger_name: bookingForm.passenger_name,
        passenger_email: bookingForm.passenger_email,
        seats: Number(bookingForm.seats),
        simulate_failure: bookingForm.simulate_failure,
      });

      setConfirmedBooking(res.data.booking);
      fetchFlights(filters);
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === "object") {
        const msg = Object.values(data).flat().join(" ");
        setBookingError(msg || "Booking failed.");
      } else {
        setBookingError("Booking failed. Please try again.");
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const formatDateTime = (iso) => new Date(iso).toLocaleString();

  return (
    <div className="container page-content">
      <div className="page-header">
        <div>
          <h1>Search & Book Flights</h1>
          <p className="subtitle">Find available flights and check real-time flight status</p>
        </div>
      </div>

      {/* Search & Filter Form */}
      <form onSubmit={handleSearch} className="card search-bar">
        <div className="search-grid">
          <div className="form-group">
            <label>Airport / City</label>
            <input
              type="text"
              placeholder="e.g., COK, DXB, DEL"
              value={filters.airport}
              onChange={(e) => setFilters({ ...filters, airport: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Departure Date</label>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Min Seats</label>
            <input
              type="number"
              min="1"
              placeholder="1"
              value={filters.min_seats}
              onChange={(e) => setFilters({ ...filters, min_seats: e.target.value })}
            />
          </div>

          <div className="form-group checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={filters.available}
                onChange={(e) => setFilters({ ...filters, available: e.target.checked })}
              />
              Available seats only
            </label>
          </div>
        </div>

        <div className="search-actions">
          <button type="submit" className="btn btn-primary">
            Search Flights
          </button>
          <button type="button" onClick={handleReset} className="btn btn-outline">
            Reset
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Flights List */}
      {loading ? (
        <div className="loading-screen">Loading flights...</div>
      ) : flights.length === 0 ? (
        <div className="card empty-state">
          <h3>No flights found</h3>
          <p className="subtitle">Try changing filters or ask an admin to add flights.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {flights.map((flight) => {
            const live = liveStatuses[flight.id];
            const isDisabled =
              flight.available_seats === 0 || flight.status === "cancelled";

            return (
              <div key={flight.id} className="card flight-card">
                <div className="flight-card-top">
                  <div>
                    <span className="flight-num">{flight.flight_number}</span>
                    <span className="airline-name"> • {flight.airline}</span>
                  </div>
                  <span className={`badge badge-${flight.status}`}>
                    {flight.status_display || flight.status}
                  </span>
                </div>

                <div className="route-row">
                  <strong>{flight.origin}</strong>
                  <span className="route-arrow">✈ ──▶</span>
                  <strong>{flight.destination}</strong>
                </div>

                <div className="flight-meta">
                  <div>
                    <small>Departure</small>
                    <p>{formatDateTime(flight.departure_time)}</p>
                  </div>
                  <div>
                    <small>Arrival</small>
                    <p>{formatDateTime(flight.arrival_time)}</p>
                  </div>
                </div>

                <div className="flight-footer">
                  <div>
                    <div className="price">₹{Number(flight.price).toLocaleString()}</div>
                    <small className="seats-info">
                      {flight.available_seats} / {flight.total_seats} seats left
                    </small>
                  </div>

                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => checkLiveStatus(flight.id)}
                      disabled={checkingLiveId === flight.id}
                    >
                      {checkingLiveId === flight.id ? "Checking..." : "Live Status"}
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openBookingModal(flight)}
                      disabled={isDisabled}
                    >
                      {isDisabled ? "Unavailable" : "Book Now"}
                    </button>
                  </div>
                </div>

                {live && (
                  <div className="live-status-box">
                    <strong>Live ({live.source}):</strong> {live.live_status}
                    {live.altitude ? ` • Alt: ${live.altitude}m` : ""}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Booking & Simulated Payment Modal */}
      {selectedFlight && (
        <div className="modal-backdrop" onClick={() => setSelectedFlight(null)}>
          <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {confirmedBooking
                  ? "Booking Confirmed!"
                  : `Book ${selectedFlight.flight_number} (${selectedFlight.origin} → ${selectedFlight.destination})`}
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedFlight(null)}
              >
                ✕
              </button>
            </div>

            {confirmedBooking ? (
              <div className="confirmation-box">
                <div className="alert alert-success">
                  Payment successful & seats reserved!
                </div>
                <p>
                  <strong>Booking Reference:</strong>{" "}
                  <span className="ref-code">{confirmedBooking.booking_reference}</span>
                </p>
                <p>
                  <strong>Passenger:</strong> {confirmedBooking.passenger_name}
                </p>
                <p>
                  <strong>Seats:</strong> {confirmedBooking.seats}
                </p>
                <p>
                  <strong>Total Paid:</strong> ₹
                  {Number(confirmedBooking.total_price).toLocaleString()}
                </p>
                <p>
                  <strong>Payment Status:</strong>{" "}
                  <span className={`badge badge-${confirmedBooking.payment_status}`}>
                    {confirmedBooking.payment_status}
                  </span>
                </p>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate("/my-trips")}
                  >
                    Go to My Trips
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setSelectedFlight(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="form">
                {bookingError && <div className="alert alert-error">{bookingError}</div>}

                <div className="form-group">
                  <label>Passenger Name *</label>
                  <input
                    type="text"
                    required
                    value={bookingForm.passenger_name}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, passenger_name: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Passenger Email *</label>
                  <input
                    type="email"
                    required
                    value={bookingForm.passenger_email}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, passenger_email: e.target.value })
                    }
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Seats (Max {selectedFlight.available_seats}) *</label>
                    <input
                      type="number"
                      min="1"
                      max={selectedFlight.available_seats}
                      required
                      value={bookingForm.seats}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, seats: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Total Amount</label>
                    <input
                      type="text"
                      readOnly
                      value={`₹${(
                        Number(selectedFlight.price) * Number(bookingForm.seats || 1)
                      ).toLocaleString()}`}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Simulated Payment Card</label>
                  <input
                    type="text"
                    value={bookingForm.card_number}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, card_number: e.target.value })
                    }
                    required
                  />
                </div>

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={bookingForm.simulate_failure}
                    onChange={(e) =>
                      setBookingForm({
                        ...bookingForm,
                        simulate_failure: e.target.checked,
                      })
                    }
                  />
                  Simulate payment failure (for testing)
                </label>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={bookingLoading}
                >
                  {bookingLoading ? "Processing Payment..." : "Pay & Confirm Booking"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}