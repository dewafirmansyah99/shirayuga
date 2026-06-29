const { getDb } = require('../config/db');

const PREDEFINED_TYPES = [
  { name: 'Effect Monster', category: 'monster' },
  { name: 'Normal Monster', category: 'monster' },
  { name: 'Flip Effect Monster', category: 'monster' },
  { name: 'Fusion Monster', category: 'monster' },
  { name: 'Link Monster', category: 'monster' },
  { name: 'Pendulum Effect Monster', category: 'monster' },
  { name: 'Ritual Effect Monster', category: 'monster' },
  { name: 'Ritual Monster', category: 'monster' },
  { name: 'Synchro Monster', category: 'monster' },
  { name: 'XYZ Monster', category: 'monster' },
  { name: 'Spell Card', category: 'spell' },
  { name: 'Trap Card', category: 'trap' },
  { name: 'Skill Card', category: 'other' },
  { name: 'Token', category: 'other' }
];

const getTypes = async (req, res) => {
  try {
    const db = getDb();
    let types = await db.collection('type').find().toArray();
    
    // Seed if empty
    if (types.length === 0) {
      await db.collection('type').insertMany(PREDEFINED_TYPES);
      types = await db.collection('type').find().toArray();
    }

    res.json({ success: true, data: types });
  } catch (error) {
    console.error('Get Types Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

module.exports = {
  getTypes
};
