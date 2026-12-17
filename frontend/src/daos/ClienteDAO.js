import { BaseDAO } from "./BaseDAO";

class ClienteDAO extends BaseDAO {
  constructor() {
    super("clientes");
  }

  // Contador salvo à parte: o código nunca é reaproveitado após exclusões
  _proximoCodigo() {
    const atual = Number(localStorage.getItem("clientes_contador") || 0);
    const maiorExistente = this.listar().reduce((max, c) => {
      const n = parseInt(String(c.codigo ?? "").replace(/\D/g, ""), 10);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0);
    const proximo = Math.max(atual, maiorExistente) + 1;
    localStorage.setItem("clientes_contador", String(proximo));
    return `CLI-${String(proximo).padStart(4, "0")}`;
  }

  criar(obj) {
    return super.criar({ ...obj, codigo: this._proximoCodigo() });
  }

  // Usado para impedir e-mails repetidos
  buscarPorEmail(email, ignorarId = null) {
    return this.listar().find((c) => c.email === email && c.id !== ignorarId);
  }
}

export const clienteDAO = new ClienteDAO();