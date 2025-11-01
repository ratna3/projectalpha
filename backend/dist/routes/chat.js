"use strict";
/**
 * Chat Routes
 *
 * API routes for chat operations.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const chatController_1 = require("../controllers/chatController");
const router = (0, express_1.Router)();
// Chat messages
router.post('/message', chatController_1.sendMessage);
// Chat sessions
router.get('/sessions', chatController_1.getSessions);
router.post('/sessions', chatController_1.createSession);
router.get('/sessions/:id', chatController_1.getSession);
router.put('/sessions/:id', chatController_1.updateSession);
router.delete('/sessions/:id', chatController_1.deleteSession);
exports.default = router;
//# sourceMappingURL=chat.js.map