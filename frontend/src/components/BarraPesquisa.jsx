export default function BarraPesquisa({ valor, onChange, placeholder, total, exibidos }) {
  return (
    <div className="pesquisa">
      <input
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {valor && (
        <span className="pesquisa-contagem">
          {exibidos} de {total} resultado(s)
        </span>
      )}
    </div>
  );
}