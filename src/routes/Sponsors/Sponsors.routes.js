import { Router } from 'express';

import {
  getSponsors,
} from '../../controllers/Sponsors/Sponsors.controller.js';

const router = Router();

router.get('/', getSponsors);

export default router;