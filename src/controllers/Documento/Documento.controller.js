import * as service from '../../services/Documento/Documento.service.js';

export async function listarDocumento(req, res) {
  try {
    const token = await service.listarDocumento(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function registroDocumento(req, res) {
  try {
    const token = await service.registroDocumento(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function eliminarArchivo(req, res) {
  try {
    const token = await service.eliminarArchivo(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function eliminarDocumento(req, res) {
  try {
    const token = await service.eliminarDocumento(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

//------------------------------Documento Base-------------------------------------------//

export async function listarEmpresaContratistaDocumentoBase(req, res) {
  try {
    const token = await service.listarEmpresaContratistaDocumentoBase(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function registroEmpresaContratistaDocumentoBase(req, res) {
  try {
    const token = await service.registroEmpresaContratistaDocumentoBase(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function eliminarEmpresaContratistaDocumentoBase(req, res) {
  try {
    const token = await service.eliminarEmpresaContratistaDocumentoBase(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

//------------------------------Documento Contratista Base-------------------------------------------//

export async function listarEmpresaDocumentoBase(req, res) {
  try {
    const token = await service.listarEmpresaDocumentoBase(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function registroEmpresaDocumentoBase(req, res) {
  try {
    const token = await service.registroEmpresaDocumentoBase(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}

export async function eliminarEmpresaDocumentoBase(req, res) {
  try {
    const token = await service.eliminarEmpresaDocumentoBase(req);
    res.json(token);
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
}