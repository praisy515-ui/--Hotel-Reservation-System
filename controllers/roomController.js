const { all, get, run } = require('../config/database');

const VALID_ROOM_STATUSES = ['available', 'occupied', 'maintenance'];
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function isValidDateString(dateStr) {
  if (!ISO_DATE_REGEX.test(dateStr)) return false;
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === dateStr;
}

const ROOM_SELECT_QUERY = `
  SELECT
    r.id,
    r.hotel_id,
    h.name AS hotel_name,
    h.city AS hotel_city,
    h.rating AS hotel_rating,
    r.room_type_id,
    rt.type_name AS room_type,
    rt.description AS room_type_description,
    rt.price_per_night,
    r.room_number,
    r.status
  FROM rooms r
  INNER JOIN hotels h ON r.hotel_id = h.id
  INNER JOIN room_types rt ON r.room_type_id = rt.id
`;

// POST /rooms
async function createRoom(req, res) {
  try {
    const { hotel_id, room_type_id, room_number, status } = req.body;

    const hotelId = parsePositiveInt(hotel_id);
    if (!hotelId) {
      return res.status(400).json({ error: 'A valid positive integer hotel_id is required.' });
    }

    const roomTypeId = parsePositiveInt(room_type_id);
    if (!roomTypeId) {
      return res.status(400).json({ error: 'A valid positive integer room_type_id is required.' });
    }

    if (room_number === undefined || room_number === null || !String(room_number).trim()) {
      return res.status(400).json({ error: 'room_number is required.' });
    }

    const roomStatus = status !== undefined ? String(status).trim().toLowerCase() : 'available';
    if (!VALID_ROOM_STATUSES.includes(roomStatus)) {
      return res.status(400).json({
        error: `Invalid status. Allowed values: ${VALID_ROOM_STATUSES.join(', ')}.`,
      });
    }

    const hotel = await get('SELECT id FROM hotels WHERE id = ?', [hotelId]);
    if (!hotel) {
      return res.status(404).json({ error: 'Referenced hotel not found.' });
    }

    const roomType = await get('SELECT id FROM room_types WHERE id = ?', [roomTypeId]);
    if (!roomType) {
      return res.status(404).json({ error: 'Referenced room type not found.' });
    }

    const result = await run(
      'INSERT INTO rooms (hotel_id, room_type_id, room_number, status) VALUES (?, ?, ?, ?)',
      [hotelId, roomTypeId, String(room_number).trim(), roomStatus]
    );

    const createdRoom = await get(`${ROOM_SELECT_QUERY} WHERE r.id = ?`, [result.id]);
    return res.status(201).json({
      message: 'Room created successfully.',
      data: createdRoom,
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT' && err.message.includes('UNIQUE')) {
      return res.status(409).json({
        error: 'A room with this room_number already exists in the selected hotel.',
      });
    }
    console.error('Error creating room:', err);
    return res.status(500).json({ error: 'Failed to create room.' });
  }
}

// GET /rooms
// Supports: hotelName, roomType, minPrice, maxPrice, checkIn, checkOut, sortBy (price|rating), order (asc|desc)
async function getAllRooms(req, res) {
  try {
    const {
      hotelName,
      roomType,
      minPrice,
      maxPrice,
      checkIn,
      checkOut,
      sortBy,
      order,
    } = req.query;

    const conditions = [];
    const params = [];

    if (hotelName !== undefined && hotelName.trim() !== '') {
      conditions.push('LOWER(h.name) LIKE LOWER(?)');
      params.push(`%${hotelName.trim()}%`);
    }

    if (roomType !== undefined && roomType.trim() !== '') {
      conditions.push('LOWER(rt.type_name) = LOWER(?)');
      params.push(roomType.trim());
    }

    let parsedMinPrice = null;
    if (minPrice !== undefined && minPrice !== '') {
      parsedMinPrice = Number(minPrice);
      if (Number.isNaN(parsedMinPrice) || parsedMinPrice < 0) {
        return res.status(400).json({ error: 'minPrice must be a non-negative number.' });
      }
      conditions.push('rt.price_per_night >= ?');
      params.push(parsedMinPrice);
    }

    let parsedMaxPrice = null;
    if (maxPrice !== undefined && maxPrice !== '') {
      parsedMaxPrice = Number(maxPrice);
      if (Number.isNaN(parsedMaxPrice) || parsedMaxPrice < 0) {
        return res.status(400).json({ error: 'maxPrice must be a non-negative number.' });
      }
      conditions.push('rt.price_per_night <= ?');
      params.push(parsedMaxPrice);
    }

    if (parsedMinPrice !== null && parsedMaxPrice !== null && parsedMinPrice > parsedMaxPrice) {
      return res.status(400).json({ error: 'minPrice cannot be greater than maxPrice.' });
    }

    // Validate date range filter if either date is provided
    const hasCheckIn = checkIn !== undefined && checkIn !== '';
    const hasCheckOut = checkOut !== undefined && checkOut !== '';
    if (hasCheckIn || hasCheckOut) {
      if (!hasCheckIn || !hasCheckOut) {
        return res.status(400).json({
          error: 'Both checkIn and checkOut query parameters are required when filtering by dates.',
        });
      }
      if (!isValidDateString(checkIn) || !isValidDateString(checkOut)) {
        return res.status(400).json({
          error: 'checkIn and checkOut must be valid dates in YYYY-MM-DD format.',
        });
      }
      if (checkOut <= checkIn) {
        return res.status(400).json({
          error: 'checkOut date must be after checkIn date.',
        });
      }

      // Exclude rooms under maintenance or with overlapping confirmed/checked_in reservations
      conditions.push("r.status != 'maintenance'");
      conditions.push(`
        NOT EXISTS (
          SELECT 1
          FROM reservations res
          WHERE res.room_id = r.id
            AND res.status IN ('confirmed', 'checked_in')
            AND res.check_in_date < ?
            AND res.check_out_date > ?
        )
      `);
      params.push(checkOut, checkIn);
    }

    // Validate sorting parameters using an explicit allow-list
    let orderByClause = 'ORDER BY r.id ASC';
    if (sortBy !== undefined && sortBy !== '') {
      const normalizedSort = sortBy.trim().toLowerCase();
      const sortColumnMap = {
        price: 'rt.price_per_night',
        rating: 'h.rating',
      };
      if (!sortColumnMap[normalizedSort]) {
        return res.status(400).json({
          error: "Invalid sortBy parameter. Allowed values: 'price' or 'rating'.",
        });
      }

      let sortDirection = 'ASC';
      if (order !== undefined && order !== '') {
        const normalizedOrder = order.trim().toLowerCase();
        if (normalizedOrder !== 'asc' && normalizedOrder !== 'desc') {
          return res.status(400).json({
            error: "Invalid order parameter. Allowed values: 'asc' or 'desc'.",
          });
        }
        sortDirection = normalizedOrder.toUpperCase();
      }

      orderByClause = `ORDER BY ${sortColumnMap[normalizedSort]} ${sortDirection}, r.id ASC`;
    } else if (order !== undefined && order !== '') {
      const normalizedOrder = order.trim().toLowerCase();
      if (normalizedOrder !== 'asc' && normalizedOrder !== 'desc') {
        return res.status(400).json({
          error: "Invalid order parameter. Allowed values: 'asc' or 'desc'.",
        });
      }
      orderByClause = `ORDER BY r.id ${normalizedOrder.toUpperCase()}`;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `${ROOM_SELECT_QUERY} ${whereClause} ${orderByClause}`;

    const rooms = await all(sql, params);
    return res.status(200).json({
      count: rooms.length,
      data: rooms,
    });
  } catch (err) {
    console.error('Error fetching rooms:', err);
    return res.status(500).json({ error: 'Failed to fetch rooms.' });
  }
}

// GET /rooms/:id
async function getRoomById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid room ID.' });
    }

    const room = await get(`${ROOM_SELECT_QUERY} WHERE r.id = ?`, [id]);
    if (!room) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    return res.status(200).json({ data: room });
  } catch (err) {
    console.error('Error fetching room:', err);
    return res.status(500).json({ error: 'Failed to fetch room.' });
  }
}

// PUT /rooms/:id
async function updateRoom(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid room ID.' });
    }

    const existing = await get('SELECT * FROM rooms WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    const { hotel_id, room_type_id, room_number, status } = req.body;

    let updatedHotelId = existing.hotel_id;
    if (hotel_id !== undefined) {
      const parsed = parsePositiveInt(hotel_id);
      if (!parsed) {
        return res.status(400).json({ error: 'hotel_id must be a positive integer.' });
      }
      const hotel = await get('SELECT id FROM hotels WHERE id = ?', [parsed]);
      if (!hotel) {
        return res.status(404).json({ error: 'Referenced hotel not found.' });
      }
      updatedHotelId = parsed;
    }

    let updatedRoomTypeId = existing.room_type_id;
    if (room_type_id !== undefined) {
      const parsed = parsePositiveInt(room_type_id);
      if (!parsed) {
        return res.status(400).json({ error: 'room_type_id must be a positive integer.' });
      }
      const roomType = await get('SELECT id FROM room_types WHERE id = ?', [parsed]);
      if (!roomType) {
        return res.status(404).json({ error: 'Referenced room type not found.' });
      }
      updatedRoomTypeId = parsed;
    }

    const updatedRoomNumber =
      room_number !== undefined ? String(room_number).trim() : existing.room_number;
    if (!updatedRoomNumber) {
      return res.status(400).json({ error: 'room_number cannot be empty.' });
    }

    let updatedStatus = existing.status;
    if (status !== undefined) {
      const normalized = String(status).trim().toLowerCase();
      if (!VALID_ROOM_STATUSES.includes(normalized)) {
        return res.status(400).json({
          error: `Invalid status. Allowed values: ${VALID_ROOM_STATUSES.join(', ')}.`,
        });
      }
      updatedStatus = normalized;
    }

    await run(
      'UPDATE rooms SET hotel_id = ?, room_type_id = ?, room_number = ?, status = ? WHERE id = ?',
      [updatedHotelId, updatedRoomTypeId, updatedRoomNumber, updatedStatus, id]
    );

    const updatedRoom = await get(`${ROOM_SELECT_QUERY} WHERE r.id = ?`, [id]);
    return res.status(200).json({
      message: 'Room updated successfully.',
      data: updatedRoom,
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT' && err.message.includes('UNIQUE')) {
      return res.status(409).json({
        error: 'A room with this room_number already exists in the selected hotel.',
      });
    }
    console.error('Error updating room:', err);
    return res.status(500).json({ error: 'Failed to update room.' });
  }
}

module.exports = {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
};
