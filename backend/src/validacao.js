// Funções pequenas de validação, usadas pelas rotas.
// Cada função devolve uma mensagem de erro (texto) ou null se estiver tudo certo.

// Confere se os campos obrigatórios foram preenchidos.
function camposObrigatorios(corpo, campos) {
  for (const campo of campos) {
    const valor = corpo[campo];
    if (valor === undefined || valor === null || String(valor).trim() === '') {
      return `O campo "${campo}" é obrigatório.`;
    }
  }
  return null;
}

// Validação simples de e-mail (precisa ter @ e um ponto depois).
function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email));
}

// Confere se a data está no formato AAAA-MM-DD e é uma data real.
function dataValida(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data))) return false;
  const d = new Date(`${data}T00:00:00`);
  return !Number.isNaN(d.getTime());
}

// Confere se o valor é um número maior ou igual a zero.
function numeroNaoNegativo(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 0;
}

module.exports = { camposObrigatorios, emailValido, dataValida, numeroNaoNegativo };
