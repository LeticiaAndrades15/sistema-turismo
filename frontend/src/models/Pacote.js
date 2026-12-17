export class Pacote {
  constructor({ id = null, destino = "", preco = 0, dataIda = "", dataVolta = "" } = {}) {
    this.id = id;
    this.destino = destino;
    this.preco = Number(preco);
    this.dataIda = dataIda;
    this.dataVolta = dataVolta;
  }
}