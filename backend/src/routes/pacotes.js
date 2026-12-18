// CRUD de pacotes de viagem.
// Relacionamento: cada pacote volta junto com os clientes que o reservaram.

const express = require('express');
const db = require('../database');
const { camposObrigatorios, dataValida, numeroNaoNegativo } = require('../validacao');

const router = express.Router();

// Busca os clientes que reservaram um pacote (via tabela reservas).
function clientesDoPacote(pacoteId) {
  return db.prepare(`
    SELECT c.id, c.nome, c.email, c.telefone,
           r.id AS reserva_id, r.data_reserva, r.valor_pago
    FROM reservas r
    JOIN clientes c ON c.id = r.cliente_id
    WHERE r.pacote_id = ?
    ORDER BY r.data_reserva
  `).all(pacoteId);
}

// Monta o objeto do pacote já com o relacionamento.
function comClientes(pacote) {
  const clientes = clientesDoPacote(pacote.id);
  return { ...pacote, clientes, total_reservas: clientes.length };
}

function validar(corpo) {
  const erro = camposObrigatorios(corpo, ['destino', 'preco', 'data_ida', 'data_volta']);
  if (erro) return erro;
  if (!numeroNaoNegativo(corpo.preco)) return 'O preço deve ser um número maior ou igual a zero.';
  if (!dataValida(corpo.data_ida)) return 'A data de ida deve estar no formato AAAA-MM-DD.';
  if (!dataValida(corpo.data_volta)) return 'A data de volta deve estar no formato AAAA-MM-DD.';
  if (corpo.data_volta < corpo.data_ida) return 'A data de volta não pode ser antes da data de ida.';
  return null;
}

// GET /api/pacotes?q=salvador -> lista (com busca opcional por destino, preço ou data)
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim();
  let pacotes;
  if (q) {
    const termo = `%${q}%`;
    pacotes = db.prepare(`
      SELECT DISTINCT p.*
      FROM pacotes p
      LEFT JOIN reservas r ON r.pacote_id = p.id
      LEFT JOIN clientes c ON c.id = r.cliente_id
      WHERE p.destino LIKE ? OR CAST(p.preco AS TEXT) LIKE ?
         OR p.data_ida LIKE ? OR p.data_volta LIKE ? OR c.nome LIKE ?
      ORDER BY p.data_ida
    `).all(termo, termo, termo, termo, termo);
  } else {
    pacotes = db.prepare('SELECT * FROM pacotes ORDER BY data_ida').all();
  }
  res.json(pacotes.map(comClientes));
});

// GET /api/pacotes/:id -> um pacote, com os clientes vinculados
router.get('/:id', (req, res) => {
  const pacote = db.prepare('SELECT * FROM pacotes WHERE id = ?').get(req.params.id);
  if (!pacote) return res.status(404).json({ erro: 'Pacote não encontrado.' });
  res.json(comClientes(pacote));
});

// POST /api/pacotes -> cadastra um pacote novo
router.post('/', (req, res) => {
  const erro = validar(req.body || {});
  if (erro) return res.status(400).json({ erro });

  const { destino, preco, data_ida, data_volta } = req.body;
  const resultado = db.prepare(
    'INSERT INTO pacotes (destino, preco, data_ida, data_volta) VALUES (?, ?, ?, ?)'
  ).run(destino.trim(), Number(preco), data_ida, data_volta);
  const pacote = db.prepare('SELECT * FROM pacotes WHERE id = ?').get(resultado.lastInsertRowid);
  res.status(201).json(comClientes(pacote));
});

// PUT /api/pacotes/:id -> atualiza um pacote existente
router.put('/:id', (req, res) => {
  const pacote = db.prepare('SELECT * FROM pacotes WHERE id = ?').get(req.params.id);
  if (!pacote) return res.status(404).json({ erro: 'Pacote não encontrado.' });

  const erro = validar(req.body || {});
  if (erro) return res.status(400).json({ erro });

  const { destino, preco, data_ida, data_volta } = req.body;
  db.prepare(
    'UPDATE pacotes SET destino = ?, preco = ?, data_ida = ?, data_volta = ? WHERE id = ?'
  ).run(destino.trim(), Number(preco), data_ida, data_volta, req.params.id);
  const atualizado = db.prepare('SELECT * FROM pacotes WHERE id = ?').get(req.params.id);
  res.json(comClientes(atualizado));
});

// DELETE /api/pacotes/:id -> exclui o pacote (e as reservas dele, pelo CASCADE)
router.delete('/:id', (req, res) => {
  const resultado = db.prepare('DELETE FROM pacotes WHERE id = ?').run(req.params.id);
  if (resultado.changes === 0) {
    return res.status(404).json({ erro: 'Pacote não encontrado.' });
  }
  res.json({ mensagem: 'Pacote excluído com sucesso.' });
});

module.exports = router;
