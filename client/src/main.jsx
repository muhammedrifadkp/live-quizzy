import { configureStore } from "@reduxjs/toolkit";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { Toaster } from "react-hot-toast";
import { Provider } from "react-redux";
import rootReducer from "./reducer/index.js";
import { BrowserRouter } from "react-router-dom";

export const store = configureStore({
  reducer: rootReducer,
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Provider store={store}>
        <Toaster
          containerStyle={{
            top: 16,
            left: 0,
            bottom: 16,
            right: 0,
          }}
        />
        <App />
      </Provider>
    </BrowserRouter>
  </React.StrictMode>,
);
