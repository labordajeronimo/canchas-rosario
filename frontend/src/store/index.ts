import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { useDispatch, useSelector } from "react-redux";
import { api } from "./api";
import chatReducer from "./chatSlice";
import toastReducer from "./toastSlice";

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    chat: chatReducer,
    toasts: toastReducer,
  },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});

// Vuelve a pedir datos al recuperar el foco o la conexión
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
