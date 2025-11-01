"use strict";
/**
 * AI Service Type Definitions
 * Defines interfaces and types for AI integration
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerationType = exports.AIProvider = void 0;
var AIProvider;
(function (AIProvider) {
    AIProvider["GEMINI"] = "gemini";
    AIProvider["OPENAI"] = "openai";
    AIProvider["CLAUDE"] = "claude";
})(AIProvider || (exports.AIProvider = AIProvider = {}));
var GenerationType;
(function (GenerationType) {
    GenerationType["COMPONENT"] = "component";
    GenerationType["API_ENDPOINT"] = "api_endpoint";
    GenerationType["DATABASE_SCHEMA"] = "database_schema";
    GenerationType["TYPESCRIPT_TYPES"] = "typescript_types";
    GenerationType["STYLES"] = "styles";
    GenerationType["FULL_STACK"] = "full_stack";
})(GenerationType || (exports.GenerationType = GenerationType = {}));
//# sourceMappingURL=ai.types.js.map