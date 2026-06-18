/**
 * carrito.api.js — Endpoints del carrito (requieren token).
 *
 *   list(idUsuario)                -> GET    /obtenerProductosCarrito/:id
 *   add(idUsuario, idInventario)   -> POST   /agregarACarrito
 *   remove(idUsuario, idInventario)-> DELETE /eliminarProductoCarrito
 *
 * Nota: el backend guarda UNA fila por cada add (no maneja cantidad). El frontend
 * agrupa las filas iguales y, para quitar, repite remove() una vez por fila.
 */
import { api } from './client.js';

export const carritoApi = {
  list: (id_usuario) => api.get(`/obtenerProductosCarrito/${id_usuario}`, { auth: true }),
  add: (id_usuario, id_inventario) =>
    api.post('/agregarACarrito', { id_usuario, id_inventario }, { auth: true }),
  remove: (id_usuario, id_inventario) =>
    api.del('/eliminarProductoCarrito', { id_usuario, id_inventario }, { auth: true }),
};
