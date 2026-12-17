import { useState, useEffect } from "react";
import { clienteDAO } from "../daos/ClienteDAO";
import { reservaDAO } from "../daos/ReservaDAO";
import { Cliente } from "../models/Cliente";
import BarraPesquisa from "../components/BarraPesquisa";
import { filtrar } from "../utils/busca";
import {
  validarNome, validarEmail, validarTelefone,
  normalizarNome, normalizarEmail, limparNome, formatarTelefone,
} from "../utils/validacoes";

export default function Clientes() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(new Cliente());
  const [erros, setErros] = useState({});
  const [busca, setBusca] = useState("");

  const carregar = () => setLista(clienteDAO.listar());
  useEffect(carregar, []);

  // Valida um campo; e-mail também checa duplicidade
  const validarCampo = (nome, valor, formAtual = form) => {
    if (nome === "nome") return validarNome(valor);
    if (nome === "telefone") return validarTelefone(valor);
    if (nome === "email") {
      const erro = validarEmail(valor);
      if (erro) return erro;
      if (clienteDAO.buscarPorEmail(normalizarEmail(valor), formAtual.id)) {
        return "Já existe um cliente com este e-mail.";
      }
    }
    return "";
  };

  const mudar = (e) => {
    const { name, value } = e.target;
    let novoValor = value;
    if (name === "nome") novoValor = limparNome(value);
    if (name === "telefone") novoValor = formatarTelefone(value);

    setForm({ ...form, [name]: novoValor });
    // se o campo já tinha erro, revalida enquanto digita
    if (erros[name]) setErros({ ...erros, [name]: validarCampo(name, novoValor) });
  };

  const sair = (e) => {
    const { name, value } = e.target;
    setErros({ ...erros, [name]: validarCampo(name, value) });
  };

  const limpar = () => {
    setForm(new Cliente());
    setErros({});
  };

  const salvar = (e) => {
    e.preventDefault();

    const novosErros = {
      nome: validarCampo("nome", form.nome),
      email: validarCampo("email", form.email),
      telefone: validarCampo("telefone", form.telefone),
    };
    setErros(novosErros);
    if (Object.values(novosErros).some(Boolean)) return;

    const dados = {
      ...form,
      nome: normalizarNome(form.nome),
      email: normalizarEmail(form.email),
    };
    form.id ? clienteDAO.atualizar(form.id, dados) : clienteDAO.criar(dados);
    limpar();
    carregar();
  };

  const remover = (c) => {
    if (reservaDAO.listarPorCliente(c.id).length > 0) {
      return alert("Não é possível excluir: este cliente possui reservas.");
    }
    clienteDAO.remover(c.id);
    carregar();
  };

  const filtrados = filtrar(lista, busca, (c) => [
    c.codigo,
    c.nome,
    c.email,
    c.telefone,
    (c.telefone ?? "").replace(/\D/g, ""), // permite buscar só pelos números
    ...reservaDAO.listarPorCliente(c.id).map((r) => r.pacote?.destino),
  ]);

  return (
    <div>
      <h2>Clientes</h2>

      <form onSubmit={salvar} noValidate>
        {form.id && (
          <div className="campo campo-id">
            <span className="rotulo">ID do cliente</span>
            <strong>{form.codigo || "—"}</strong>
          </div>
        )}

        <div className="campo">
          <input name="nome" placeholder="Nome completo" value={form.nome}
                 onChange={mudar} onBlur={sair} className={erros.nome ? "invalido" : ""} />
          {erros.nome && <small className="erro">{erros.nome}</small>}
        </div>

        <div className="campo">
          <input name="email" type="email" placeholder="E-mail" value={form.email}
                 onChange={mudar} onBlur={sair} className={erros.email ? "invalido" : ""} />
          {erros.email && <small className="erro">{erros.email}</small>}
        </div>

        <div className="campo">
          <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone}
                 onChange={mudar} onBlur={sair} inputMode="tel"
                 className={erros.telefone ? "invalido" : ""} />
          {erros.telefone && <small className="erro">{erros.telefone}</small>}
        </div>

        <button>{form.id ? "Atualizar" : "Cadastrar"}</button>
        {form.id && <button type="button" className="secundario" onClick={limpar}>Cancelar</button>}
      </form>

      <BarraPesquisa
        valor={busca}
        onChange={setBusca}
        placeholder="Pesquisar por ID, nome, e-mail, telefone ou destino..."
        total={lista.length}
        exibidos={filtrados.length}
      />

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nome</th>
            <th>E-mail</th>
            <th>Telefone</th>
            <th>Pacotes reservados</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtrados.length === 0 && (
            <tr><td colSpan={6} className="vazio">Nenhum cliente encontrado.</td></tr>
          )}
          {filtrados.map((c) => (
            <tr key={c.id}>
              <td>{c.codigo || "—"}</td>
              <td>{c.nome}</td>
              <td>{c.email}</td>
              <td>{c.telefone}</td>
              <td>{reservaDAO.listarPorCliente(c.id).map((r) => r.pacote?.destino).join(", ")}</td>
              <td>
                <button onClick={() => { setForm(c); setErros({}); }}>Editar</button>
                <button onClick={() => remover(c)}>Excluir</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}