// Capa de datos: persistencia local. Cambiar de almacenamiento solo afecta este archivo.
const KEY = 'amedida.v1';

export const db = {
  load() {
    try {
      return { clients: [], orders: [], catalog: [], ...JSON.parse(localStorage.getItem(KEY)) };
    } catch {
      return { clients: [], orders: [], catalog: [] };
    }
  },
  save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
