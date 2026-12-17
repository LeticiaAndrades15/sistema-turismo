export class Reserva {
  constructor({ id = null, clienteId = "", pacoteId = "", dataReserva = "", valorPago = 0 } = {}) {
    this.id = id;
    this.clienteId = clienteId;
    this.pacoteId = pacoteId;
    this.dataReserva = dataReserva;
    this.valorPago = Number(valorPago);
  }
}