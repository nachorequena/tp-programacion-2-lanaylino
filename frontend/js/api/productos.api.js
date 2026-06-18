/**
 * productos.api.js — Endpoints de productos e inventario.
 *
 *   list()                -> GET  /obtenerProductos          público (catálogo)
 *   detail(id)            -> GET  /obtenerDatosProducto/:id  público (una fila por variante: talle/color/stock)
 *   create(data)          -> POST /cargarProducto            admin
 *   createInventory(data) -> POST /crearInventario           admin (una variante)
 *   updateStock(data)     -> PUT  /modificarStock            admin
 */
import { api } from './client.js';

export const productosApi = {
  list: () => api.get('/obtenerProductos'),
  detail: (id) => api.get(`/obtenerDatosProducto/${id}`),
  create: (data) => api.post('/cargarProducto', data, { auth: true }),
  createInventory: (data) => api.post('/crearInventario', data, { auth: true }),
  updateStock: (data) => api.put('/modificarStock', data, { auth: true }),
};
