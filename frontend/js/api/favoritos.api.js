/**
 * favoritos.api.js — Endpoints de favoritos (requieren token).
 *
 *   list(idUsuario)              -> GET    /obtenerFavoritos/:id  devuelve solo IDs de producto
 *   add(idUsuario, idProducto)   -> POST   /agregarFavorito
 *   remove(idUsuario, idProducto)-> DELETE /eliminarFavorito
 *
 * Como list() solo trae IDs, la página de favoritos pide el detalle de cada uno aparte.
 */
import { api } from './client.js';

export const favoritosApi = {
  list: (id_usuario) => api.get(`/obtenerFavoritos/${id_usuario}`, { auth: true }),
  add: (id_usuario, id_producto) =>
    api.post('/agregarFavorito', { id_usuario, id_producto }, { auth: true }),
  remove: (id_usuario, id_producto) =>
    api.del('/eliminarFavorito', { id_usuario, id_producto }, { auth: true }),
};
