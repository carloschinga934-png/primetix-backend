import Joi from 'joi';

export const createInvitationSchema = Joi.object({
  eventId: Joi.string()
    .guid({ version: ['uuidv4', 'uuidv5'] })
    .required(),

  identification: Joi.string()
    .trim()
    .max(100)
    .allow(null, '')
    .optional(),

  completeName: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required(),

  heAttended: Joi.boolean()
    .default(false)
    .optional(),
});

export const getInvitationByIdSchema = Joi.object({
  id: Joi.string()
    .guid({ version: ['uuidv4', 'uuidv5'] })
    .required(),
});
export const updateInvitationSchema = Joi.object({
  identification: Joi.string()
    .trim()
    .max(100)
    .allow(null, '')
    .optional(),

  completeName: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .optional(),

  heAttended: Joi.boolean()
    .optional(),
})
  .min(1);