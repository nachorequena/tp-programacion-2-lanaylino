import { api } from './client.js';

export const categoriasApi = {
  list: () => api.get('/obtenerCategorias', { auth: true }),
  create: (nombre) => api.post('/crearCategoria', { nombre }, { auth: true }),
};
