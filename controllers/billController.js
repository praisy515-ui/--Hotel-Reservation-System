const fs = require('fs');
const path = require('path');
const { all, get } = require('../config/database');
const { resolveBillFilePath } = require('../services/billService');

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

const BILL_SELECT_QUERY = `
  SELECT
    b.id,
    b.stay_id,
    s.reservation_id,
    res.guest_name,
    h.name AS hotel_name,
    r.room_number,
    rt.type_name AS room_type,
    res.check_in_date,
    res.check_out_date,
    b.num_nights,
    b.nightly_rate,
    b.total_amount,
    b.file_path
  FROM bills b
  INNER JOIN stays s ON b.stay_id = s.id
  INNER JOIN reservations res ON s.reservation_id = res.id
  INNER JOIN rooms r ON res.room_id = r.id
  INNER JOIN hotels h ON r.hotel_id = h.id
  INNER JOIN room_types rt ON r.room_type_id = rt.id
`;

// GET /bills
async function getAllBills(req, res) {
  try {
    const bills = await all(`${BILL_SELECT_QUERY} ORDER BY b.id ASC`);
    return res.status(200).json({
      count: bills.length,
      data: bills,
    });
  } catch (err) {
    console.error('Error fetching bills:', err);
    return res.status(500).json({ error: 'Failed to fetch bills.' });
  }
}

// GET /bills/:id
async function getBillById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid bill ID.' });
    }

    const bill = await get(`${BILL_SELECT_QUERY} WHERE b.id = ?`, [id]);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found.' });
    }

    return res.status(200).json({ data: bill });
  } catch (err) {
    console.error('Error fetching bill:', err);
    return res.status(500).json({ error: 'Failed to fetch bill.' });
  }
}

// GET /bills/:id/download
async function downloadBill(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid bill ID.' });
    }

    const bill = await get('SELECT id, file_path FROM bills WHERE id = ?', [id]);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found.' });
    }

    if (!bill.file_path) {
      return res.status(404).json({ error: 'Bill file path is missing.' });
    }

    const absolutePath = resolveBillFilePath(bill.file_path);
    if (!absolutePath || !fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: 'Bill file not found on disk.' });
    }

    const fileName = path.basename(absolutePath);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    const readStream = fs.createReadStream(absolutePath);
    readStream.on('error', (streamErr) => {
      console.error('Error streaming bill file:', streamErr);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to download bill file.' });
      } else {
        res.end();
      }
    });
    readStream.pipe(res);
  } catch (err) {
    console.error('Error downloading bill:', err);
    return res.status(500).json({ error: 'Failed to download bill.' });
  }
}

module.exports = {
  getAllBills,
  getBillById,
  downloadBill,
};
