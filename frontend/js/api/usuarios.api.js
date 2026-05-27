import { api } from './client.js';

export const usuariosApi = {
  detail: (id) => api.get(`/obtenerDatosUsuario/${id}`, { auth: true }),
  update: (id, data) => api.post(`/modificarUsuario/${id}`, data, { auth: true }),
};
