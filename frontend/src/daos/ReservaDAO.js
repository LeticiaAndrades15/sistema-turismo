import { BaseDAO } from "./BaseDAO";
import { clienteDAO } from "./ClienteDAO";
import { pacoteDAO } from "./PacoteDAO";

class ReservaDAO extends BaseDAO {
  constructor() {
    super("reservas");
  }

  // Reserva com os objetos relacionados já "juntados"
  listarCompleto() {
    return this.listar().map((r) => ({
      ...r,
      cliente: clienteDAO.buscarPorId(r.clienteId),
      pacote: pacoteDAO.buscarPorId(r.pacoteId),
    }));
  }

  listarPorCliente(clienteId) {
    return this.listarCompleto().filter((r) => r.clienteId === clienteId);
  }

  listarPorPacote(pacoteId) {
    return this.listarCompleto().filter((r) => r.pacoteId === pacoteId);
  }
}

export const reservaDAO = new ReservaDAO();