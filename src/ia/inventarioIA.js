import { preguntarIA } from "./openrouter.js";
import sql from 'mssql';

export async function inventarioIA(req, res) {

  // 🔒 QUERY CONTROLADA
  const { recordset } = await sql.query(`
    SELECT
      p.IdProducto,
      p.Nombre,
      inv.Cantidad AS StockActual,
      ISNULL(SUM(vd.Cantidad) / 30.0, 0) AS PromedioVentaDiaria
    FROM PosProducto p
    JOIN PosInventarioBodegaSucursalDetalle inv 
      ON inv.IdProducto = p.IdProducto
    LEFT JOIN PosVentaDetalle vd 
      ON vd.IdProducto = p.IdProducto
    LEFT JOIN PosVenta v 
      ON v.IdVenta = vd.IdVenta
      AND v.FechaHora >= DATEADD(DAY, -30, GETDATE())
    WHEREW p.IdEmpresa = ${req.user.idEmpresa}
    GROUP BY p.IdProducto, p.Nombre, inv.Cantidad
  `);

  const resultados = [];

  for (const prod of recordset) {

    if (prod.PromedioVentaDiaria <= 0) continue;

    const prompt = `
Producto: ${prod.Nombre}
Stock actual: ${prod.StockActual}
Promedio venta diaria: ${prod.PromedioVentaDiaria.toFixed(2)}

Devuelve SOLO JSON con:
- dias_restantes (numero)
- nivel_riesgo (bajo, medio, alto)
- recomendacion
    `;

    const ia = await preguntarIA(prompt);

    resultados.push({
      IdProducto: prod.IdProducto,
      Producto: prod.Nombre,
      StockActual: prod.StockActual,
      PromedioVentaDiaria: prod.PromedioVentaDiaria,
      ...ia
    });
  }

  return resultados;
}
