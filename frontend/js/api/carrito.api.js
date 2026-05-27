import { api } from './client.js';

export const carritoApi = {
  list: (id_usuario) => api.get(`/obtenerProductosCarrito/${id_usuario}`, { auth: true }),
  add: (id_usuario, id_inventario) =>
    api.post('/agregarACarrito', { id_usuario, id_inventario }, { auth: true }),
  remove: (id_usuario, id_inventario) =>
    api.del('/eliminarProductoCarrito', { id_usuario, id_inventario }, { auth: true }),
};
