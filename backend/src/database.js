// Conexão com o banco de dados SQLite e criação das tabelas.
//
// Usamos o pacote "sql.js": é o SQLite de verdade compilado para
// WebAssembly. Ele não precisa compilar nada na instalação e roda
// tanto no computador quanto no StackBlitz (que não aceita módulos
// nativos como better-sqlite3 ou sqlite3).
//
// Modelo de dados (três tabelas relacionadas):
//   clientes 1 ---- N reservas N ---- 1 pacotes
// Ou seja: um cliente pode fazer várias reservas e um pacote pode
// ser reservado por vários clientes. A tabela "reservas" é quem
// faz a ligação entre clientes e pacotes (chaves estrangeiras).

const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

// O banco fica salvo neste arquivo, na raiz do projeto.
// Se ele não existir, um banco novo é criado (e populado com o seed).
const CAMINHO_BANCO = path.join(__dirname, '..', 'turismo.db');

let banco = null; // instância do SQLite (preenchida no init)
let emTransacao = false;

// Salva o estado atual do banco no arquivo turismo.db.
// O sql.js trabalha em memória, então gravamos depois de cada alteração.
function salvar() {
  if (emTransacao) return; // dentro de transação, salva só no final
  fs.writeFileSync(CAMINHO_BANCO, Buffer.from(banco.export()));
}

// Pequena camada para usar o sql.js com uma sintaxe parecida com a
// de outros pacotes SQLite: db.prepare(sql).get/all/run(parâmetros).
class Consulta {
  constructor(sql) {
    this.sql = sql;
  }

  // Retorna uma única linha (ou undefined se não encontrar).
  get(...parametros) {
    const stmt = banco.prepare(this.sql);
    stmt.bind(parametros);
    const linha = stmt.step() ? stmt.getAsObject() : undefined;
    stmt.free();
    return linha;
  }

  // Retorna todas as linhas em um array.
  all(...parametros) {
    const stmt = banco.prepare(this.sql);
    stmt.bind(parametros);
    const linhas = [];
    while (stmt.step()) linhas.push(stmt.getAsObject());
    stmt.free();
    return linhas;
  }

  // Executa INSERT/UPDATE/DELETE e informa o id gerado e quantas
  // linhas foram alteradas.
  run(...parametros) {
    const stmt = banco.prepare(this.sql);
    stmt.bind(parametros);
    stmt.step();
    stmt.free();
    const resultado = banco.exec(
      'SELECT last_insert_rowid() AS id, changes() AS alteradas'
    )[0].values[0];
    salvar();
    return { lastInsertRowid: resultado[0], changes: resultado[1] };
  }
}

const db = {
  prepare(sql) {
    return new Consulta(sql);
  },

  exec(sql) {
    banco.exec(sql);
    salvar();
  },

  // Agrupa várias alterações: ou grava tudo, ou não grava nada.
  transaction(funcao) {
    return () => {
      banco.exec('BEGIN');
      emTransacao = true;
      try {
        funcao();
        banco.exec('COMMIT');
      } catch (erro) {
        banco.exec('ROLLBACK');
        throw erro;
      } finally {
        emTransacao = false;
      }
      salvar();
    };
  },
};

// Cria as tabelas, caso ainda não existam.
function criarTabelas() {
  banco.exec(`
    CREATE TABLE IF NOT EXISTS clientes (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      nome     TEXT NOT NULL,
      email    TEXT NOT NULL UNIQUE,
      telefone TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pacotes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      destino    TEXT NOT NULL,
      preco      REAL NOT NULL CHECK (preco >= 0),
      data_ida   TEXT NOT NULL,
      data_volta TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reservas (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id   INTEGER NOT NULL,
      pacote_id    INTEGER NOT NULL,
      data_reserva TEXT NOT NULL,
      valor_pago   REAL NOT NULL CHECK (valor_pago >= 0),
      -- Se o cliente ou o pacote for excluído, as reservas dele
      -- são excluídas junto (ON DELETE CASCADE), para não sobrar
      -- reserva apontando para algo que não existe mais.
      FOREIGN KEY (cliente_id) REFERENCES clientes (id) ON DELETE CASCADE,
      FOREIGN KEY (pacote_id)  REFERENCES pacotes (id)  ON DELETE CASCADE
    );
  `);
}

// Dados de exemplo para demonstração.
// Só insere se a tabela de clientes estiver vazia, para não duplicar
// os dados toda vez que o servidor reinicia.
function seed() {
  const total = db.prepare('SELECT COUNT(*) AS total FROM clientes').get().total;
  if (total > 0) return;

  const inserirCliente = db.prepare(
    'INSERT INTO clientes (nome, email, telefone) VALUES (?, ?, ?)'
  );
  const inserirPacote = db.prepare(
    'INSERT INTO pacotes (destino, preco, data_ida, data_volta) VALUES (?, ?, ?, ?)'
  );
  const inserirReserva = db.prepare(
    'INSERT INTO reservas (cliente_id, pacote_id, data_reserva, valor_pago) VALUES (?, ?, ?, ?)'
  );

  const popular = db.transaction(() => {
    const ana = inserirCliente.run('Ana Souza', 'ana.souza@email.com', '(75) 99999-1111').lastInsertRowid;
    const bruno = inserirCliente.run('Bruno Lima', 'bruno.lima@email.com', '(75) 98888-2222').lastInsertRowid;
    const carla = inserirCliente.run('Carla Mendes', 'carla.mendes@email.com', '(71) 97777-3333').lastInsertRowid;

    const salvador = inserirPacote.run('Salvador - BA', 899.9, '2027-01-10', '2027-01-15').lastInsertRowid;
    const rio = inserirPacote.run('Rio de Janeiro - RJ', 1499.9, '2027-02-05', '2027-02-10').lastInsertRowid;
    const foz = inserirPacote.run('Foz do Iguaçu - PR', 1199.9, '2027-03-12', '2027-03-16').lastInsertRowid;

    inserirReserva.run(ana, salvador, '2026-12-10', 899.9);
    inserirReserva.run(bruno, salvador, '2026-12-11', 850.0);
    inserirReserva.run(ana, rio, '2026-12-12', 1499.9);
    inserirReserva.run(carla, foz, '2026-12-13', 1199.9);
  });

  popular();
  console.log('Banco populado com dados de exemplo (seed).');
}

// Abre (ou cria) o banco. Precisa ser chamado uma vez, antes de o
// servidor começar a responder requisições (veja o server.js).
async function init() {
  const SQL = await initSqlJs({
    // Diz ao sql.js onde está o arquivo .wasm dentro do node_modules.
    locateFile: (arquivo) => require.resolve(`sql.js/dist/${arquivo}`),
  });

  if (fs.existsSync(CAMINHO_BANCO)) {
    banco = new SQL.Database(fs.readFileSync(CAMINHO_BANCO));
  } else {
    banco = new SQL.Database();
  }

  // Ativa a verificação de chaves estrangeiras (por padrão vem desligada).
  banco.exec('PRAGMA foreign_keys = ON;');

  criarTabelas();
  seed();
  salvar();
}

db.init = init;

module.exports = db;
