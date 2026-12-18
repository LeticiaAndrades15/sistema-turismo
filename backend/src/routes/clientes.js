// CRUD de clientes.
// Relacionamento: cada cliente volta junto com os pacotes que ele reservou.

const express = require('express');
const db = require('../database');
const { camposObrigatorios, emailValido } = require('../validacao');

const router = express.Router();

// Busca os pacotes reservados por um cliente (via tabela reservas).
function pacotesDoCliente(clienteId) {
  return db.prepare(`
    SELECT p.id, p.destino, p.preco, p.data_ida, p.data_volta,
           r.id AS reserva_id, r.data_reserva, r.valor_pago
    FROM reservas r
    JOIN pacotes p ON p.id = r.pacote_id
    WHERE r.cliente_id = ?
    ORDER BY r.data_reserva
  `).all(clienteId);
}

// Monta o objeto do cliente já com o relacionamento.
function comPacotes(cliente) {
  return { ...cliente, pacotes_reservados: pacotesDoCliente(cliente.id) };
}

function validar(corpo) {
  const erro = camposObrigatorios(corpo, ['nome', 'email', 'telefone']);
  if (erro) return erro;
  if (!emailValido(corpo.email)) return 'Informe um e-mail válido.';
  return null;
}

// GET /api/clientes?q=ana  -> lista (com busca opcional por nome, e-mail ou telefone)
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim();
  let clientes;
  if (q) {
    const termo = `%${q}%`;
    clientes = db.prepare(`
      SELECT * FROM clientes
      WHERE nome LIKE ? OR email LIKE ? OR telefone LIKE ? OR CAST(id AS TEXT) = ?
      ORDER BY nome
    `).all(termo, termo, termo, q);
  } else {
    clientes = db.prepare('SELECT * FROM clientes ORDER BY nome').all();
  }
  res.json(clientes.map(comPacotes));
});

// GET /api/clientes/:id -> um cliente, com os pacotes reservados
router.get('/:id', (req, res) => {
  const cliente = db.prepare('SELECT * FROM clientes WHERE id = ?').get(req.params.id);
  if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado.' });
  res.json(comPacotes(cliente));
});

// POST /api/clientes -> cadastra um cliente novo
router.post('/', (req, res) => {
  const erro = validar(req.body || {});
  if (erro) return res.status(400).json({ erro });

  const { nome, email, telefone } = req.body;
  try {
    const resultado = db.prepare(
      'INSERT INTO clientes (nome, email, telefone) VALUES (?, ?, ?)'
    ).run(nome.trim(), email.trim(), telefone.trim());
    const cliente = db.prepare('SELECT * FROM clientes WHERE id = ?').get(resultado.lastInsertRowid);
    res.status(201).json(comPacotes(cliente));
  } catch (e) {
    // E-mail repetido cai aqui, por causa do UNIQUE da tabela.
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ erro: 'Já existe um cliente com esse e-mail.' });
    }
    throw e;
  }
});

// PUT /api/clientes/:id -> atualiza um cliente existente
router.put('/:id', (req, res) => {
  const cliente = db.prepare('SELECT * FROM clientes WHERE id = ?').get(req.params.id);
  if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado.' });

  const erro = validar(req.body || {});
  if (erro) return res.status(400).json({ erro });

  const { nome, email, telefone } = req.body;
  try {
    db.prepare('UPDATE clientes SET nome = ?, email = ?, telefone = ? WHERE id = ?')
      .run(nome.trim(), email.trim(), telefone.trim(), req.params.id);
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ erro: 'Já existe um cliente com esse e-mail.' });
    }
    throw e;
  }
  const atualizado = db.prepare('SELECT * FROM clientes WHERE id = ?').get(req.params.id);
  res.json(comPacotes(atualizado));
});

// DELETE /api/clientes/:id -> exclui o cliente (e as reservas dele, pelo CASCADE)
router.delete('/:id', (req, res) => {
  const resultado = db.prepare('DELETE FROM clientes WHERE id = ?').run(req.params.id);
  if (resultado.changes === 0) {
    return res.status(404).json({ erro: 'Cliente não encontrado.' });
  }
  res.json({ mensagem: 'Cliente excluído com sucesso.' });
});

module.exports = router;
