"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSchema = exports.loginSchema = exports.jobStatusSchema = exports.updateJobSchema = exports.createJobSchema = exports.deliverySchema = exports.scheduleSchema = void 0;
const zod_1 = require("zod");
// ─── Job schemas ─────────────────────────────────────────────────────────────
exports.scheduleSchema = zod_1.z.discriminatedUnion('type', [
    zod_1.z.object({
        type: zod_1.z.literal('once'),
        runAt: zod_1.z.string().datetime(), // ISO 8601
    }),
    zod_1.z.object({
        type: zod_1.z.literal('cron'),
        expression: zod_1.z.string().min(1), // e.g. "0 8 * * *"
    }),
]);
exports.deliverySchema = zod_1.z.object({
    channels: zod_1.z.array(zod_1.z.enum(['email', 'telegram', 'webhook'])).min(1),
    email: zod_1.z.string().email().optional(),
    telegramChatId: zod_1.z.string().optional(),
    webhookUrl: zod_1.z.string().url().optional(),
});
exports.createJobSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100),
    prompt: zod_1.z.string().min(1).max(4000),
    schedule: exports.scheduleSchema,
    delivery: exports.deliverySchema,
});
exports.updateJobSchema = exports.createJobSchema.partial();
exports.jobStatusSchema = zod_1.z.enum([
    'scheduled',
    'running',
    'completed',
    'token_limited',
    'failed',
    'paused',
]);
// ─── Auth schemas ─────────────────────────────────────────────────────────────
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
});
exports.registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
});
//# sourceMappingURL=index.js.map