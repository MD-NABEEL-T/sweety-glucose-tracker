import apiClient from './client';

export const fetchReadings = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== undefined && val !== null && val !== '')
  );
  const { data } = await apiClient.get('/readings', { params: cleanParams });
  return data;
};

export const fetchReadingById = async (id) => {
  const { data } = await apiClient.get(`/readings/${id}`);
  return data.reading;
};

export const createReading = async (payload) => {
  const { data } = await apiClient.post('/readings', payload);
  return data.reading;
};

export const updateReading = async (id, payload) => {
  const { data } = await apiClient.put(`/readings/${id}`, payload);
  return data.reading;
};

export const deleteReading = async (id) => {
  const { data } = await apiClient.delete(`/readings/${id}`);
  return data;
};
