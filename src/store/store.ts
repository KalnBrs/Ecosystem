import { combineReducers, configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice"
import focusReducer from "./slices/focusSlice"
import morning3Reducer from "./slices/morning3Slice"
import dailyResetReducer from "./slices/dailyResetSlice"

const rootReducer = combineReducers({
  auth: authReducer,
  focus: focusReducer,
  morning3: morning3Reducer,
  dailyReset: dailyResetReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export const makeStore = (preloadedState?: Partial<RootState>) => {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  });
};

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];