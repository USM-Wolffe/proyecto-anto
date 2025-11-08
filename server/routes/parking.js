const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/parking-lots?bbox=minLat,minLng,maxLat,maxLng
router.get('/', async (req, res) => {
  try {
    const { bbox } = req.query;
    
    if (!bbox) {
      // If no bbox, return all parking lots
      const lots = await db.getAllParkingLots();
      return res.json(lots);
    }
    
    const [minLat, minLng, maxLat, maxLng] = bbox.split(',').map(parseFloat);
    
    if (isNaN(minLat) || isNaN(minLng) || isNaN(maxLat) || isNaN(maxLng)) {
      return res.status(400).json({ error: 'Invalid bbox format. Use: minLat,minLng,maxLat,maxLng' });
    }
    
    const lots = await db.getParkingLotsByBBox(minLat, minLng, maxLat, maxLng);
    res.json(lots);
  } catch (error) {
    console.error('Error fetching parking lots:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/parking-lots/:id
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid parking lot ID' });
    }
    
    const lot = await db.getParkingLotById(id);
    
    if (!lot) {
      return res.status(404).json({ error: 'Parking lot not found' });
    }
    
    // Get individual spaces
    const spaces = await db.getParkingSpacesByLotId(id);
    
    res.json({
      ...lot,
      spaces
    });
  } catch (error) {
    console.error('Error fetching parking lot:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/parking-lots/:id/reserve
router.post('/:id/reserve', async (req, res) => {
  try {
    const parkingLotId = parseInt(req.params.id);
    const { name, email, phone, startTime, endTime } = req.body;
    
    if (isNaN(parkingLotId)) {
      return res.status(400).json({ error: 'Invalid parking lot ID' });
    }
    
    if (!name || !email || !startTime || !endTime) {
      return res.status(400).json({ error: 'Missing required fields: name, email, startTime, endTime' });
    }
    
    // Get a free space from this parking lot
    const freeSpace = await db.getFreeSpaceByLotId(parkingLotId);
    
    if (!freeSpace) {
      return res.status(409).json({ error: 'No hay espacios disponibles en este estacionamiento' });
    }
    
    // Create reservation
    const result = await db.createReservation(
      freeSpace.id,
      parkingLotId,
      { name, email, phone: phone || null },
      startTime,
      endTime
    );
    
    res.json({
      success: true,
      reservation: {
        id: result.reservationId,
        spaceNumber: freeSpace.space_number
      },
      parkingLot: result.parkingLot
    });
  } catch (error) {
    console.error('Error creating reservation:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

module.exports = router;
