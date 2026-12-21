const express = require('express');
const {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
} = require('../controllers/roomController');

const router = express.Router();

router.post('/', createRoom);
router.get('/', getAllRooms);
router.get('/:id', getRoomById);
router.put('/:id', updateRoom);

module.exports = router;
