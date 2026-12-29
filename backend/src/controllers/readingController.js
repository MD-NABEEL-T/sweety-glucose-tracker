const {
  validateReadingId,
  validateReadingInput,
  validateListQuery,
} = require('../validators/readingValidator');
const {
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
} = require('../services/readingService');

const create = async (req, res, next) => {
  try {
    const validated = validateReadingInput(req.body);
    const reading = await createReading(req.user.id, validated);
    return res.status(201).json({ reading });
  } catch (err) {
    return next(err);
  }
};

const list = async (req, res, next) => {
  try {
    const filters = validateListQuery(req.query);
    const result = await listReadings(req.user.id, filters);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const readingId = validateReadingId(req.params.id);
    const reading = await getReadingById(req.user.id, readingId);
    return res.status(200).json({ reading });
  } catch (err) {
    return next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const readingId = validateReadingId(req.params.id);
    const validated = validateReadingInput(req.body);
    const reading = await updateReading(req.user.id, readingId, validated);
    return res.status(200).json({ reading });
  } catch (err) {
    return next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const readingId = validateReadingId(req.params.id);
    await deleteReading(req.user.id, readingId);
    return res.status(200).json({ message: 'Reading deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
};
