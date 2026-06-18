/**
 * categorias.api.js — Endpoints de categorías.
 *
 *   list()        -> GET  /obtenerCategorias  (requiere token; por eso el header público
 *                    deriva las categorías de obtenerProductos en vez de usar esto)
 *   create(nombre)-> POST /crearCategoria     admin
 */
import { api } from './client.js';

export const categoriasApi = {
  list: () => api.get('/obtenerCategorias', { auth: true }),
  create: (nombre) => api.post('/crearCategoria', { nombre }, { auth: true }),
};
