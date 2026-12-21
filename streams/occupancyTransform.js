const { Transform } = require('stream');

function parseUtcDate(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`);
}

function calculateDaysBetween(startStr, endStr) {
  const diffMs = parseUtcDate(endStr).getTime() - parseUtcDate(startStr).getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function calculateOverlapNights(stayStart, stayEnd, monthStart, monthEndExclusive) {
  const overlapStart = stayStart > monthStart ? stayStart : monthStart;
  const overlapEnd = stayEnd < monthEndExclusive ? stayEnd : monthEndExclusive;
  if (overlapEnd <= overlapStart) return 0;
  return calculateDaysBetween(overlapStart, overlapEnd);
}

/**
 * Custom Transform stream (objectMode) that consumes stay records,
 * counts occupied room nights strictly within the target month,
 * groups them by room type, and emits per-room-type occupancy summaries.
 */
class OccupancyTransform extends Transform {
  constructor({ monthStart, monthEndExclusive, daysInMonth, roomTypeInventory }) {
    super({ objectMode: true });
    this.monthStart = monthStart;
    this.monthEndExclusive = monthEndExclusive;
    this.daysInMonth = daysInMonth;

    // Seed accumulator map with every room type so 0-occupancy types still appear
    this.summaryByType = new Map();
    for (const item of roomTypeInventory) {
      this.summaryByType.set(item.room_type, {
        room_type: item.room_type,
        total_rooms: item.total_rooms,
        available_room_nights: item.total_rooms * daysInMonth,
        occupied_room_nights: 0,
      });
    }
  }

  _transform(stayRecord, _encoding, callback) {
    try {
      const nights = calculateOverlapNights(
        stayRecord.check_in_date,
        stayRecord.check_out_date,
        this.monthStart,
        this.monthEndExclusive
      );

      if (nights > 0 && this.summaryByType.has(stayRecord.room_type)) {
        const entry = this.summaryByType.get(stayRecord.room_type);
        entry.occupied_room_nights += nights;
      }

      callback();
    } catch (err) {
      callback(err);
    }
  }

  _flush(callback) {
    try {
      for (const entry of this.summaryByType.values()) {
        const occupancyPercentage =
          entry.available_room_nights > 0
            ? Number(((entry.occupied_room_nights / entry.available_room_nights) * 100).toFixed(2))
            : 0;

        this.push({
          room_type: entry.room_type,
          total_rooms: entry.total_rooms,
          available_room_nights: entry.available_room_nights,
          occupied_room_nights: entry.occupied_room_nights,
          occupancy_percentage: occupancyPercentage,
        });
      }
      callback();
    } catch (err) {
      callback(err);
    }
  }
}

module.exports = {
  OccupancyTransform,
  calculateOverlapNights,
};
