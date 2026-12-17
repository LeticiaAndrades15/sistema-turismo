// Remove acentos e deixa minúsculo: "São Paulo" -> "sao paulo"
export const normalizarTexto = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// campos: função que devolve a lista de textos onde a busca deve procurar
export function filtrar(lista, termo, campos) {
  const t = normalizarTexto(termo).trim();
  if (!t) return lista;
  return lista.filter((item) => normalizarTexto(campos(item).join(" ")).includes(t));
}