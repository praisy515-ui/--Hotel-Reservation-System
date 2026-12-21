const fs = require('fs');
const path = require('path');

const defaultBillsDir = path.join(__dirname, '..', 'bills');
const BILLS_DIR = process.env.BILLS_DIR ? path.resolve(process.env.BILLS_DIR) : defaultBillsDir;
const isCustomBillsDir = path.resolve(BILLS_DIR) !== path.resolve(defaultBillsDir);

function calculateNights(checkInDate, checkOutDate) {
  const start = new Date(`${checkInDate}T00:00:00Z`);
  const end = new Date(`${checkOutDate}T00:00:00Z`);
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function formatBillText({
  billId,
  hotelName,
  guestName,
  roomNumber,
  roomType,
  checkInDate,
  checkOutDate,
  numNights,
  nightlyRate,
  totalAmount,
  generatedDate,
}) {
  return [
    '========================================',
    '        HOTEL RESERVATION BILL          ',
    '========================================',
    `Bill ID        : ${billId}`,
    `Hotel Name     : ${hotelName}`,
    `Guest Name     : ${guestName}`,
    `Room Number    : ${roomNumber}`,
    `Room Type      : ${roomType}`,
    `Check-in Date  : ${checkInDate}`,
    `Check-out Date : ${checkOutDate}`,
    `Number of Nights: ${numNights}`,
    `Price per Night: Rs. ${Number(nightlyRate).toFixed(2)}`,
    '----------------------------------------',
    `Total Amount   : Rs. ${Number(totalAmount).toFixed(2)}`,
    '----------------------------------------',
    `Generated Date : ${generatedDate}`,
    '========================================',
    '  Thank you for staying with us!        ',
    '========================================',
    '',
  ].join('\n');
}

async function generateBillFile(billDetails) {
  if (!fs.existsSync(BILLS_DIR)) {
    fs.mkdirSync(BILLS_DIR, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `bill_${billDetails.billId}_stay_${billDetails.stayId}_${timestamp}.txt`;
  const absolutePath = path.join(BILLS_DIR, fileName);
  const storedPath = isCustomBillsDir
    ? absolutePath
    : path.join('bills', fileName).replace(/\\/g, '/');

  const content = formatBillText(billDetails);
  await fs.promises.writeFile(absolutePath, content, 'utf8');

  return { fileName, absolutePath, relativePath: storedPath };
}

function resolveBillFilePath(storedPath) {
  if (!storedPath) return null;
  if (path.isAbsolute(storedPath)) return storedPath;
  const candidateInConfiguredDir = path.join(BILLS_DIR, path.basename(storedPath));
  if (fs.existsSync(candidateInConfiguredDir)) return candidateInConfiguredDir;
  return path.resolve(__dirname, '..', storedPath);
}

module.exports = {
  BILLS_DIR,
  calculateNights,
  formatBillText,
  generateBillFile,
  resolveBillFilePath,
};
