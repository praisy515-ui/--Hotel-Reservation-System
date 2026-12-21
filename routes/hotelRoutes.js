const express = require('express');
const {
  createHotel,
  getAllHotels,
  getHotelById,
  updateHotel,
} = require('../controllers/hotelController');

const router = express.Router();

router.post('/', createHotel);
router.get('/', getAllHotels);
router.get('/:id', getHotelById);
router.put('/:id', updateHotel);

module.exports = router;
