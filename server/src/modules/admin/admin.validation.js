const Joi = require('joi');
const { VERIFICATION_STATUS } = require('../../shared/utils/constants');

const verifyEntitySchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(VERIFICATION_STATUS))
    .required(),
  rejectionReason: Joi.string().trim().max(300).optional().allow(''),
});

module.exports = {
  verifyEntitySchema,
};
