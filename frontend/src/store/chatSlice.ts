import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MensajeChat } from "../lib/types";

interface ChatState {
  abierto: boolean;
  mensajes: MensajeChat[];
}

const initialState: ChatState = { abierto: false, mensajes: [] };

/** La conversación con el asistente vive en el store: se conserva al navegar entre páginas. */
const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    alternarChat(state) {
      state.abierto = !state.abierto;
    },
    cerrarChat(state) {
      state.abierto = false;
    },
    agregarMensaje(state, action: PayloadAction<MensajeChat>) {
      state.mensajes.push(action.payload);
    },
    reiniciarChat(state) {
      state.mensajes = [];
    },
  },
});

export const { alternarChat, cerrarChat, agregarMensaje, reiniciarChat } = chatSlice.actions;
export default chatSlice.reducer;
