const { all, get, run, withTransaction } = require('../config/database');

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_REGEX.test(dateStr)) return false;
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === dateStr;
}

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const RESERVATION_SELECT_QUERY = `
  SELECT
    res.id,
    res.guest_name,
    res.room_id,
    r.room_number,
    h.id AS hotel_id,
    h.name AS hotel_name,
    rt.type_name AS room_type,
    rt.price_per_night,
    res.check_in_date,
    res.check_out_date,
    res.status
  FROM reservations res
  INNER JOIN rooms r ON res.room_id = r.id
  INNER JOIN hotels h ON r.hotel_id = h.id
  INNER JOIN room_types rt ON r.room_type_id = rt.id
`;

// POST /reservations
async function createReservation(req, res) {
  try {
    const { guest_name, room_id, check_in_date, check_out_date } = req.body;

    if (!guest_name || typeof guest_name !== 'string' || !guest_name.trim()) {
      return res.status(400).json({ error: 'guest_name is required.' });
    }

    const roomId = parsePositiveInt(room_id);
    if (!roomId) {
      return res.status(400).json({ error: 'A valid positive integer room_id is required.' });
    }

    if (!isValidDateString(check_in_date) || !isValidDateString(check_out_date)) {
      return res.status(400).json({
        error: 'check_in_date and check_out_date must be valid dates in YYYY-MM-DD format.',
      });
    }

    if (check_out_date <= check_in_date) {
      return res.status(400).json({
        error: 'check_out_date must be after check_in_date.',
      });
    }

    const createdReservation = await withTransaction(async () => {
      const room = await get('SELECT id, status FROM rooms WHERE id = ?', [roomId]);
      if (!room) {
        throw createHttpError(404, 'Room not found.');
      }

      if (room.status === 'maintenance') {
        throw createHttpError(409, 'Room is currently under maintenance and cannot be booked.');
      }

      // Check for overlapping active reservations (cancelled and checked_out do not block)
      const conflict = await get(
        `
          SELECT id, check_in_date, check_out_date, status
          FROM reservations
          WHERE room_id = ?
            AND status IN ('confirmed', 'checked_in')
            AND check_in_date < ?
            AND check_out_date > ?
          LIMIT 1
        `,
        [roomId, check_out_date, check_in_date]
      );

      if (conflict) {
        throw createHttpError(
          409,
          `Room is already reserved for overlapping dates (${conflict.check_in_date} to ${conflict.check_out_date}).`
        );
      }

      const result = await run(
        `
          INSERT INTO reservations (guest_name, room_id, check_in_date, check_out_date, status)
          VALUES (?, ?, ?, ?, 'confirmed')
        `,
        [guest_name.trim(), roomId, check_in_date, check_out_date]
      );

      return get(`${RESERVATION_SELECT_QUERY} WHERE res.id = ?`, [result.id]);
    });

    return res.status(201).json({
      message: 'Reservation created successfully.',
      data: createdReservation,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Error creating reservation:', err);
    return res.status(500).json({ error: 'Failed to create reservation.' });
  }
}

// GET /reservations
async function getAllReservations(req, res) {
  try {
    const reservations = await all(`${RESERVATION_SELECT_QUERY} ORDER BY res.id ASC`);
    return res.status(200).json({
      count: reservations.length,
      data: reservations,
    });
  } catch (err) {
    console.error('Error fetching reservations:', err);
    return res.status(500).json({ error: 'Failed to fetch reservations.' });
  }
}

// GET /reservations/:id
async function getReservationById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid reservation ID.' });
    }

    const reservation = await get(`${RESERVATION_SELECT_QUERY} WHERE res.id = ?`, [id]);
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }

    return res.status(200).json({ data: reservation });
  } catch (err) {
    console.error('Error fetching reservation:', err);
    return res.status(500).json({ error: 'Failed to fetch reservation.' });
  }
}

// PATCH /reservations/:id/cancel
async function cancelReservation(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid reservation ID.' });
    }

    const updatedReservation = await withTransaction(async () => {
      const existing = await get('SELECT id, status FROM reservations WHERE id = ?', [id]);
      if (!existing) {
        throw createHttpError(404, 'Reservation not found.');
      }

      if (existing.status !== 'confirmed') {
        throw createHttpError(
          409,
          `Reservation cannot be cancelled because its current status is '${existing.status}'.`
        );
      }

      await run("UPDATE reservations SET status = 'cancelled' WHERE id = ?", [id]);
      return get(`${RESERVATION_SELECT_QUERY} WHERE res.id = ?`, [id]);
    });

    return res.status(200).json({
      message: 'Reservation cancelled successfully.',
      data: updatedReservation,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Error cancelling reservation:', err);
    return res.status(500).json({ error: 'Failed to cancel reservation.' });
  }
}

module.exports = {
  createReservation,
  getAllReservations,
  getReservationById,
  cancelReservation,
};
