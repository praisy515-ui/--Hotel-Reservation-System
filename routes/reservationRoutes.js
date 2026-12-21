const express = require('express');
const {
  createReservation,
  getAllReservations,
  getReservationById,
  cancelReservation,
} = require('../controllers/reservationController');

const router = express.Router();

router.post('/', createReservation);
router.get('/', getAllReservations);
router.get('/:id', getReservationById);
router.patch('/:id/cancel', cancelReservation);

module.exports = router;
