import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  BedDouble,
  CheckCircle2,
  DoorClosed,
  CalendarCheck,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  BarChart3,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../api/client';

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function Dashboard() {
  const currentMonth = getCurrentMonth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metrics, setMetrics] = useState({
    hotels: 0,
    rooms: 0,
    availableRooms: 0,
    occupiedRooms: 0,
    reservations: 0,
  });
  const [recentReservations, setRecentReservations] = useState([]);
  const [occupancyData, setOccupancyData] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hotelsRes, roomsRes, reservationsRes, occupancyRes] = await Promise.all([
        api.getHotels(),
        api.getRooms(),
        api.getReservations(),
        api.getOccupancyReport(currentMonth),
      ]);

      const rooms = roomsRes.data || [];
      const reservations = reservationsRes.data || [];

      setMetrics({
        hotels: hotelsRes.count ?? hotelsRes.data?.length ?? 0,
        rooms: rooms.length,
        availableRooms: rooms.filter((r) => r.status === 'available').length,
        occupiedRooms: rooms.filter((r) => r.status === 'occupied').length,
        reservations: reservations.length,
      });

      setRecentReservations([...reservations].reverse().slice(0, 6));
      setOccupancyData(Array.isArray(occupancyRes.data) ? occupancyRes.data : []);
    } catch (err) {
      setError(`Unable to load dashboard data: ${err.message}. Ensure the backend server is running on port 3000.`);
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const statCards = [
    { label: 'Total Hotels', value: metrics.hotels, sub: 'Registered properties', icon: Building2, tone: 'blue' },
    { label: 'Total Rooms', value: metrics.rooms, sub: 'Across all hotels', icon: BedDouble, tone: 'indigo' },
    { label: 'Available Rooms', value: metrics.availableRooms, sub: 'Ready for booking', icon: CheckCircle2, tone: 'green' },
    { label: 'Occupied Rooms', value: metrics.occupiedRooms, sub: 'Currently occupied', icon: DoorClosed, tone: 'amber' },
    { label: 'Reservations', value: metrics.reservations, sub: 'Total booking records', icon: CalendarCheck, tone: 'rose' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Hotel Operations Overview</h2>
          <p>Live metrics and recent activity from your SQLite database.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>

      {error && (
        <div className="notice-banner error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section
        className="stats-grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}
        aria-label="Summary Metrics"
      >
        {statCards.map(({ label, value, sub, icon: Icon, tone }) => (
          <article key={label} className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">{label}</span>
              <div className={`stat-icon-box ${tone}`}>
                <Icon size={20} />
              </div>
            </div>
            <div className="stat-value">{loading ? '…' : error ? '—' : value}</div>
            <div className="stat-footer">{sub}</div>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <div className="panel-card">
          <div className="panel-header">
            <h3>Recent Reservations</h3>
            <Link to="/reservations" className="cell-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {loading ? (
            <div className="spinner-wrap">
              <Loader2 size={18} className="spin" /> Loading reservations…
            </div>
          ) : recentReservations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <CalendarCheck size={22} />
              </div>
              <h4>No reservations yet</h4>
              <p>Create your first booking from the Reservations section.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Guest</th>
                    <th>Hotel / Room</th>
                    <th>Dates</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentReservations.map((res) => (
                    <tr key={res.id}>
                      <td className="cell-strong">#{res.id}</td>
                      <td>{res.guest_name}</td>
                      <td>
                        <div className="cell-strong">{res.hotel_name}</div>
                        <div className="cell-muted">
                          Room {res.room_number} • {res.room_type}
                        </div>
                      </td>
                      <td>
                        <div>{res.check_in_date}</div>
                        <div className="cell-muted">to {res.check_out_date}</div>
                      </td>
                      <td>
                        <span className={`badge ${res.status}`}>{res.status.replace('_', ' ')}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <h3>Occupancy ({currentMonth})</h3>
            <Link to="/reports" className="cell-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              Full report <ArrowRight size={14} />
            </Link>
          </div>
          <div className="panel-body">
            {loading ? (
              <div className="spinner-wrap">
                <Loader2 size={18} className="spin" /> Loading occupancy…
              </div>
            ) : occupancyData.length > 0 ? (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={occupancyData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="room_type" tick={{ fill: '#475569', fontSize: 12 }} />
                    <YAxis unit="%" domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} />
                    <Tooltip
                      formatter={(val) => [`${val}%`, 'Occupancy Rate']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                      }}
                    />
                    <Bar
                      dataKey="occupancy_percentage"
                      fill="#1f3a6d"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={52}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <BarChart3 size={22} />
                </div>
                <h4>No occupancy data</h4>
                <p>Connect the backend to load live monthly occupancy metrics.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
