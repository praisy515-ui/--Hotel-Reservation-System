const express = require('express');
const {
  getAllBills,
  getBillById,
  downloadBill,
} = require('../controllers/billController');

const router = express.Router();

router.get('/', getAllBills);
router.get('/:id', getBillById);
router.get('/:id/download', downloadBill);

module.exports = router;
