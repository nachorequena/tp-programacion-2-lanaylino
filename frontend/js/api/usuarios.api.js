/**
 * usuarios.api.js — Endpoints de datos del usuario (requieren token).
 *
 *   detail(id)      -> GET  /obtenerDatosUsuario/:id  precarga el formulario de perfil
 *   update(id, data)-> POST /modificarUsuario/:id     guarda cambios (hay que reenviar el rol actual)
 */
import { api } from './client.js';

export const usuariosApi = {
  detail: (id) => api.get(`/obtenerDatosUsuario/${id}`, { auth: true }),
  update: (id, data) => api.post(`/modificarUsuario/${id}`, data, { auth: true }),
};
