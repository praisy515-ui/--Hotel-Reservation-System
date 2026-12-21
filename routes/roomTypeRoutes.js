const express = require('express');
const {
  createRoomType,
  getAllRoomTypes,
  updateRoomType,
} = require('../controllers/roomTypeController');

const router = express.Router();

router.post('/', createRoomType);
router.get('/', getAllRoomTypes);
router.put('/:id', updateRoomType);

module.exports = router;
