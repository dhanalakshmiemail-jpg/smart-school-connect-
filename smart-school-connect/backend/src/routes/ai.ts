import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AIService } from '../services/ai';
import { buildPlan } from '../services/aiContext';
import { wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth, requireRole('student', 'teacher', 'parent'));

router.get('/status', wrap(async (_req, res) => res.json(AIService.status())));

router.post(
  '/chat',
  validate(z.object({ message: z.string().trim().min(1).max(2000), task: z.enum(['chat', 'improve_message', 'draft_announcement']).default('chat'), childId: z.string().optional() })),
  wrap(async (req, res) => {
    const { message, task, childId } = req.body;
    const plan = await buildPlan(req.user!, task, message, childId);
    try {
      const out = await AIService.ask(plan.system, plan.prompt);
      res.json({ text: out.text, source: 'ai', provider: out.provider });
    } catch {
      res.json({ text: plan.fallback, source: 'fallback' });
    }
  }),
);

export default router;
