import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Plus, RefreshCw, AlertCircle, CheckCircle2, Loader2, X, Ban } from 'lucide-react';
import { api } from '../api/client';

const EMPTY_FORM = { guest_name: '', room_id: '', check_in_date: '', check_out_date: '' };

export default function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [resList, roomsList] = await Promise.all([api.getReservations(), api.getRooms()]);
      setReservations(resList.data || []);
      setRooms(roomsList.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const created = await api.createReservation({
        guest_name: form.guest_name.trim(),
        room_id: Number(form.room_id),
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
      });
      setSuccess(`Reservation #${created.data.id} created for ${created.data.guest_name}.`);
      setForm(EMPTY_FORM);
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id) {
    setCancellingId(id);
    setError('');
    setSuccess('');
    try {
      await api.cancelReservation(id);
      setSuccess(`Reservation #${id} cancelled.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Reservations</h2>
          <p>Book rooms with atomic double-booking prevention and manage cancellations.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setShowForm(!showForm);
              setError('');
              setSuccess('');
            }}
          >
            <Plus size={16} />
            New Reservation
          </button>
        </div>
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

      {showForm && (
        <div className="panel-card mb-24">
          <div className="panel-header">
            <h3>Create Reservation</h3>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
          <div className="panel-body">
            <form onSubmit={handleCreate}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="res-guest">Guest Name *</label>
                  <input
                    id="res-guest"
                    className="form-control"
                    required
                    value={form.guest_name}
                    onChange={(e) => setForm({ ...form, guest_name: e.target.value })}
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="res-room">Room *</label>
                  <select
                    id="res-room"
                    className="form-control"
                    required
                    value={form.room_id}
                    onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  >
                    <option value="">Select a room</option>
                    {rooms.map((rm) => (
                      <option key={rm.id} value={rm.id}>
                        {rm.hotel_name} — Room {rm.room_number} ({rm.room_type}, Rs. {rm.price_per_night}) [{rm.status}]
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="res-checkin">Check-in Date *</label>
                  <input
                    id="res-checkin"
                    type="date"
                    className="form-control"
                    required
                    value={form.check_in_date}
                    onChange={(e) => setForm({ ...form, check_in_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="res-checkout">Check-out Date *</label>
                  <input
                    id="res-checkout"
                    type="date"
                    className="form-control"
                    required
                    value={form.check_out_date}
                    onChange={(e) => setForm({ ...form, check_out_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Booking…' : 'Confirm Reservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="panel-card">
        <div className="panel-header">
          <h3>All Reservations</h3>
          <span>{reservations.length} total</span>
        </div>
        {loading ? (
          <div className="spinner-wrap">
            <Loader2 size={18} className="spin" /> Loading reservations…
          </div>
        ) : reservations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <CalendarCheck size={22} />
            </div>
            <h4>No reservations found</h4>
            <p>Click “New Reservation” to book a room.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Guest Name</th>
                  <th>Hotel / Room</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Rate / Night</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((res) => (
                  <tr key={res.id}>
                    <td className="cell-strong">#{res.id}</td>
                    <td className="cell-strong">{res.guest_name}</td>
                    <td>
                      <div>{res.hotel_name}</div>
                      <div className="cell-muted">
                        Room {res.room_number} • {res.room_type}
                      </div>
                    </td>
                    <td>{res.check_in_date}</td>
                    <td>{res.check_out_date}</td>
                    <td>Rs. {Number(res.price_per_night).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${res.status}`}>{res.status.replace('_', ' ')}</span>
                    </td>
                    <td>
                      {res.status === 'confirmed' ? (
                        <button
                          type="button"
                          className="btn-danger"
                          disabled={cancellingId === res.id}
                          onClick={() => handleCancel(res.id)}
                        >
                          <Ban size={13} />
                          {cancellingId === res.id ? 'Cancelling…' : 'Cancel'}
                        </button>
                      ) : (
                        <span className="cell-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
