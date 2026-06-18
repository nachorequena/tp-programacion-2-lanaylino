/**
 * auth.api.js — Endpoints de autenticación.
 *
 *   login(email, password)  -> POST /login          devuelve datos del usuario + jwt
 *   register(data)          -> POST /registrarUsuario  fuerza rol "usuario" (los admin se crean por DB)
 *
 * Usa silentError para mostrar el error dentro del formulario en vez de un toast.
 */
import { api } from './client.js';

export const authApi = {
  login: (email, password) => api.post('/login', { email, password }, { silentError: true }),
  register: (data) => api.post('/registrarUsuario', { ...data, rol: 'usuario' }, { silentError: true }),
};
