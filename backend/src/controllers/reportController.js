const { validateReportDateQuery } = require('../validators/reportValidator');
const {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
} = require('../services/reportService');

const daily = async (req, res, next) => {
  try {
    const dateStr = validateReportDateQuery(req.query);
    const report = await getDailyReport(req.user.id, dateStr);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
};

const monthToDate = async (req, res, next) => {
  try {
    const dateStr = validateReportDateQuery(req.query);
    const report = await getMonthToDateReport(req.user.id, dateStr);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
};

const previousMonth = async (req, res, next) => {
  try {
    const dateStr = validateReportDateQuery(req.query);
    const report = await getPreviousMonthReport(req.user.id, dateStr);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  daily,
  monthToDate,
  previousMonth,
};
