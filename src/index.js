require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');

// Import routes
const cardRoutes = require('./routes/card.routes');
const favoriteRoutes = require('./routes/favorite.routes');
const typeRoutes = require('./routes/type.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/v1/cards', cardRoutes);
app.use('/api/v1/favorites', favoriteRoutes);
app.use('/api/v1/types', typeRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.send('Yu-Gi-Oh! API Backend is running');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something broke!' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
