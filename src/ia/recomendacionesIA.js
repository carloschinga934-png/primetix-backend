import sql from 'mssql';
import { preguntarIA } from "./openrouter.js";

export async function recomendacionesIA(req, res) {

  const { recordset } = await sql.query`
      SELECT TOP 5
        p.Nombre,
        COUNT(*) AS Frecuencia
      FROM PosVentaDetalle vd1
      JOIN PosVentaDetalle vd2 
        ON vd1.IdVenta = vd2.IdVenta
       AND vd1.IdProducto <> vd2.IdProducto
      JOIN PosProducto p 
        ON p.IdProducto = vd2.IdProducto
      WHERE vd1.IdProducto = ${req.params.idProducto}
      AND p.IdEmpresa = ${req.user.idEmpresa}
      GROUP BY p.Nombre
      ORDER BY Frecuencia DESC
    `;

  if (recordset.length === 0) return null;

  const prompt = `
Producto base: ${recordset[0].Nombre}
Productos comprados juntos:
${recordset.map(p => `- ${p.Nombre}: ${p.Frecuencia}`).join("\n")}

Devuelve SOLO JSON:
- recomendado
- razon
- confianza (0 a 1)
  `;

  return await preguntarIA(prompt);
}
