// In local dev, defaults to "/api" (handled by Vite proxy -> http://localhost:3000).
// In production (Netlify), set VITE_API_URL to your Render backend URL.
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

async function fetchJson(path, options = {}) {
  const token = localStorage.getItem('grandstay_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  login: (email, password) =>
    fetchJson('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name, email, password) =>
    fetchJson('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
  getMe: () => fetchJson('/auth/me'),

  // Hotels
  getHotels: () => fetchJson('/hotels'),
  getHotelById: (id) => fetchJson(`/hotels/${id}`),
  createHotel: (payload) =>
    fetchJson('/hotels', { method: 'POST', body: JSON.stringify(payload) }),
  updateHotel: (id, payload) =>
    fetchJson(`/hotels/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Room Types
  getRoomTypes: () => fetchJson('/room-types'),
  createRoomType: (payload) =>
    fetchJson('/room-types', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoomType: (id, payload) =>
    fetchJson(`/room-types/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Rooms
  getRooms: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        params.set(key, String(value).trim());
      }
    });
    const qs = params.toString();
    return fetchJson(`/rooms${qs ? `?${qs}` : ''}`);
  },
  getRoomById: (id) => fetchJson(`/rooms/${id}`),
  createRoom: (payload) =>
    fetchJson('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoom: (id, payload) =>
    fetchJson(`/rooms/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Reservations
  getReservations: () => fetchJson('/reservations'),
  getReservationById: (id) => fetchJson(`/reservations/${id}`),
  createReservation: (payload) =>
    fetchJson('/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  cancelReservation: (id) =>
    fetchJson(`/reservations/${id}/cancel`, { method: 'PATCH' }),

  // Stays
  getStays: () => fetchJson('/stays'),
  checkIn: (reservationId) =>
    fetchJson('/stays/check-in', {
      method: 'POST',
      body: JSON.stringify({ reservation_id: Number(reservationId) }),
    }),
  checkOut: (stayId) =>
    fetchJson('/stays/check-out', {
      method: 'POST',
      body: JSON.stringify({ stay_id: Number(stayId) }),
    }),

  // Bills
  getBills: () => fetchJson('/bills'),
  getBillById: (id) => fetchJson(`/bills/${id}`),
  getBillDownloadUrl: (id) => `${API_BASE}/bills/${id}/download`,

  // Reports
  getOccupancyReport: (month, hotelId) => {
    const query = new URLSearchParams({ month });
    if (hotelId) query.set('hotelId', String(hotelId));
    return fetchJson(`/reports/occupancy?${query.toString()}`);
  },
};
