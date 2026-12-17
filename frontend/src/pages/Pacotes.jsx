import { useState, useEffect } from "react";
import { pacoteDAO } from "../daos/PacoteDAO";
import { reservaDAO } from "../daos/ReservaDAO";
import { Pacote } from "../models/Pacote";
import BarraPesquisa from "../components/BarraPesquisa";
import { filtrar } from "../utils/busca";

export default function Pacotes() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(new Pacote());
  const [busca, setBusca] = useState("");

  const carregar = () => setLista(pacoteDAO.listar());
  useEffect(carregar, []);

  const mudar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const salvar = (e) => {
    e.preventDefault();
    const dados = { ...form, preco: Number(form.preco) };
    form.id ? pacoteDAO.atualizar(form.id, dados) : pacoteDAO.criar(dados);
    setForm(new Pacote());
    carregar();
  };

  const remover = (p) => {
    if (reservaDAO.listarPorPacote(p.id).length > 0) {
      return alert("Não é possível excluir: existem reservas para este pacote.");
    }
    pacoteDAO.remover(p.id);
    carregar();
  };

  const filtrados = filtrar(lista, busca, (p) => [
    p.destino,
    p.preco,
    p.dataIda,
    p.dataVolta,
    ...reservaDAO.listarPorPacote(p.id).map((r) => r.cliente?.nome),
  ]);

  return (
    <div>
      <h2>Pacotes</h2>

      <form onSubmit={salvar}>
        <input name="destino" placeholder="Destino" value={form.destino} onChange={mudar} required />
        <input name="preco" type="number" step="0.01" placeholder="Preço" value={form.preco} onChange={mudar} required />
        <input name="dataIda" type="date" value={form.dataIda} onChange={mudar} required />
        <input name="dataVolta" type="date" value={form.dataVolta} onChange={mudar} required />
        <button>{form.id ? "Atualizar" : "Cadastrar"}</button>
      </form>

      <BarraPesquisa
        valor={busca}
        onChange={setBusca}
        placeholder="Pesquisar por destino, preço, data ou cliente..."
        total={lista.length}
        exibidos={filtrados.length}
      />

      <table>
        <thead>
          <tr>
            <th>Destino</th>
            <th>Preço</th>
            <th>Ida</th>
            <th>Volta</th>
            <th>Clientes</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtrados.length === 0 && (
            <tr><td colSpan={6} className="vazio">Nenhum pacote encontrado.</td></tr>
          )}
          {filtrados.map((p) => (
            <tr key={p.id}>
              <td>{p.destino}</td>
              <td>R$ {Number(p.preco).toFixed(2)}</td>
              <td>{p.dataIda}</td>
              <td>{p.dataVolta}</td>
              <td>{reservaDAO.listarPorPacote(p.id).map((r) => r.cliente?.nome).join(", ")}</td>
              <td>
                <button onClick={() => setForm(p)}>Editar</button>
                <button onClick={() => remover(p)}>Excluir</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}