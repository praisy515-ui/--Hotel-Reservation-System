import { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  Search,
  CalendarPlus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  Star,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FILTERS = {
  hotelName: '',
  roomType: '',
  minPrice: '',
  maxPrice: '',
  checkIn: '',
  checkOut: '',
  sortBy: 'price',
  order: 'asc',
};

export default function CustomerPortal() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [bookingRoom, setBookingRoom] = useState(null);
  const [guestName, setGuestName] = useState(user?.name || '');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [booking, setBooking] = useState(false);

  const loadData = useCallback(async (activeFilters = {}) => {
    setLoading(true);
    setError('');
    try {
      const [typesRes, roomsRes] = await Promise.all([
        api.getRoomTypes(),
        api.getRooms(activeFilters),
      ]);
      setRoomTypes(typesRes.data || []);
      setRooms(roomsRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData({});
  }, [loadData]);

  async function applyFilters(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.getRooms(filters);
      setRooms(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openBooking(room) {
    setBookingRoom(room);
    setGuestName(user?.name || '');
    setCheckIn(filters.checkIn || '');
    setCheckOut(filters.checkOut || '');
    setError('');
    setSuccess('');
  }

  async function handleBook(e) {
    e.preventDefault();
    if (!bookingRoom) return;
    setBooking(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.createReservation({
        guest_name: guestName.trim(),
        room_id: bookingRoom.id,
        check_in_date: checkIn,
        check_out_date: checkOut,
      });
      setSuccess(
        `Reservation #${res.data.id} confirmed for Room ${bookingRoom.room_number} at ${bookingRoom.hotel_name} (${checkIn} to ${checkOut}).`
      );
      setBookingRoom(null);
      await loadData(filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setBooking(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome, {user?.name || 'Guest'}</h2>
          <p>Search available rooms across all GrandStay hotels and book your stay online.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => loadData(filters)} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="notice-banner error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" className="notice-close" onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="notice-banner success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
          <button type="button" className="notice-close" onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="panel-card mb-24">
        <div className="panel-header">
          <h3>Find Your Room</h3>
          <span>Filter by hotel, type, price &amp; dates</span>
        </div>
        <div className="panel-body">
          <form onSubmit={applyFilters}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="c-hotel">Hotel Name</label>
                <input
                  id="c-hotel"
                  className="form-control"
                  placeholder="e.g. Sea Breeze"
                  value={filters.hotelName}
                  onChange={(e) => setFilters({ ...filters, hotelName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="c-type">Room Type</label>
                <select
                  id="c-type"
                  className="form-control"
                  value={filters.roomType}
                  onChange={(e) => setFilters({ ...filters, roomType: e.target.value })}
                >
                  <option value="">All types</option>
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.type_name}>
                      {rt.type_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="c-min">Min Price (Rs.)</label>
                <input
                  id="c-min"
                  type="number"
                  min="0"
                  className="form-control"
                  value={filters.minPrice}
                  onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="c-max">Max Price (Rs.)</label>
                <input
                  id="c-max"
                  type="number"
                  min="0"
                  className="form-control"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="c-checkin">Check-in</label>
                <input
                  id="c-checkin"
                  type="date"
                  className="form-control"
                  value={filters.checkIn}
                  onChange={(e) => setFilters({ ...filters, checkIn: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="c-checkout">Check-out</label>
                <input
                  id="c-checkout"
                  type="date"
                  className="form-control"
                  value={filters.checkOut}
                  onChange={(e) => setFilters({ ...filters, checkOut: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="c-sort">Sort By</label>
                <select
                  id="c-sort"
                  className="form-control"
                  value={filters.sortBy}
                  onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                >
                  <option value="price">Price</option>
                  <option value="rating">Hotel Rating</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="c-order">Order</label>
                <select
                  id="c-order"
                  className="form-control"
                  value={filters.order}
                  onChange={(e) => setFilters({ ...filters, order: e.target.value })}
                >
                  <option value="asc">Low to High</option>
                  <option value="desc">High to Low</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={loading}>
                <Search size={15} /> Search Rooms
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setFilters(EMPTY_FILTERS);
                  loadData({});
                }}
              >
                Reset
              </button>
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <div className="spinner-wrap">
          <Loader2 size={18} className="spin" /> Loading rooms…
        </div>
      ) : rooms.length === 0 ? (
        <div className="panel-card">
          <div className="empty-state">
            <div className="empty-state-icon">
              <BedDouble size={22} />
            </div>
            <h4>No rooms match your search</h4>
            <p>Try broadening your price range or choosing different dates.</p>
          </div>
        </div>
      ) : (
        <div className="room-cards-grid">
          {rooms.map((room) => (
            <article key={room.id} className="stat-card">
              <div className="stat-card-header">
                <div>
                  <div className="cell-strong" style={{ fontSize: '1.05rem' }}>
                    {room.hotel_name}
                  </div>
                  <div className="cell-muted">
                    {room.hotel_city} • Room {room.room_number}
                  </div>
                </div>
                <span className={`badge ${room.status}`}>{room.status}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)' }}>{room.room_type}</div>
                  <div className="cell-muted">{room.room_type_description}</div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 'auto',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-color)',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--navy-900)' }}>
                    Rs. {Number(room.price_per_night).toFixed(0)}
                    <span className="cell-muted" style={{ fontWeight: 500 }}> / night</span>
                  </div>
                  {room.hotel_rating != null && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
                      <Star size={13} fill="#c9a227" color="#c9a227" /> {room.hotel_rating}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={room.status === 'maintenance'}
                  onClick={() => openBooking(room)}
                >
                  <CalendarPlus size={14} /> Book Now
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {bookingRoom && (
        <div className="modal-backdrop" onClick={() => setBookingRoom(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                Book Room {bookingRoom.room_number} — {bookingRoom.hotel_name}
              </h3>
              <button
                type="button"
                className="notice-close"
                onClick={() => setBookingRoom(null)}
                aria-label="Close booking modal"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleBook}>
              <div className="modal-body">
                <p className="cell-muted" style={{ marginBottom: 14 }}>
                  {bookingRoom.room_type} • Rs. {Number(bookingRoom.price_per_night).toFixed(2)} per night
                </p>
                <div className="form-group mb-14">
                  <label htmlFor="bk-guest">Guest Name *</label>
                  <input
                    id="bk-guest"
                    className="form-control"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="bk-in">Check-in Date *</label>
                    <input
                      id="bk-in"
                      type="date"
                      className="form-control"
                      required
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bk-out">Check-out Date *</label>
                    <input
                      id="bk-out"
                      type="date"
                      className="form-control"
                      required
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setBookingRoom(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={booking}>
                  {booking ? 'Booking…' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
