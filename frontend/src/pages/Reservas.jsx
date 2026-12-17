import { useState, useEffect } from "react";
import { reservaDAO } from "../daos/ReservaDAO";
import { clienteDAO } from "../daos/ClienteDAO";
import { pacoteDAO } from "../daos/PacoteDAO";
import { Reserva } from "../models/Reserva";
import BarraPesquisa from "../components/BarraPesquisa";
import { filtrar } from "../utils/busca";

export default function Reservas() {
  const [lista, setLista] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pacotes, setPacotes] = useState([]);
  const [form, setForm] = useState(new Reserva());
  const [busca, setBusca] = useState("");

  const carregar = () => {
    setLista(reservaDAO.listarCompleto());
    setClientes(clienteDAO.listar());
    setPacotes(pacoteDAO.listar());
  };
  useEffect(carregar, []);

  const mudar = (e) => {
    const novo = { ...form, [e.target.name]: e.target.value };
    // sugere o valor pago com base no preço do pacote escolhido
    if (e.target.name === "pacoteId") {
      novo.valorPago = pacoteDAO.buscarPorId(e.target.value)?.preco ?? 0;
    }
    setForm(novo);
  };

  const salvar = (e) => {
    e.preventDefault();
    const { cliente, pacote, ...resto } = form; // remove objetos "juntados"
    const dados = { ...resto, valorPago: Number(resto.valorPago) };
    dados.id ? reservaDAO.atualizar(dados.id, dados) : reservaDAO.criar(dados);
    setForm(new Reserva());
    carregar();
  };

  const filtrados = filtrar(lista, busca, (r) => [
    r.cliente?.codigo,
    r.cliente?.nome,
    r.pacote?.destino,
    r.dataReserva,
    r.valorPago,
  ]);

  return (
    <div>
      <h2>Reservas</h2>

      <form onSubmit={salvar}>
        <select name="clienteId" value={form.clienteId} onChange={mudar} required>
          <option value="">Cliente...</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>{c.codigo} - {c.nome}</option>
          ))}
        </select>
        <select name="pacoteId" value={form.pacoteId} onChange={mudar} required>
          <option value="">Pacote...</option>
          {pacotes.map((p) => (
            <option key={p.id} value={p.id}>{p.destino}</option>
          ))}
        </select>
        <input name="dataReserva" type="date" value={form.dataReserva} onChange={mudar} required />
        <input name="valorPago" type="number" step="0.01" value={form.valorPago} onChange={mudar} required />
        <button>{form.id ? "Atualizar" : "Reservar"}</button>
      </form>

      <BarraPesquisa
        valor={busca}
        onChange={setBusca}
        placeholder="Pesquisar por cliente, destino, data ou valor..."
        total={lista.length}
        exibidos={filtrados.length}
      />

      <table>
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Destino</th>
            <th>Data</th>
            <th>Valor pago</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtrados.length === 0 && (
            <tr><td colSpan={5} className="vazio">Nenhuma reserva encontrada.</td></tr>
          )}
          {filtrados.map((r) => (
            <tr key={r.id}>
              <td>{r.cliente?.nome}</td>
              <td>{r.pacote?.destino}</td>
              <td>{r.dataReserva}</td>
              <td>R$ {Number(r.valorPago).toFixed(2)}</td>
              <td>
                <button onClick={() => setForm(r)}>Editar</button>
                <button onClick={() => { reservaDAO.remover(r.id); carregar(); }}>Excluir</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}