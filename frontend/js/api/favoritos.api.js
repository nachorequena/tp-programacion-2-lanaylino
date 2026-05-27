import { api } from './client.js';

export const favoritosApi = {
  list: (id_usuario) => api.get(`/obtenerFavoritos/${id_usuario}`, { auth: true }),
  add: (id_usuario, id_producto) =>
    api.post('/agregarFavorito', { id_usuario, id_producto }, { auth: true }),
  remove: (id_usuario, id_producto) =>
    api.del('/eliminarFavorito', { id_usuario, id_producto }, { auth: true }),
};
