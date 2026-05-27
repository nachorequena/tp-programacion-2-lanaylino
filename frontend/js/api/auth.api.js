import { api } from './client.js';

export const authApi = {
  login: (email, password) => api.post('/login', { email, password }, { silentError: true }),
  register: (data) => api.post('/registrarUsuario', { ...data, rol: 'usuario' }, { silentError: true }),
};
