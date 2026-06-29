const { getDb } = require('../config/db');
const ygoprodeckService = require('../services/ygoprodeck.service');

/**
 * Perform search via SSE, streaming progress to the client and syncing to MongoDB
 */
const streamSearch = async (req, res) => {
  // Set headers for SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // flush the headers to establish SSE

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const queryParams = req.query;
    const db = getDb();
    const cardCollection = db.collection('card');
    
    sendEvent('progress', { message: 'Fetching from API...', percent: 0 });

    // 1. Fetch from ygoprodeck API
    const apiCards = await ygoprodeckService.fetchCards(queryParams);
    const totalCards = apiCards.length;

    if (totalCards === 0) {
      sendEvent('complete', { cards: [] });
      res.end();
      return;
    }

    sendEvent('progress', { message: `Found ${totalCards} cards. Syncing to database...`, percent: 10, total: totalCards });

    // 2. Sync to database and report progress
    const cardsToReturn = [];
    let processedCount = 0;
    
    // To optimize, let's get existing card IDs first
    const apiCardIds = apiCards.map(c => c.id);
    const existingCards = await cardCollection.find({ id: { $in: apiCardIds } }, { projection: { id: 1 } }).toArray();
    const existingIdsSet = new Set(existingCards.map(c => c.id));

    // Optional: create a unique index on 'id' if not exists, but we can just handle it manually or let db do it.
    try {
      await cardCollection.createIndex({ id: 1 }, { unique: true });
    } catch(e) {}

    for (let i = 0; i < totalCards; i++) {
      const cardData = apiCards[i];
      cardsToReturn.push(cardData);
      processedCount++;

      if (!existingIdsSet.has(cardData.id)) {
        // Insert new card
        try {
          cardData.createdAt = new Date();
          cardData.updatedAt = new Date();
          await cardCollection.insertOne(cardData);
        } catch (err) {
          if (err.code !== 11000) {
            console.error(`Failed to insert card ${cardData.name}:`, err);
          }
        }
      }

      // Report progress every N cards to avoid overwhelming the network
      // or if it's the last card
      if (processedCount % 10 === 0 || processedCount === totalCards) {
        const percent = Math.floor(10 + (processedCount / totalCards) * 90);
        sendEvent('progress', { 
          message: `Loading: ${cardData.name}`, 
          percent, 
          loaded: processedCount,
          total: totalCards 
        });
      }
    }

    // 3. Send final complete event
    sendEvent('complete', { cards: cardsToReturn });
    res.end();

  } catch (error) {
    console.error('Stream Search Error:', error);
    sendEvent('error', { message: error.message || 'Failed to search cards' });
    res.end();
  }
};

/**
 * Exact match search from DB first, fallback to API
 */
const getCardByName = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Name parameter is required' });
    }

    const db = getDb();
    const cardCollection = db.collection('card');

    // 1. Check DB
    let card = await cardCollection.findOne({ name: new RegExp(`^${name}$`, 'i') });
    
    if (card) {
      return res.json({ success: true, data: [card], source: 'database' });
    }

    // 2. Fallback to API
    const apiCards = await ygoprodeckService.fetchCards({ name });
    
    if (apiCards.length > 0) {
      // Save to DB
      try {
        const cardData = apiCards[0];
        cardData.createdAt = new Date();
        cardData.updatedAt = new Date();
        await cardCollection.insertOne(cardData);
      } catch (err) {
        if (err.code !== 11000) console.error(err);
      }
      return res.json({ success: true, data: apiCards, source: 'api' });
    }

    return res.json({ success: true, data: [], source: 'api' });

  } catch (error) {
    console.error('Get Card Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

module.exports = {
  streamSearch,
  getCardByName
};
