import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";

export interface Toast {
  id: string;
  tipo: "ok" | "error";
  mensaje: string;
}

/** Avisos globales ("Cancha creada", "No se pudo eliminar"…) que se muestran desde cualquier pantalla. */
const toastSlice = createSlice({
  name: "toasts",
  initialState: [] as Toast[],
  reducers: {
    mostrarToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.push(action.payload);
      },
      prepare(mensaje: string, tipo: Toast["tipo"] = "ok") {
        return { payload: { id: nanoid(), tipo, mensaje } };
      },
    },
    quitarToast(state, action: PayloadAction<string>) {
      return state.filter((t) => t.id !== action.payload);
    },
  },
});

export const { mostrarToast, quitarToast } = toastSlice.actions;
export default toastSlice.reducer;
