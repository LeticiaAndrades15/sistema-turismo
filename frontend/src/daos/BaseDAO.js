export class BaseDAO {
  constructor(chave) {
    this.chave = chave;
  }

  listar() {
    return JSON.parse(localStorage.getItem(this.chave) || "[]");
  }

  _salvar(lista) {
    localStorage.setItem(this.chave, JSON.stringify(lista));
  }

  buscarPorId(id) {
    return this.listar().find((i) => i.id === id);
  }

  criar(obj) {
    const lista = this.listar();
    const novo = { ...obj, id: crypto.randomUUID() };
    lista.push(novo);
    this._salvar(lista);
    return novo;
  }

  atualizar(id, dados) {
    const lista = this.listar().map((i) => (i.id === id ? { ...i, ...dados, id } : i));
    this._salvar(lista);
  }

  remover(id) {
    this._salvar(this.listar().filter((i) => i.id !== id));
  }
}