import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import Pacotes from "./pages/Pacotes";
import Clientes from "./pages/Clientes";
import Reservas from "./pages/Reservas";
import Relatorio from "./pages/Relatorio";

export default function App() {
  return (
    <BrowserRouter>
      <header className="topo">
        <h1 className="marca">Viagens <span>&</span> Turismo</h1>
        <nav className="abas">
          <NavLink to="/" end>Pacotes</NavLink>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/reservas">Reservas</NavLink>
          <NavLink to="/relatorio">Relatório</NavLink>
        </nav>
      </header>

      <main className="conteudo">
        <Routes>
          <Route path="/" element={<Pacotes />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/reservas" element={<Reservas />} />
          <Route path="/relatorio" element={<Relatorio />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}