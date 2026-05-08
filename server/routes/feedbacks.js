const express = require('express');
const router = express.Router();
const { getAllFeedbacks, deleteFeedback } = require('../controllers/feedbackController');

// Both routes require admin privileges (covered by global authMiddleware in server.js)
router.get('/', getAllFeedbacks);
router.delete('/:type/:id/:commentId', deleteFeedback);

module.exports = router;
