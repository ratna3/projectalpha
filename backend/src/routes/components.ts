import { Router } from 'express';
import { componentController } from '../controllers/componentController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Public routes (no authentication required for browsing)
router.get('/categories', componentController.getCategories.bind(componentController));
router.get('/statistics', componentController.getStatistics.bind(componentController));
router.get('/search', componentController.searchComponents.bind(componentController));
router.get('/popular', componentController.getPopular.bind(componentController));
router.get('/', componentController.listComponents.bind(componentController));
router.get('/:id', componentController.getComponent.bind(componentController));
router.get('/:id/docs', componentController.getDocumentation.bind(componentController));
router.post('/:id/preview', componentController.generatePreview.bind(componentController));
router.get(
  '/:id/customization-options',
  componentController.getCustomizationOptions.bind(componentController)
);

// Protected routes (authentication required)
router.use(authenticate);

// Component management
router.post('/', componentController.createComponent.bind(componentController));
router.put('/:id', componentController.updateComponent.bind(componentController));
router.delete('/:id', componentController.deleteComponent.bind(componentController));

// Generation
router.post('/generate', componentController.generateComponent.bind(componentController));
router.post(
  '/:id/variants/generate',
  componentController.generateVariant.bind(componentController)
);

// Customization
router.post('/:id/customize', componentController.customizeComponent.bind(componentController));
router.post('/:id/save', componentController.saveToUserLibrary.bind(componentController));

// User library
router.get('/user/library', componentController.getUserComponents.bind(componentController));

export default router;
