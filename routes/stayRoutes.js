const express = require('express');
const {
  checkIn,
  checkOut,
  getAllStays,
} = require('../controllers/stayController');

const router = express.Router();

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/', getAllStays);

module.exports = router;
