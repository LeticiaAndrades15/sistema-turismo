import { reservaDAO } from "../daos/ReservaDAO";

export default function Relatorio() {
  const agrupado = reservaDAO.listarCompleto().reduce((acc, r) => {
    const destino = r.pacote?.destino ?? "(pacote removido)";
    acc[destino] ??= { quantidade: 0, total: 0 };
    acc[destino].quantidade += 1;
    acc[destino].total += Number(r.valorPago);
    return acc;
  }, {});

  return (
    <div>
      <h2>Reservas por destino</h2>
      <table>
        <thead>
          <tr>
            <th>Destino</th>
            <th>Nº de reservas</th>
            <th>Total arrecadado</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(agrupado).map(([destino, d]) => (
            <tr key={destino}>
              <td>{destino}</td>
              <td>{d.quantidade}</td>
              <td>R$ {d.total.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}