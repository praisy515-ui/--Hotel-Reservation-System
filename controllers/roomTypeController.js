const { all, get, run } = require('../config/database');

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

// POST /room-types
async function createRoomType(req, res) {
  try {
    const { type_name, description, price_per_night } = req.body;

    if (!type_name || typeof type_name !== 'string' || !type_name.trim()) {
      return res.status(400).json({ error: 'type_name is required.' });
    }

    const price = Number(price_per_night);
    if (
      price_per_night === undefined ||
      price_per_night === null ||
      price_per_night === '' ||
      Number.isNaN(price) ||
      price <= 0
    ) {
      return res.status(400).json({ error: 'price_per_night must be a positive number.' });
    }

    const result = await run(
      'INSERT INTO room_types (type_name, description, price_per_night) VALUES (?, ?, ?)',
      [type_name.trim(), description ? String(description).trim() : null, price]
    );

    const created = await get('SELECT * FROM room_types WHERE id = ?', [result.id]);
    return res.status(201).json({
      message: 'Room type created successfully.',
      data: created,
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT' && err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'A room type with that name already exists.' });
    }
    console.error('Error creating room type:', err);
    return res.status(500).json({ error: 'Failed to create room type.' });
  }
}

// GET /room-types
async function getAllRoomTypes(req, res) {
  try {
    const roomTypes = await all('SELECT * FROM room_types ORDER BY id ASC');
    return res.status(200).json({
      count: roomTypes.length,
      data: roomTypes,
    });
  } catch (err) {
    console.error('Error fetching room types:', err);
    return res.status(500).json({ error: 'Failed to fetch room types.' });
  }
}

// PUT /room-types/:id
async function updateRoomType(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid room type ID.' });
    }

    const existing = await get('SELECT * FROM room_types WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Room type not found.' });
    }

    const { type_name, description, price_per_night } = req.body;

    const updatedName =
      type_name !== undefined ? String(type_name).trim() : existing.type_name;
    if (!updatedName) {
      return res.status(400).json({ error: 'type_name cannot be empty.' });
    }

    const updatedDescription =
      description !== undefined
        ? description === null
          ? null
          : String(description).trim()
        : existing.description;

    let updatedPrice = existing.price_per_night;
    if (price_per_night !== undefined) {
      const parsed = Number(price_per_night);
      if (price_per_night === null || price_per_night === '' || Number.isNaN(parsed) || parsed <= 0) {
        return res.status(400).json({ error: 'price_per_night must be a positive number.' });
      }
      updatedPrice = parsed;
    }

    await run(
      'UPDATE room_types SET type_name = ?, description = ?, price_per_night = ? WHERE id = ?',
      [updatedName, updatedDescription, updatedPrice, id]
    );

    const updated = await get('SELECT * FROM room_types WHERE id = ?', [id]);
    return res.status(200).json({
      message: 'Room type updated successfully.',
      data: updated,
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT' && err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'A room type with that name already exists.' });
    }
    console.error('Error updating room type:', err);
    return res.status(500).json({ error: 'Failed to update room type.' });
  }
}

module.exports = {
  createRoomType,
  getAllRoomTypes,
  updateRoomType,
};
