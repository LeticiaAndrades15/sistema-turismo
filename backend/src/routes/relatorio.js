// Relatório: reservas agrupadas por destino.
// Usa GROUP BY para contar as reservas e somar o valor arrecadado
// de cada destino, igual à tela de Relatório do front-end.

const express = require('express');
const db = require('../database');

const router = express.Router();

// GET /api/relatorio/reservas-por-destino
router.get('/reservas-por-destino', (req, res) => {
  const linhas = db.prepare(`
    SELECT p.destino,
           COUNT(r.id) AS total_reservas,
           COALESCE(SUM(r.valor_pago), 0) AS total_arrecadado
    FROM pacotes p
    LEFT JOIN reservas r ON r.pacote_id = p.id
    GROUP BY p.id, p.destino
    ORDER BY total_arrecadado DESC
  `).all();

  // Arredonda o total arrecadado para 2 casas decimais.
  const relatorio = linhas.map((linha) => ({
    destino: linha.destino,
    total_reservas: linha.total_reservas,
    total_arrecadado: Math.round(linha.total_arrecadado * 100) / 100,
  }));

  res.json(relatorio);
});

module.exports = router;
