import apiClient from './client';

export const registerRequest = async ({ name, email, password }) => {
  const { data } = await apiClient.post('/auth/register', { name, email, password });
  return data;
};

export const loginRequest = async ({ email, password }) => {
  const { data } = await apiClient.post('/auth/login', { email, password });
  return data;
};

export const fetchMeRequest = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data;
};
