export class Cliente {
  constructor({ id = null, codigo = "", nome = "", email = "", telefone = "" } = {}) {
    this.id = id;
    this.codigo = codigo;
    this.nome = nome;
    this.email = email;
    this.telefone = telefone;
  }
}