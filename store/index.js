import { configureStore } from "@reduxjs/toolkit";
import layoutReducer from "./layoutReducer";

export const makeStore = () => {
  return configureStore({
    reducer: {
      layout: layoutReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
  });
};

export const store = makeStore();
