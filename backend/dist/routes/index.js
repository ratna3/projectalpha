"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = __importDefault(require("./auth"));
const projects_1 = __importDefault(require("./projects"));
const health_1 = __importDefault(require("./health"));
const ai_1 = __importDefault(require("./ai"));
const templates_1 = __importDefault(require("./templates"));
const chat_1 = __importDefault(require("./chat"));
const router = (0, express_1.Router)();
router.use('/auth', auth_1.default);
router.use('/projects', projects_1.default);
router.use('/ai', ai_1.default);
router.use('/templates', templates_1.default);
router.use('/chat', chat_1.default);
router.use('/health', health_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map