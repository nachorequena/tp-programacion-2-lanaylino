import { api } from './client.js';

export const productosApi = {
  list: () => api.get('/obtenerProductos'),
  detail: (id) => api.get(`/obtenerDatosProducto/${id}`),
  create: (data) => api.post('/cargarProducto', data, { auth: true }),
  createInventory: (data) => api.post('/crearInventario', data, { auth: true }),
  updateStock: (data) => api.put('/modificarStock', data, { auth: true }),
};
