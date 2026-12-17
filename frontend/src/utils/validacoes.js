const DDDS_VALIDOS = [
  11, 12, 13, 14, 15, 16, 17, 18, 19,
  21, 22, 24, 27, 28,
  31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49,
  51, 53, 54, 55,
  61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79,
  81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99,
];

// Remove espaços duplicados e das pontas
export const normalizarNome = (nome) => nome.trim().replace(/\s+/g, " ");

// Impede digitar números e símbolos no campo nome
export const limparNome = (valor) => valor.replace(/[^\p{L}\s'’-]/gu, "");

export function validarNome(nome) {
  const n = normalizarNome(nome);
  if (!n) return "Informe o nome.";

  const palavras = n.split(" ");
  const palavraValida = /^\p{L}+(?:['’-]\p{L}+)*$/u;

  if (!palavras.every((p) => palavraValida.test(p))) {
    return "O nome deve conter apenas letras.";
  }
  if (palavras.length < 2) return "Informe nome e sobrenome.";
  if (palavras.some((p) => p.length < 2 && !/^[eE]$/.test(p))) {
    return "Cada parte do nome precisa ter pelo menos 2 letras.";
  }
  return "";
}

export const normalizarEmail = (email) => email.trim().toLowerCase();

export function validarEmail(email) {
  const e = normalizarEmail(email);
  if (!e) return "Informe o e-mail.";

  const regex = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
  if (!regex.test(e) || e.includes("..") || e.startsWith(".") || e.includes(".@")) {
    return "E-mail inválido. Exemplo: nome@dominio.com";
  }
  return "";
}

// Aplica a máscara (62) 91234-5678 enquanto digita
export function formatarTelefone(valor) {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function validarTelefone(telefone) {
  const d = telefone.replace(/\D/g, "");
  if (!d) return "Informe o telefone.";
  if (d.length !== 10 && d.length !== 11) {
    return "Telefone deve ter DDD + 8 ou 9 dígitos.";
  }
  if (!DDDS_VALIDOS.includes(Number(d.slice(0, 2)))) return "DDD inválido.";
  if (d.length === 11 && d[2] !== "9") return "Celular deve começar com 9 após o DDD.";
  if (d.length === 10 && !/[2-5]/.test(d[2])) return "Telefone fixo inválido.";
  if (/^(\d)\1+$/.test(d.slice(2))) return "Número de telefone inválido.";
  return "";
}