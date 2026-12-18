// CRUD de reservas.
// A reserva é a tabela que liga cliente e pacote: cada reserva
// guarda o cliente_id e o pacote_id (chaves estrangeiras).
// Nas consultas, usamos JOIN para trazer também o nome do cliente
// e o destino do pacote, que é o que a tela de Reservas mostra.

const express = require('express');
const db = require('../database');
const { camposObrigatorios, dataValida, numeroNaoNegativo } = require('../validacao');

const router = express.Router();

// Consulta base: reserva + dados do cliente + dados do pacote.
const CONSULTA = `
  SELECT r.id, r.cliente_id, r.pacote_id, r.data_reserva, r.valor_pago,
         c.nome AS cliente_nome, c.email AS cliente_email, c.telefone AS cliente_telefone,
         p.destino AS pacote_destino, p.preco AS pacote_preco,
         p.data_ida AS pacote_data_ida, p.data_volta AS pacote_data_volta
  FROM reservas r
  JOIN clientes c ON c.id = r.cliente_id
  JOIN pacotes p ON p.id = r.pacote_id
`;

// Organiza a linha do banco em um objeto com cliente e pacote aninhados.
function formatar(linha) {
  if (!linha) return null;
  return {
    id: linha.id,
    cliente_id: linha.cliente_id,
    pacote_id: linha.pacote_id,
    data_reserva: linha.data_reserva,
    valor_pago: linha.valor_pago,
    cliente: {
      id: linha.cliente_id,
      nome: linha.cliente_nome,
      email: linha.cliente_email,
      telefone: linha.cliente_telefone,
    },
    pacote: {
      id: linha.pacote_id,
      destino: linha.pacote_destino,
      preco: linha.pacote_preco,
      data_ida: linha.pacote_data_ida,
      data_volta: linha.pacote_data_volta,
    },
  };
}

function buscarPorId(id) {
  return formatar(db.prepare(`${CONSULTA} WHERE r.id = ?`).get(id));
}

function validar(corpo) {
  const erro = camposObrigatorios(corpo, ['cliente_id', 'pacote_id', 'data_reserva', 'valor_pago']);
  if (erro) return erro;
  if (!dataValida(corpo.data_reserva)) return 'A data da reserva deve estar no formato AAAA-MM-DD.';
  if (!numeroNaoNegativo(corpo.valor_pago)) return 'O valor pago deve ser um número maior ou igual a zero.';

  // Confere se o cliente e o pacote informados realmente existem.
  const cliente = db.prepare('SELECT id FROM clientes WHERE id = ?').get(corpo.cliente_id);
  if (!cliente) return 'Cliente informado não existe.';
  const pacote = db.prepare('SELECT id FROM pacotes WHERE id = ?').get(corpo.pacote_id);
  if (!pacote) return 'Pacote informado não existe.';
  return null;
}

// GET /api/reservas?q=ana -> lista (com busca opcional por cliente, destino, data ou valor)
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim();
  let linhas;
  if (q) {
    const termo = `%${q}%`;
    linhas = db.prepare(`
      ${CONSULTA}
      WHERE c.nome LIKE ? OR p.destino LIKE ? OR r.data_reserva LIKE ?
         OR CAST(r.valor_pago AS TEXT) LIKE ?
      ORDER BY r.data_reserva
    `).all(termo, termo, termo, termo);
  } else {
    linhas = db.prepare(`${CONSULTA} ORDER BY r.data_reserva`).all();
  }
  res.json(linhas.map(formatar));
});

// GET /api/reservas/:id -> uma reserva, com cliente e pacote
router.get('/:id', (req, res) => {
  const reserva = buscarPorId(req.params.id);
  if (!reserva) return res.status(404).json({ erro: 'Reserva não encontrada.' });
  res.json(reserva);
});

// POST /api/reservas -> cria uma reserva ligando um cliente a um pacote
router.post('/', (req, res) => {
  const erro = validar(req.body || {});
  if (erro) return res.status(400).json({ erro });

  const { cliente_id, pacote_id, data_reserva, valor_pago } = req.body;
  const resultado = db.prepare(
    'INSERT INTO reservas (cliente_id, pacote_id, data_reserva, valor_pago) VALUES (?, ?, ?, ?)'
  ).run(Number(cliente_id), Number(pacote_id), data_reserva, Number(valor_pago));
  res.status(201).json(buscarPorId(resultado.lastInsertRowid));
});

// PUT /api/reservas/:id -> atualiza uma reserva existente
router.put('/:id', (req, res) => {
  const existente = db.prepare('SELECT id FROM reservas WHERE id = ?').get(req.params.id);
  if (!existente) return res.status(404).json({ erro: 'Reserva não encontrada.' });

  const erro = validar(req.body || {});
  if (erro) return res.status(400).json({ erro });

  const { cliente_id, pacote_id, data_reserva, valor_pago } = req.body;
  db.prepare(
    'UPDATE reservas SET cliente_id = ?, pacote_id = ?, data_reserva = ?, valor_pago = ? WHERE id = ?'
  ).run(Number(cliente_id), Number(pacote_id), data_reserva, Number(valor_pago), req.params.id);
  res.json(buscarPorId(req.params.id));
});

// DELETE /api/reservas/:id -> exclui uma reserva
router.delete('/:id', (req, res) => {
  const resultado = db.prepare('DELETE FROM reservas WHERE id = ?').run(req.params.id);
  if (resultado.changes === 0) {
    return res.status(404).json({ erro: 'Reserva não encontrada.' });
  }
  res.json({ mensagem: 'Reserva excluída com sucesso.' });
});

module.exports = router;
