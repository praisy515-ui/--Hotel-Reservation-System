const express = require('express');
const { initDatabase } = require('./config/database');
const hotelRoutes = require('./routes/hotelRoutes');
const roomTypeRoutes = require('./routes/roomTypeRoutes');
const roomRoutes = require('./routes/roomRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const stayRoutes = require('./routes/stayRoutes');
const billRoutes = require('./routes/billRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse incoming JSON requests
app.use(express.json());

// Basic health-check route
app.get('/', (req, res) => {
  res.json({ message: 'Hotel Reservation System API is running' });
});

// Mount resource routes
app.use('/hotels', hotelRoutes);
app.use('/room-types', roomTypeRoutes);
app.use('/rooms', roomRoutes);
app.use('/reservations', reservationRoutes);
app.use('/stays', stayRoutes);
app.use('/bills', billRoutes);
app.use('/reports', reportRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
});

// Initialize the SQLite database before starting the server
initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
