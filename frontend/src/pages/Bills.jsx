import { useCallback, useEffect, useState } from 'react';
import { ReceiptText, Eye, Download, RefreshCw, AlertCircle, Loader2, X } from 'lucide-react';
import { api } from '../api/client';

export default function Bills() {
  const [bills, setBills] = useState([]);
  const [selectedBill, setSelectedBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBills = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getBills();
      setBills(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  async function viewBill(id) {
    setError('');
    try {
      const res = await api.getBillById(id);
      setSelectedBill(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Bills &amp; Invoices</h2>
          <p>Inspect automatically generated checkout bills and download invoice text files.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadBills} disabled={loading}>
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

      <div className="panel-card">
        <div className="panel-header">
          <h3>Generated Bills</h3>
          <span>{bills.length} total</span>
        </div>
        {loading ? (
          <div className="spinner-wrap">
            <Loader2 size={18} className="spin" /> Loading bills…
          </div>
        ) : bills.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <ReceiptText size={22} />
            </div>
            <h4>No bills generated yet</h4>
            <p>Bills are created automatically when a guest checks out from an active stay.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bill ID</th>
                  <th>Guest</th>
                  <th>Hotel / Room</th>
                  <th>Dates</th>
                  <th>Nights × Rate</th>
                  <th>Total Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => (
                  <tr key={bill.id}>
                    <td className="cell-strong">#{bill.id}</td>
                    <td>
                      <div className="cell-strong">{bill.guest_name}</div>
                      <div className="cell-muted">Stay #{bill.stay_id}</div>
                    </td>
                    <td>
                      <div>{bill.hotel_name}</div>
                      <div className="cell-muted">
                        Room {bill.room_number} • {bill.room_type}
                      </div>
                    </td>
                    <td>
                      <div>{bill.check_in_date}</div>
                      <div className="cell-muted">to {bill.check_out_date}</div>
                    </td>
                    <td>
                      {bill.num_nights} × Rs. {Number(bill.nightly_rate).toFixed(2)}
                    </td>
                    <td className="cell-strong">Rs. {Number(bill.total_amount).toFixed(2)}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => viewBill(bill.id)}
                        >
                          <Eye size={13} /> View
                        </button>
                        <a
                          href={api.getBillDownloadUrl(bill.id)}
                          className="btn-primary btn-sm"
                        >
                          <Download size={13} /> Download
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedBill && (
        <div className="modal-backdrop" onClick={() => setSelectedBill(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Bill Details — #{selectedBill.id}</h3>
              <button
                type="button"
                className="notice-close"
                onClick={() => setSelectedBill(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-list">
                <div>
                  <div className="detail-item-label">Guest Name</div>
                  <div className="detail-item-value">{selectedBill.guest_name}</div>
                </div>
                <div>
                  <div className="detail-item-label">Hotel Name</div>
                  <div className="detail-item-value">{selectedBill.hotel_name}</div>
                </div>
                <div>
                  <div className="detail-item-label">Room Number</div>
                  <div className="detail-item-value">Room {selectedBill.room_number}</div>
                </div>
                <div>
                  <div className="detail-item-label">Room Type</div>
                  <div className="detail-item-value">{selectedBill.room_type}</div>
                </div>
                <div>
                  <div className="detail-item-label">Check-in Date</div>
                  <div className="detail-item-value">{selectedBill.check_in_date}</div>
                </div>
                <div>
                  <div className="detail-item-label">Check-out Date</div>
                  <div className="detail-item-value">{selectedBill.check_out_date}</div>
                </div>
                <div>
                  <div className="detail-item-label">Number of Nights</div>
                  <div className="detail-item-value">{selectedBill.num_nights}</div>
                </div>
                <div>
                  <div className="detail-item-label">Price per Night</div>
                  <div className="detail-item-value">Rs. {Number(selectedBill.nightly_rate).toFixed(2)}</div>
                </div>
              </div>
              <div className="detail-total">
                <span>Total Amount</span>
                <span>Rs. {Number(selectedBill.total_amount).toFixed(2)}</span>
              </div>
              <div className="cell-muted" style={{ marginTop: 10 }}>
                File: {selectedBill.file_path}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setSelectedBill(null)}>
                Close
              </button>
              <a href={api.getBillDownloadUrl(selectedBill.id)} className="btn-primary">
                <Download size={15} /> Download .txt
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
