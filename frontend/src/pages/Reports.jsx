import { useCallback, useEffect, useState } from 'react';
import { BarChart3, RefreshCw, AlertCircle, Loader2, X } from 'lucide-react';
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

export default function Reports() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [hotelId, setHotelId] = useState('');
  const [hotels, setHotels] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHotels = useCallback(async () => {
    try {
      const res = await api.getHotels();
      setHotels(res.data || []);
    } catch {
      // Handled by main report fetch
    }
  }, []);

  const loadReport = useCallback(
    async (targetMonth, targetHotelId) => {
      setLoading(true);
      setError('');
      try {
        const res = await api.getOccupancyReport(targetMonth, targetHotelId || undefined);
        setReport(res);
      } catch (err) {
        setError(err.message);
        setReport(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  useEffect(() => {
    if (month) {
      loadReport(month, hotelId);
    }
  }, [month, hotelId, loadReport]);

  const rows = report?.data || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Occupancy Reports</h2>
          <p>Monthly room occupancy computed from SQLite stays via the custom Node.js Transform Stream.</p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => loadReport(month, hotelId)}
          disabled={loading}
        >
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

      <div className="panel-card mb-24">
        <div className="panel-header">
          <h3>Report Filters</h3>
          <span>GET /reports/occupancy</span>
        </div>
        <div className="panel-body">
          <div className="form-grid" style={{ maxWidth: 560 }}>
            <div className="form-group">
              <label htmlFor="rep-month">Month (YYYY-MM)</label>
              <input
                id="rep-month"
                type="month"
                className="form-control"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="rep-hotel">Hotel Filter</label>
              <select
                id="rep-hotel"
                className="form-control"
                value={hotelId}
                onChange={(e) => setHotelId(e.target.value)}
              >
                <option value="">All Hotels</option>
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="panel-card mb-24">
        <div className="panel-header">
          <h3>Occupancy Rate by Room Type</h3>
          <span>
            {report ? `${report.month} • ${report.days_in_month} days` : '—'}
          </span>
        </div>
        <div className="panel-body">
          {loading ? (
            <div className="spinner-wrap">
              <Loader2 size={18} className="spin" /> Computing report via Transform Stream…
            </div>
          ) : rows.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <BarChart3 size={22} />
              </div>
              <h4>No report data available</h4>
              <p>Select a valid month to view occupancy statistics.</p>
            </div>
          ) : (
            <div className="chart-container" style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 10, right: 20, left: -8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="room_type" tick={{ fill: '#475569', fontSize: 13 }} />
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
                    maxBarSize={68}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <h3>Occupancy Breakdown</h3>
          <span>{rows.length} room type(s)</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Room Type</th>
                <th>Total Rooms</th>
                <th>Available Room Nights</th>
                <th>Occupied Room Nights</th>
                <th>Occupancy %</th>
                <th>Utilization</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.room_type}>
                  <td className="cell-strong">{row.room_type}</td>
                  <td>{row.total_rooms}</td>
                  <td>{row.available_room_nights}</td>
                  <td>{row.occupied_room_nights}</td>
                  <td className="cell-strong">{row.occupancy_percentage}%</td>
                  <td style={{ minWidth: 120 }}>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.min(100, row.occupancy_percentage)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
