const { validateRegisterInput, validateLoginInput } = require('../validators/authValidator');
const { registerUser, loginUser, getCurrentUser } = require('../services/authService');

const register = async (req, res, next) => {
  try {
    const validated = validateRegisterInput(req.body);
    const result = await registerUser(validated);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const validated = validateLoginInput(req.body);
    const result = await loginUser(validated);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user.id);
    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  register,
  login,
  me,
};
