import { useCallback, useEffect, useState } from 'react';
import {
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  Download,
} from 'lucide-react';
import { api } from '../api/client';

export default function Stays() {
  const [stays, setStays] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selectedReservationId, setSelectedReservationId] = useState('');
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lastBill, setLastBill] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [staysRes, reservationsRes] = await Promise.all([
        api.getStays(),
        api.getReservations(),
      ]);
      setStays(staysRes.data || []);
      setReservations(reservationsRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const eligibleReservations = reservations.filter((r) => r.status === 'confirmed');
  const activeStays = stays.filter((s) => s.status === 'active');

  async function handleCheckIn(e) {
    e.preventDefault();
    if (!selectedReservationId) return;
    setProcessingId('checkin');
    setError('');
    setSuccess('');
    setLastBill(null);
    try {
      const res = await api.checkIn(selectedReservationId);
      setSuccess(`Checked in reservation #${selectedReservationId} (Stay #${res.data.id}).`);
      setSelectedReservationId('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingId(null);
    }
  }

  async function handleCheckOut(stayId) {
    setProcessingId(stayId);
    setError('');
    setSuccess('');
    setLastBill(null);
    try {
      const res = await api.checkOut(stayId);
      setSuccess(
        `Checked out Stay #${stayId}. Bill #${res.bill.id} generated (Total: Rs. ${Number(
          res.bill.total_amount
        ).toFixed(2)}).`
      );
      setLastBill(res.bill);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Check-In / Check-Out</h2>
          <p>Process guest arrivals and departures with automatic checkout bill generation.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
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
          {lastBill && (
            <a
              href={api.getBillDownloadUrl(lastBill.id)}
              className="btn-secondary btn-sm"
              style={{ marginLeft: 12 }}
            >
              <Download size={13} /> Download Bill #{lastBill.id}
            </a>
          )}
          <button type="button" className="notice-close" onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-header">
            <h3>Guest Check-In</h3>
            <span>{eligibleReservations.length} eligible</span>
          </div>
          <div className="panel-body">
            {eligibleReservations.length === 0 ? (
              <p className="cell-muted">
                No confirmed reservations are waiting for check-in. Create a reservation first.
              </p>
            ) : (
              <form onSubmit={handleCheckIn}>
                <div className="form-group mb-20">
                  <label htmlFor="checkin-res">Confirmed Reservation *</label>
                  <select
                    id="checkin-res"
                    className="form-control"
                    required
                    value={selectedReservationId}
                    onChange={(e) => setSelectedReservationId(e.target.value)}
                  >
                    <option value="">Select reservation to check in</option>
                    {eligibleReservations.map((r) => (
                      <option key={r.id} value={r.id}>
                        #{r.id} — {r.guest_name} | {r.hotel_name} Rm {r.room_number} ({r.check_in_date} to {r.check_out_date})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={processingId === 'checkin' || !selectedReservationId}
                >
                  <LogIn size={15} />
                  {processingId === 'checkin' ? 'Checking In…' : 'Check In Guest'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <h3>Active Stays (Check-Out)</h3>
            <span>{activeStays.length} active</span>
          </div>
          <div className="panel-body">
            {activeStays.length === 0 ? (
              <p className="cell-muted">No guests are currently checked in.</p>
            ) : (
              <div className="quick-links">
                {activeStays.map((s) => (
                  <div key={s.id} className="quick-link-item">
                    <div>
                      <div className="quick-link-title">
                        Stay #{s.id} — {s.guest_name}
                      </div>
                      <div className="quick-link-desc">
                        {s.hotel_name} • Room {s.room_number} ({s.check_in_date} → {s.check_out_date})
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-success"
                      disabled={processingId === s.id}
                      onClick={() => handleCheckOut(s.id)}
                    >
                      <LogOut size={14} />
                      {processingId === s.id ? 'Processing…' : 'Check Out'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <h3>All Stay Records</h3>
          <span>{stays.length} total</span>
        </div>
        {loading ? (
          <div className="spinner-wrap">
            <Loader2 size={18} className="spin" /> Loading stays…
          </div>
        ) : stays.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <KeyRound size={22} />
            </div>
            <h4>No stays recorded yet</h4>
            <p>Check in a confirmed reservation to create a stay record.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Stay ID</th>
                  <th>Guest</th>
                  <th>Hotel / Room</th>
                  <th>Booked Dates</th>
                  <th>Actual Check-In</th>
                  <th>Actual Check-Out</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {stays.map((s) => (
                  <tr key={s.id}>
                    <td className="cell-strong">#{s.id}</td>
                    <td>
                      <div className="cell-strong">{s.guest_name}</div>
                      <div className="cell-muted">Res #{s.reservation_id}</div>
                    </td>
                    <td>
                      <div>{s.hotel_name}</div>
                      <div className="cell-muted">
                        Room {s.room_number} • {s.room_type}
                      </div>
                    </td>
                    <td>
                      <div>{s.check_in_date}</div>
                      <div className="cell-muted">to {s.check_out_date}</div>
                    </td>
                    <td className="cell-muted">
                      {s.actual_check_in ? new Date(s.actual_check_in).toLocaleString() : '—'}
                    </td>
                    <td className="cell-muted">
                      {s.actual_check_out ? new Date(s.actual_check_out).toLocaleString() : '—'}
                    </td>
                    <td>
                      <span className={`badge ${s.status}`}>{s.status}</span>
                    </td>
                    <td>
                      {s.status === 'active' ? (
                        <button
                          type="button"
                          className="btn-success btn-sm"
                          disabled={processingId === s.id}
                          onClick={() => handleCheckOut(s.id)}
                        >
                          <LogOut size={13} />
                          Check Out
                        </button>
                      ) : (
                        <span className="cell-muted">Completed</span>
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
