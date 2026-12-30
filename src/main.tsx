import { createRoot } from "react-dom/client";
import App from "./App";
import { Barreira } from "./ui/Barreira";
import { preparaInstalacao } from "./instala";
import { mudanca } from "./mudanca";
import "./index.css";

preparaInstalacao();
void mudanca().catch(() => true).then((fica) => { if (fica) createRoot(document.getElementById("root")!).render(<Barreira tudo><App /></Barreira>); });
