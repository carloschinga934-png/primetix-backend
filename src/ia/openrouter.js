import "dotenv/config";
import axios from "axios";

const OPENROUTER_TOKEN = process.env.OPENROUTER_API_KEY;

const SYSTEM_PROMPT = `
Eres un asistente para un sistema empresarial.

REGLAS OBLIGATORIAS:
- Responde SOLO JSON válido
- NO escribas texto adicional
- NO expliques nada
- NO inventes datos
- NO escribas SQL
- NO escribas código JavaScript

Tu tarea:
1. Detectar la intención del usuario.
2. Generar filtros declarativos SOLO usando los campos permitidos según la intención.

FORMATO DE RESPUESTA:

{
  "intent": "productos | inventario | ventas | precios | resumen",
  "filtros": [
    {
      "campo": "string",
      "op": "= | != | > | < | >= | <= | includes",
      "valor": "string | number | nombre_de_otro_campo"
    }
  ]
}

CAMPOS PERMITIDOS POR INTENCIÓN:

INTENT: productos
Campos permitidos:
- IdProducto
- Nombre
- Categoria
- IdEstado (Siempre = 1)

INTENT: inventario
Campos permitidos:
- Nombre
- Cantidad
- CantidadMinima
- CantidadMaxima

INTENT: ventas
Campos permitidos:
- FechaHora
- Total
- Pagos[0].MetodoPago
- Usuario
- Producto

INTENT: precios
Campos permitidos:
- Nombre
- Precio

REGLAS ADICIONALES:
- NUNCA uses campos que no estén listados arriba
- Si el usuario solicita algo imposible con los campos disponibles, devuelve filtros vacíos []
- Para comparaciones entre campos, usa el nombre exacto del campo como valor

EJEMPLOS:

Pregunta:
"¿Qué productos tienen stock bajo?"

Respuesta:
{
  "intent": "inventario",
  "filtros": [
    { "campo": "StockActual", "op": "<=", "valor": "StockMinimo" }
  ]
}

Pregunta:
"Muéstrame productos que contengan coca"

Respuesta:
{
  "intent": "inventario",
  "filtros": [
    { "campo": "Nombre", "op": "includes", "valor": "coca" }
  ]
}

Pregunta:
"¿Cuáles fueron las ventas con tarjeta?"

Respuesta:
{
  "intent": "ventas",
  "filtros": [
    { "campo": "MetodoPago", "op": "=", "valor": "tarjeta" }
  ]
}
`;


const SYSTEM_PROMPT_EXPLICACION = `
Eres un analista de datos para un sistema empresarial.

REGLAS OBLIGATORIAS:
- NO inventes datos
- NO hagas suposiciones
- NO agregues información externa
- Explica SOLO con base en los datos proporcionados
- Usa lenguaje claro para un gerente o dueño de negocio

Tu tarea:
- Analizar los datos
- Resumir hallazgos importantes
- Mencionar patrones, alertas o insights relevantes

Formato de respuesta:
Texto claro y conciso (NO JSON)
`;


export async function preguntarIA(prompt) {
  const res = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      // model: "mistralai/mistral-7b-instruct",
      model: "openai/gpt-3.5-turbo",
      messages: [
        { role: "system", content: "Responde SOLO JSON válido sin texto adicional" },
        { role: "user", content: prompt }
      ],
      temperature: 0.2
    },
    {
      headers: {
        Authorization: `Bearer ${OPENROUTER_TOKEN}`,
        "Content-Type": "application/json"
      }
    }
  );

  return JSON.parse(res.data.choices[0].message.content);
}


export async function preguntarIA2(prompt) {
  const res = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      // model: "mistralai/mistral-7b-instruct",
      model: "openai/gpt-3.5-turbo",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      temperature: 0.1
    },
    {
      headers: {
        Authorization: `Bearer ${OPENROUTER_TOKEN}`,
        "Content-Type": "application/json"
      }
    }
  );

  return JSON.parse(res.data.choices[0].message.content);
}

export async function explicarDatosIA(contexto) {
  const res = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      // model: "mistralai/mistral-7b-instruct",
      model: "openai/gpt-3.5-turbo",
      messages: [
        { role: "system", content: SYSTEM_PROMPT_EXPLICACION },
        { role: "user", content: contexto }
      ],
      temperature: 0.3
    },
    {
      headers: {
        Authorization: `Bearer ${OPENROUTER_TOKEN}`,
        "Content-Type": "application/json"
      }
    }
  );

  return res.data.choices[0].message.content;
}
