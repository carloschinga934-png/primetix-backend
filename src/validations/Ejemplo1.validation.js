// bodegaSucursal.validation.js

import Joi from 'joi';

/* =========================================================
   HELPERS
========================================================= */

const idSchema = Joi.number().integer().positive();

const optionalString = Joi.string().allow('', null);



export const registroEjemplo1Schema = Joi.object({
  nombre: Joi.string().trim().required(),
  idEstado: Joi.number().integer().required(),
});

