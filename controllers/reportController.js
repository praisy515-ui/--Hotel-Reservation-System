const { Readable, Writable } = require('stream');
const { pipeline } = require('stream/promises');
const { db, all, get } = require('../config/database');
const { OccupancyTransform } = require('../streams/occupancyTransform');

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function getMonthBoundaries(monthStr) {
  const [yearStr, monthNumStr] = monthStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthNumStr); // 1-12

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthStart = `${yearStr}-${monthNumStr}-01`;

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const monthEndExclusive = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

  return { monthStart, monthEndExclusive, daysInMonth };
}

/**
 * Creates a Readable stream that streams matching stay records
 * directly from SQLite row by row using db.each().
 */
function createStaysReadableStream(sql, params) {
  let started = false;
  return new Readable({
    objectMode: true,
    read() {
      if (started) return;
      started = true;

      db.each(
        sql,
        params,
        (err, row) => {
          if (err) {
            this.destroy(err);
            return;
          }
          this.push(row);
        },
        (err) => {
          if (err) {
            this.destroy(err);
            return;
          }
          this.push(null);
        }
      );
    },
  });
}

// GET /reports/occupancy?month=YYYY-MM&hotelId=<optional>
async function getOccupancyReport(req, res) {
  try {
    const { month, hotelId } = req.query;

    if (!month || !MONTH_REGEX.test(month)) {
      return res.status(400).json({
        error: 'A valid month query parameter in YYYY-MM format is required (e.g., ?month=2026-12).',
      });
    }

    let parsedHotelId = null;
    if (hotelId !== undefined && hotelId !== '') {
      parsedHotelId = parsePositiveInt(hotelId);
      if (!parsedHotelId) {
        return res.status(400).json({ error: 'hotelId must be a valid positive integer.' });
      }
      const hotel = await get('SELECT id, name FROM hotels WHERE id = ?', [parsedHotelId]);
      if (!hotel) {
        return res.status(404).json({ error: 'Hotel not found.' });
      }
    }

    const { monthStart, monthEndExclusive, daysInMonth } = getMonthBoundaries(month);

    // Fetch actual room inventory grouped by room type (optionally scoped to one hotel)
    const inventoryParams = [];
    let inventoryWhere = '';
    if (parsedHotelId !== null) {
      inventoryWhere = 'WHERE r.hotel_id = ?';
      inventoryParams.push(parsedHotelId);
    }

    const roomTypeInventory = await all(
      `
        SELECT
          rt.type_name AS room_type,
          COUNT(r.id) AS total_rooms
        FROM rooms r
        INNER JOIN room_types rt ON r.room_type_id = rt.id
        ${inventoryWhere}
        GROUP BY rt.id, rt.type_name
        ORDER BY rt.id ASC
      `,
      inventoryParams
    );

    // Query stays overlapping [monthStart, monthEndExclusive)
    const stayParams = [monthEndExclusive, monthStart];
    let hotelFilter = '';
    if (parsedHotelId !== null) {
      hotelFilter = 'AND r.hotel_id = ?';
      stayParams.push(parsedHotelId);
    }

    const staysSql = `
      SELECT
        s.id AS stay_id,
        h.id AS hotel_id,
        h.name AS hotel_name,
        rt.type_name AS room_type,
        res.check_in_date,
        res.check_out_date,
        s.status AS stay_status
      FROM stays s
      INNER JOIN reservations res ON s.reservation_id = res.id
      INNER JOIN rooms r ON res.room_id = r.id
      INNER JOIN hotels h ON r.hotel_id = h.id
      INNER JOIN room_types rt ON r.room_type_id = rt.id
      WHERE res.check_in_date < ?
        AND res.check_out_date > ?
        ${hotelFilter}
    `;

    const reportRows = [];
    const readable = createStaysReadableStream(staysSql, stayParams);
    const transform = new OccupancyTransform({
      monthStart,
      monthEndExclusive,
      daysInMonth,
      roomTypeInventory,
    });
    const writable = new Writable({
      objectMode: true,
      write(chunk, _encoding, callback) {
        reportRows.push(chunk);
        callback();
      },
    });

    await pipeline(readable, transform, writable);

    return res.status(200).json({
      month,
      days_in_month: daysInMonth,
      hotel_id: parsedHotelId,
      data: reportRows,
    });
  } catch (err) {
    console.error('Error generating occupancy report:', err);
    return res.status(500).json({ error: 'Failed to generate occupancy report.' });
  }
}

module.exports = {
  getOccupancyReport,
};
