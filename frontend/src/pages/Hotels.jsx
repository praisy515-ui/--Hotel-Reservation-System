import { useCallback, useEffect, useState } from 'react';
import { Building2, Plus, Pencil, RefreshCw, AlertCircle, CheckCircle2, Loader2, X, Star } from 'lucide-react';
import { api } from '../api/client';

const EMPTY_FORM = { name: '', address: '', city: '', rating: '' };

export default function Hotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getHotels();
      setHotels(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError('');
    setSuccess('');
  }

  function openEdit(hotel) {
    setEditingId(hotel.id);
    setForm({
      name: hotel.name || '',
      address: hotel.address || '',
      city: hotel.city || '',
      rating: hotel.rating ?? '',
    });
    setShowForm(true);
    setError('');
    setSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        rating: form.rating === '' ? null : Number(form.rating),
      };

      if (editingId) {
        await api.updateHotel(editingId, payload);
        setSuccess('Hotel updated successfully.');
      } else {
        await api.createHotel(payload);
        setSuccess('Hotel created successfully.');
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadHotels();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Hotels</h2>
          <p>Manage hotel properties, addresses, cities, and ratings.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-secondary" onClick={loadHotels} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>
          <button type="button" className="btn-primary" onClick={openAdd}>
            <Plus size={16} />
            Add Hotel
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
            <h3>{editingId ? `Edit Hotel #${editingId}` : 'Add New Hotel'}</h3>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
          <div className="panel-body">
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="hotel-name">Hotel Name *</label>
                  <input
                    id="hotel-name"
                    className="form-control"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Lake View Hotel"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="hotel-address">Address *</label>
                  <input
                    id="hotel-address"
                    className="form-control"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Street address"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="hotel-city">City *</label>
                  <input
                    id="hotel-city"
                    className="form-control"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Udaipur"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="hotel-rating">Rating (0 – 5)</label>
                  <input
                    id="hotel-rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    className="form-control"
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                    placeholder="4.5"
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Update Hotel' : 'Create Hotel'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="panel-card">
        <div className="panel-header">
          <h3>Registered Hotels</h3>
          <span>{hotels.length} total</span>
        </div>
        {loading ? (
          <div className="spinner-wrap">
            <Loader2 size={18} className="spin" /> Loading hotels…
          </div>
        ) : hotels.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Building2 size={22} />
            </div>
            <h4>No hotels found</h4>
            <p>Click “Add Hotel” to create your first property.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Hotel Name</th>
                  <th>Address</th>
                  <th>City</th>
                  <th>Rating</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {hotels.map((hotel) => (
                  <tr key={hotel.id}>
                    <td className="cell-strong">#{hotel.id}</td>
                    <td className="cell-strong">{hotel.name}</td>
                    <td>{hotel.address}</td>
                    <td>{hotel.city}</td>
                    <td>
                      {hotel.rating !== null && hotel.rating !== undefined ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                          <Star size={14} fill="#c9a227" color="#c9a227" />
                          {hotel.rating}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => openEdit(hotel)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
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
