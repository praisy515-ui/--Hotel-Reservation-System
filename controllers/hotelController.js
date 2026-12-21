const { all, get, run } = require('../config/database');

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

// POST /hotels
async function createHotel(req, res) {
  try {
    const { name, address, city, rating } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Hotel name is required.' });
    }
    if (!address || typeof address !== 'string' || !address.trim()) {
      return res.status(400).json({ error: 'Hotel address is required.' });
    }
    if (!city || typeof city !== 'string' || !city.trim()) {
      return res.status(400).json({ error: 'Hotel city is required.' });
    }

    let parsedRating = null;
    if (rating !== undefined && rating !== null && rating !== '') {
      parsedRating = Number(rating);
      if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
        return res.status(400).json({ error: 'Rating must be a number between 0 and 5.' });
      }
    }

    const result = await run(
      'INSERT INTO hotels (name, address, city, rating) VALUES (?, ?, ?, ?)',
      [name.trim(), address.trim(), city.trim(), parsedRating]
    );

    const createdHotel = await get('SELECT * FROM hotels WHERE id = ?', [result.id]);
    return res.status(201).json({
      message: 'Hotel created successfully.',
      data: createdHotel,
    });
  } catch (err) {
    console.error('Error creating hotel:', err);
    return res.status(500).json({ error: 'Failed to create hotel.' });
  }
}

// GET /hotels
async function getAllHotels(req, res) {
  try {
    const hotels = await all('SELECT * FROM hotels ORDER BY id ASC');
    return res.status(200).json({
      count: hotels.length,
      data: hotels,
    });
  } catch (err) {
    console.error('Error fetching hotels:', err);
    return res.status(500).json({ error: 'Failed to fetch hotels.' });
  }
}

// GET /hotels/:id
async function getHotelById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid hotel ID.' });
    }

    const hotel = await get('SELECT * FROM hotels WHERE id = ?', [id]);
    if (!hotel) {
      return res.status(404).json({ error: 'Hotel not found.' });
    }

    return res.status(200).json({ data: hotel });
  } catch (err) {
    console.error('Error fetching hotel:', err);
    return res.status(500).json({ error: 'Failed to fetch hotel.' });
  }
}

// PUT /hotels/:id
async function updateHotel(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid hotel ID.' });
    }

    const existing = await get('SELECT * FROM hotels WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Hotel not found.' });
    }

    const { name, address, city, rating } = req.body;

    const updatedName = name !== undefined ? String(name).trim() : existing.name;
    const updatedAddress = address !== undefined ? String(address).trim() : existing.address;
    const updatedCity = city !== undefined ? String(city).trim() : existing.city;

    if (!updatedName || !updatedAddress || !updatedCity) {
      return res.status(400).json({ error: 'name, address, and city cannot be empty.' });
    }

    let updatedRating = existing.rating;
    if (rating !== undefined) {
      if (rating === null || rating === '') {
        updatedRating = null;
      } else {
        const parsed = Number(rating);
        if (Number.isNaN(parsed) || parsed < 0 || parsed > 5) {
          return res.status(400).json({ error: 'Rating must be a number between 0 and 5.' });
        }
        updatedRating = parsed;
      }
    }

    await run(
      'UPDATE hotels SET name = ?, address = ?, city = ?, rating = ? WHERE id = ?',
      [updatedName, updatedAddress, updatedCity, updatedRating, id]
    );

    const updatedHotel = await get('SELECT * FROM hotels WHERE id = ?', [id]);
    return res.status(200).json({
      message: 'Hotel updated successfully.',
      data: updatedHotel,
    });
  } catch (err) {
    console.error('Error updating hotel:', err);
    return res.status(500).json({ error: 'Failed to update hotel.' });
  }
}

module.exports = {
  createHotel,
  getAllHotels,
  getHotelById,
  updateHotel,
};
