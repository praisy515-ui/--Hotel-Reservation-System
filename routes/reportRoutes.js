const express = require('express');
const { getOccupancyReport } = require('../controllers/reportController');

const router = express.Router();

router.get('/occupancy', getOccupancyReport);

module.exports = router;
