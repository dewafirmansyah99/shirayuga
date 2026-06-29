const express = require('express');
const { streamSearch, getCardByName } = require('../controllers/card.controller');

const router = express.Router();

router.get('/stream', streamSearch);
router.get('/exact', getCardByName);

module.exports = router;
