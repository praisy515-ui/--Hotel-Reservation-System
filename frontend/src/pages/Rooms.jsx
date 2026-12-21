import { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  Plus,
  Pencil,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import { api } from '../api/client';

const EMPTY_FILTERS = {
  hotelName: '',
  roomType: '',
  minPrice: '',
  maxPrice: '',
  checkIn: '',
  checkOut: '',
  sortBy: '',
  order: 'asc',
};

const EMPTY_ROOM_FORM = { hotel_id: '', room_type_id: '', room_number: '', status: 'available' };
const EMPTY_TYPE_FORM = { type_name: '', description: '', price_per_night: '' };

export default function Rooms() {
  const [activeTab, setActiveTab] = useState('rooms');
  const [hotels, setHotels] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showRoomForm, setShowRoomForm] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomForm, setRoomForm] = useState(EMPTY_ROOM_FORM);

  const [showTypeForm, setShowTypeForm] = useState(false);
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [typeForm, setTypeForm] = useState(EMPTY_TYPE_FORM);

  const loadMetadataAndRooms = useCallback(async (activeFilters = {}) => {
    setLoading(true);
    setError('');
    try {
      const [hotelsRes, typesRes, roomsRes] = await Promise.all([
        api.getHotels(),
        api.getRoomTypes(),
        api.getRooms(activeFilters),
      ]);
      setHotels(hotelsRes.data || []);
      setRoomTypes(typesRes.data || []);
      setRooms(roomsRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetadataAndRooms({});
  }, [loadMetadataAndRooms]);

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

  async function resetFilters() {
    setFilters(EMPTY_FILTERS);
    await loadMetadataAndRooms({});
  }

  function openAddRoom() {
    setEditingRoomId(null);
    setRoomForm({
      hotel_id: hotels[0]?.id || '',
      room_type_id: roomTypes[0]?.id || '',
      room_number: '',
      status: 'available',
    });
    setShowRoomForm(true);
    setError('');
    setSuccess('');
  }

  function openEditRoom(room) {
    setEditingRoomId(room.id);
    setRoomForm({
      hotel_id: room.hotel_id,
      room_type_id: room.room_type_id,
      room_number: room.room_number,
      status: room.status,
    });
    setShowRoomForm(true);
    setError('');
    setSuccess('');
  }

  async function handleSaveRoom(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        hotel_id: Number(roomForm.hotel_id),
        room_type_id: Number(roomForm.room_type_id),
        room_number: roomForm.room_number.trim(),
        status: roomForm.status,
      };
      if (editingRoomId) {
        await api.updateRoom(editingRoomId, payload);
        setSuccess('Room updated successfully.');
      } else {
        await api.createRoom(payload);
        setSuccess('Room created successfully.');
      }
      setShowRoomForm(false);
      setEditingRoomId(null);
      await loadMetadataAndRooms(filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function openAddType() {
    setEditingTypeId(null);
    setTypeForm(EMPTY_TYPE_FORM);
    setShowTypeForm(true);
    setError('');
    setSuccess('');
  }

  function openEditType(rt) {
    setEditingTypeId(rt.id);
    setTypeForm({
      type_name: rt.type_name,
      description: rt.description || '',
      price_per_night: rt.price_per_night,
    });
    setShowTypeForm(true);
    setError('');
    setSuccess('');
  }

  async function handleSaveType(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        type_name: typeForm.type_name.trim(),
        description: typeForm.description.trim(),
        price_per_night: Number(typeForm.price_per_night),
      };
      if (editingTypeId) {
        await api.updateRoomType(editingTypeId, payload);
        setSuccess('Room type updated successfully.');
      } else {
        await api.createRoomType(payload);
        setSuccess('Room type created successfully.');
      }
      setShowTypeForm(false);
      setEditingTypeId(null);
      await loadMetadataAndRooms(filters);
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
          <h2>Rooms &amp; Room Types</h2>
          <p>Search room availability, manage pricing tiers, and update room status.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => loadMetadataAndRooms(filters)}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>
          {activeTab === 'rooms' ? (
            <button type="button" className="btn-primary" onClick={openAddRoom}>
              <Plus size={16} />
              Add Room
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={openAddType}>
              <Plus size={16} />
              Add Room Type
            </button>
          )}
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'rooms' ? 'active' : ''}`}
          onClick={() => setActiveTab('rooms')}
        >
          Rooms ({rooms.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'types' ? 'active' : ''}`}
          onClick={() => setActiveTab('types')}
        >
          Room Types ({roomTypes.length})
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

      {activeTab === 'rooms' ? (
        <>
          {showRoomForm && (
            <div className="panel-card mb-24">
              <div className="panel-header">
                <h3>{editingRoomId ? `Edit Room #${editingRoomId}` : 'Add New Room'}</h3>
                <button type="button" className="btn-secondary btn-sm" onClick={() => setShowRoomForm(false)}>
                  Cancel
                </button>
              </div>
              <div className="panel-body">
                <form onSubmit={handleSaveRoom}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="room-hotel">Hotel *</label>
                      <select
                        id="room-hotel"
                        className="form-control"
                        required
                        value={roomForm.hotel_id}
                        onChange={(e) => setRoomForm({ ...roomForm, hotel_id: e.target.value })}
                      >
                        <option value="">Select hotel</option>
                        {hotels.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="room-type">Room Type *</label>
                      <select
                        id="room-type"
                        className="form-control"
                        required
                        value={roomForm.room_type_id}
                        onChange={(e) => setRoomForm({ ...roomForm, room_type_id: e.target.value })}
                      >
                        <option value="">Select type</option>
                        {roomTypes.map((rt) => (
                          <option key={rt.id} value={rt.id}>
                            {rt.type_name} (Rs. {rt.price_per_night})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="room-number">Room Number *</label>
                      <input
                        id="room-number"
                        className="form-control"
                        required
                        value={roomForm.room_number}
                        onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
                        placeholder="e.g. 205"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="room-status">Status *</label>
                      <select
                        id="room-status"
                        className="form-control"
                        value={roomForm.status}
                        onChange={(e) => setRoomForm({ ...roomForm, status: e.target.value })}
                      >
                        <option value="available">Available</option>
                        <option value="occupied">Occupied</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn-primary" disabled={saving}>
                      {saving ? 'Saving…' : editingRoomId ? 'Update Room' : 'Create Room'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="panel-card mb-24">
            <div className="panel-header">
              <h3>Search &amp; Availability Filters</h3>
              <span>GET /rooms</span>
            </div>
            <div className="panel-body">
              <form onSubmit={applyFilters}>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="f-hotel">Hotel Name</label>
                    <input
                      id="f-hotel"
                      className="form-control"
                      placeholder="e.g. Sea Breeze"
                      value={filters.hotelName}
                      onChange={(e) => setFilters({ ...filters, hotelName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="f-type">Room Type</label>
                    <select
                      id="f-type"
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
                    <label htmlFor="f-min">Min Price (Rs.)</label>
                    <input
                      id="f-min"
                      type="number"
                      min="0"
                      className="form-control"
                      placeholder="0"
                      value={filters.minPrice}
                      onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="f-max">Max Price (Rs.)</label>
                    <input
                      id="f-max"
                      type="number"
                      min="0"
                      className="form-control"
                      placeholder="10000"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="f-checkin">Check-in Date</label>
                    <input
                      id="f-checkin"
                      type="date"
                      className="form-control"
                      value={filters.checkIn}
                      onChange={(e) => setFilters({ ...filters, checkIn: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="f-checkout">Check-out Date</label>
                    <input
                      id="f-checkout"
                      type="date"
                      className="form-control"
                      value={filters.checkOut}
                      onChange={(e) => setFilters({ ...filters, checkOut: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="f-sort">Sort By</label>
                    <select
                      id="f-sort"
                      className="form-control"
                      value={filters.sortBy}
                      onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                    >
                      <option value="">Default (ID)</option>
                      <option value="price">Price</option>
                      <option value="rating">Hotel Rating</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="f-order">Order</label>
                    <select
                      id="f-order"
                      className="form-control"
                      value={filters.order}
                      onChange={(e) => setFilters({ ...filters, order: e.target.value })}
                    >
                      <option value="asc">Ascending</option>
                      <option value="desc">Descending</option>
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn-primary" disabled={loading}>
                    <Search size={15} /> Apply Filters
                  </button>
                  <button type="button" className="btn-secondary" onClick={resetFilters}>
                    Reset
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-header">
              <h3>Room Inventory</h3>
              <span>{rooms.length} matching room(s)</span>
            </div>
            {loading ? (
              <div className="spinner-wrap">
                <Loader2 size={18} className="spin" /> Loading rooms…
              </div>
            ) : rooms.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <BedDouble size={22} />
                </div>
                <h4>No matching rooms</h4>
                <p>Try adjusting your search filters or date range.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Room</th>
                      <th>Hotel</th>
                      <th>Room Type</th>
                      <th>Price / Night</th>
                      <th>Rating</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.map((room) => (
                      <tr key={room.id}>
                        <td>
                          <div className="cell-strong">Room {room.room_number}</div>
                          <div className="cell-muted">ID #{room.id}</div>
                        </td>
                        <td>
                          <div className="cell-strong">{room.hotel_name}</div>
                          <div className="cell-muted">{room.hotel_city}</div>
                        </td>
                        <td>{room.room_type}</td>
                        <td className="cell-strong">Rs. {Number(room.price_per_night).toFixed(2)}</td>
                        <td>{room.hotel_rating ?? '—'}</td>
                        <td>
                          <span className={`badge ${room.status}`}>{room.status}</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => openEditRoom(room)}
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
        </>
      ) : (
        <>
          {showTypeForm && (
            <div className="panel-card mb-24">
              <div className="panel-header">
                <h3>{editingTypeId ? `Edit Room Type #${editingTypeId}` : 'Add New Room Type'}</h3>
                <button type="button" className="btn-secondary btn-sm" onClick={() => setShowTypeForm(false)}>
                  Cancel
                </button>
              </div>
              <div className="panel-body">
                <form onSubmit={handleSaveType}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="rt-name">Type Name *</label>
                      <input
                        id="rt-name"
                        className="form-control"
                        required
                        value={typeForm.type_name}
                        onChange={(e) => setTypeForm({ ...typeForm, type_name: e.target.value })}
                        placeholder="e.g. Executive"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="rt-price">Price per Night (Rs.) *</label>
                      <input
                        id="rt-price"
                        type="number"
                        min="1"
                        step="0.01"
                        className="form-control"
                        required
                        value={typeForm.price_per_night}
                        onChange={(e) => setTypeForm({ ...typeForm, price_per_night: e.target.value })}
                        placeholder="5500"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="rt-desc">Description</label>
                      <input
                        id="rt-desc"
                        className="form-control"
                        value={typeForm.description}
                        onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                        placeholder="Room amenities and features"
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn-primary" disabled={saving}>
                      {saving ? 'Saving…' : editingTypeId ? 'Update Room Type' : 'Create Room Type'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="panel-card">
            <div className="panel-header">
              <h3>Room Types</h3>
              <span>{roomTypes.length} total</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Type Name</th>
                    <th>Description</th>
                    <th>Price / Night</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roomTypes.map((rt) => (
                    <tr key={rt.id}>
                      <td className="cell-strong">#{rt.id}</td>
                      <td className="cell-strong">{rt.type_name}</td>
                      <td>{rt.description || '—'}</td>
                      <td className="cell-strong">Rs. {Number(rt.price_per_night).toFixed(2)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => openEditType(rt)}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
