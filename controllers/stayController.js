const { all, get, run, withTransaction } = require('../config/database');
const { calculateNights, generateBillFile } = require('../services/billService');

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const STAY_SELECT_QUERY = `
  SELECT
    s.id,
    s.reservation_id,
    res.guest_name,
    res.room_id,
    r.room_number,
    r.status AS room_status,
    h.id AS hotel_id,
    h.name AS hotel_name,
    rt.type_name AS room_type,
    rt.price_per_night,
    res.check_in_date,
    res.check_out_date,
    res.status AS reservation_status,
    s.actual_check_in,
    s.actual_check_out,
    s.status
  FROM stays s
  INNER JOIN reservations res ON s.reservation_id = res.id
  INNER JOIN rooms r ON res.room_id = r.id
  INNER JOIN hotels h ON r.hotel_id = h.id
  INNER JOIN room_types rt ON r.room_type_id = rt.id
`;

// POST /stays/check-in
async function checkIn(req, res) {
  try {
    const reservationId = parsePositiveInt(req.body.reservation_id);
    if (!reservationId) {
      return res.status(400).json({ error: 'A valid positive integer reservation_id is required.' });
    }

    const stay = await withTransaction(async () => {
      const reservation = await get(
        'SELECT id, room_id, status FROM reservations WHERE id = ?',
        [reservationId]
      );

      if (!reservation) {
        throw createHttpError(404, 'Reservation not found.');
      }

      if (reservation.status !== 'confirmed') {
        throw createHttpError(
          409,
          `Reservation is not eligible for check-in because its current status is '${reservation.status}'.`
        );
      }

      const existingStay = await get(
        'SELECT id FROM stays WHERE reservation_id = ?',
        [reservationId]
      );
      if (existingStay) {
        throw createHttpError(409, 'Guest has already checked in for this reservation.');
      }

      const now = new Date().toISOString();
      const result = await run(
        "INSERT INTO stays (reservation_id, actual_check_in, status) VALUES (?, ?, 'active')",
        [reservationId, now]
      );

      await run(
        "UPDATE reservations SET status = 'checked_in' WHERE id = ?",
        [reservationId]
      );

      await run(
        "UPDATE rooms SET status = 'occupied' WHERE id = ?",
        [reservation.room_id]
      );

      return get(`${STAY_SELECT_QUERY} WHERE s.id = ?`, [result.id]);
    });

    return res.status(201).json({
      message: 'Guest checked in successfully.',
      data: stay,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Error during check-in:', err);
    return res.status(500).json({ error: 'Failed to check in guest.' });
  }
}

// POST /stays/check-out
async function checkOut(req, res) {
  try {
    const stayId = parsePositiveInt(req.body.stay_id);
    if (!stayId) {
      return res.status(400).json({ error: 'A valid positive integer stay_id is required.' });
    }

    const { updatedStay, generatedBill } = await withTransaction(async () => {
      const stay = await get(
        `
          SELECT
            s.id,
            s.reservation_id,
            s.status,
            res.guest_name,
            res.room_id,
            res.check_in_date,
            res.check_out_date,
            r.room_number,
            h.name AS hotel_name,
            rt.type_name AS room_type,
            rt.price_per_night
          FROM stays s
          INNER JOIN reservations res ON s.reservation_id = res.id
          INNER JOIN rooms r ON res.room_id = r.id
          INNER JOIN hotels h ON r.hotel_id = h.id
          INNER JOIN room_types rt ON r.room_type_id = rt.id
          WHERE s.id = ?
        `,
        [stayId]
      );

      if (!stay) {
        throw createHttpError(404, 'Stay not found.');
      }

      if (stay.status !== 'active') {
        throw createHttpError(
          409,
          `Stay cannot be checked out because its current status is '${stay.status}'.`
        );
      }

      const existingBill = await get('SELECT id FROM bills WHERE stay_id = ?', [stayId]);
      if (existingBill) {
        throw createHttpError(409, 'A bill has already been generated for this stay.');
      }

      const now = new Date().toISOString();
      const numNights = calculateNights(stay.check_in_date, stay.check_out_date);
      const nightlyRate = Number(stay.price_per_night);
      const totalAmount = numNights * nightlyRate;

      await run(
        "UPDATE stays SET actual_check_out = ?, status = 'completed' WHERE id = ?",
        [now, stayId]
      );

      await run(
        "UPDATE reservations SET status = 'checked_out' WHERE id = ?",
        [stay.reservation_id]
      );

      await run(
        "UPDATE rooms SET status = 'available' WHERE id = ?",
        [stay.room_id]
      );

      // Insert bill record first to obtain the auto-incremented Bill ID
      const billInsert = await run(
        `
          INSERT INTO bills (stay_id, num_nights, nightly_rate, total_amount, file_path)
          VALUES (?, ?, ?, ?, NULL)
        `,
        [stayId, numNights, nightlyRate, totalAmount]
      );

      const { relativePath } = await generateBillFile({
        billId: billInsert.id,
        stayId,
        hotelName: stay.hotel_name,
        guestName: stay.guest_name,
        roomNumber: stay.room_number,
        roomType: stay.room_type,
        checkInDate: stay.check_in_date,
        checkOutDate: stay.check_out_date,
        numNights,
        nightlyRate,
        totalAmount,
        generatedDate: now,
      });

      await run('UPDATE bills SET file_path = ? WHERE id = ?', [relativePath, billInsert.id]);

      const fetchedStay = await get(`${STAY_SELECT_QUERY} WHERE s.id = ?`, [stayId]);
      const fetchedBill = await get('SELECT * FROM bills WHERE id = ?', [billInsert.id]);

      return { updatedStay: fetchedStay, generatedBill: fetchedBill };
    });

    return res.status(200).json({
      message: 'Guest checked out and bill generated successfully.',
      data: updatedStay,
      bill: generatedBill,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Error during check-out:', err);
    return res.status(500).json({ error: 'Failed to check out guest.' });
  }
}

// GET /stays
async function getAllStays(req, res) {
  try {
    const stays = await all(`${STAY_SELECT_QUERY} ORDER BY s.id ASC`);
    return res.status(200).json({
      count: stays.length,
      data: stays,
    });
  } catch (err) {
    console.error('Error fetching stays:', err);
    return res.status(500).json({ error: 'Failed to fetch stays.' });
  }
}

module.exports = {
  checkIn,
  checkOut,
  getAllStays,
};
