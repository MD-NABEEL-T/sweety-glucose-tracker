const express = require('express');
const readingController = require('../controllers/readingController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.post('/', readingController.create);
router.get('/', readingController.list);
router.get('/:id', readingController.getById);
router.put('/:id', readingController.update);
router.delete('/:id', readingController.remove);

module.exports = router;
