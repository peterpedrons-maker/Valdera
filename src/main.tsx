import { createRoot } from "react-dom/client";
import App from "./App";
import { preparaInstalacao } from "./instala";
import "./index.css";

preparaInstalacao();
createRoot(document.getElementById("root")!).render(<App />);
