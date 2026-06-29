const { getDb } = require('../config/db');

// Get all favorites with card details
const getFavorites = async (req, res) => {
  try {
    const db = getDb();
    
    // Aggregate: lookup 'card' collection based on 'cardId' (which is Number)
    // and match with 'id' field in 'card'.
    const favorites = await db.collection('favorite').aggregate([
      {
        $lookup: {
          from: 'card',
          localField: 'cardId',
          foreignField: 'id',
          as: 'cardDetails'
        }
      },
      {
        $unwind: '$cardDetails'
      },
      {
        $addFields: {
          'cardDetails.favoriteId': '$_id',
          'cardDetails.favoritedAt': '$createdAt'
        }
      },
      {
        $replaceRoot: { newRoot: '$cardDetails' }
      }
    ]).toArray();

    res.json({ success: true, data: favorites });
  } catch (error) {
    console.error('Get Favorites Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// Add a card to favorites
const addFavorite = async (req, res) => {
  try {
    const { cardId } = req.body;
    
    if (!cardId) {
      return res.status(400).json({ success: false, message: 'cardId is required' });
    }

    const db = getDb();
    const cardExists = await db.collection('card').findOne({ id: cardId });
    if (!cardExists) {
      return res.status(404).json({ success: false, message: 'Card not found in database. Must be fetched first.' });
    }

    try {
      await db.collection('favorite').createIndex({ cardId: 1 }, { unique: true });
    } catch(e) {}

    const favorite = {
      cardId,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('favorite').insertOne(favorite);
    res.status(201).json({ success: true, data: favorite, message: 'Card favorited successfully' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Card is already in favorites' });
    }
    console.error('Add Favorite Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// Remove a favorite by favoriteId (not cardId, but let's support cardId as well for ease)
const removeFavorite = async (req, res) => {
  try {
    const { id } = req.params; // this can be cardId
    const cardIdNum = Number(id);
    
    const db = getDb();
    const result = await db.collection('favorite').deleteOne({ cardId: cardIdNum });
    
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Favorite not found' });
    }

    res.json({ success: true, message: 'Removed from favorites' });
  } catch (error) {
    console.error('Remove Favorite Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

module.exports = {
  getFavorites,
  addFavorite,
  removeFavorite
};
