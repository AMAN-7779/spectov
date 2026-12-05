import React from "react";
import ReactDOM from "react-dom/client";
import AccountWorkspace from "./components/AccountWorkspace.jsx";
import "./styles.css";
import "./workspace.css";
import "./payment-studio.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AccountWorkspace />
  </React.StrictMode>
);
