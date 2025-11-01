"use strict";
/**
 * Validation Type Definitions
 * Types for code validation, syntax checking, and dependency resolution
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationType = exports.ValidationSeverity = void 0;
var ValidationSeverity;
(function (ValidationSeverity) {
    ValidationSeverity["ERROR"] = "error";
    ValidationSeverity["WARNING"] = "warning";
    ValidationSeverity["INFO"] = "info";
})(ValidationSeverity || (exports.ValidationSeverity = ValidationSeverity = {}));
var ValidationType;
(function (ValidationType) {
    ValidationType["SYNTAX"] = "syntax";
    ValidationType["TYPE"] = "type";
    ValidationType["DEPENDENCY"] = "dependency";
    ValidationType["STYLE"] = "style";
    ValidationType["SECURITY"] = "security";
})(ValidationType || (exports.ValidationType = ValidationType = {}));
//# sourceMappingURL=validation.types.js.map