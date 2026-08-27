require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const addressRoutes = require('./routes/addressRoutes');
const routeRoutes = require('./routes/routeRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/addresses', addressRoutes);
app.use('/api/route', routeRoutes);

app.get('/', (req, res) => {
  res.json({ status: 'Freight Route Optimizer API is running' });
});

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/freight-optimizer')
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    // Still start server so you can test routes that don't need DB, if desired
    app.listen(PORT, () => console.log(`Server running on port ${PORT} (DB not connected)`));
  });
