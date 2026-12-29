import apiClient from './client';

export const fetchDailyReport = async (date) => {
  const { data } = await apiClient.get('/reports/daily', { params: { date } });
  return data.report;
};

export const fetchMonthToDateReport = async (date) => {
  const { data } = await apiClient.get('/reports/month-to-date', { params: { date } });
  return data.report;
};

export const fetchPreviousMonthReport = async (date) => {
  const { data } = await apiClient.get('/reports/previous-month', { params: { date } });
  return data.report;
};
