import * as service from '../../services/Contratista/Contratista.service.js';

export async function listarContratista(req, res) {
  try {
    const token = await service.listarContratista(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function registroContratista(req, res) {
  try {
    const token = await service.registroContratista(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function eliminarContratista(req, res) {
  try {
    const token = await service.eliminarContratista(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}