import { z } from 'zod';
export declare const scheduleSchema: z.ZodDiscriminatedUnion<"type", [z.ZodObject<{
    type: z.ZodLiteral<"once">;
    runAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "once";
    runAt: string;
}, {
    type: "once";
    runAt: string;
}>, z.ZodObject<{
    type: z.ZodLiteral<"cron">;
    expression: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "cron";
    expression: string;
}, {
    type: "cron";
    expression: string;
}>]>;
export declare const deliverySchema: z.ZodObject<{
    channels: z.ZodArray<z.ZodEnum<["email", "telegram", "webhook"]>, "many">;
    email: z.ZodOptional<z.ZodString>;
    telegramChatId: z.ZodOptional<z.ZodString>;
    webhookUrl: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    channels: ("email" | "telegram" | "webhook")[];
    email?: string | undefined;
    telegramChatId?: string | undefined;
    webhookUrl?: string | undefined;
}, {
    channels: ("email" | "telegram" | "webhook")[];
    email?: string | undefined;
    telegramChatId?: string | undefined;
    webhookUrl?: string | undefined;
}>;
export declare const createJobSchema: z.ZodObject<{
    name: z.ZodString;
    prompt: z.ZodString;
    schedule: z.ZodDiscriminatedUnion<"type", [z.ZodObject<{
        type: z.ZodLiteral<"once">;
        runAt: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        type: "once";
        runAt: string;
    }, {
        type: "once";
        runAt: string;
    }>, z.ZodObject<{
        type: z.ZodLiteral<"cron">;
        expression: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        type: "cron";
        expression: string;
    }, {
        type: "cron";
        expression: string;
    }>]>;
    delivery: z.ZodObject<{
        channels: z.ZodArray<z.ZodEnum<["email", "telegram", "webhook"]>, "many">;
        email: z.ZodOptional<z.ZodString>;
        telegramChatId: z.ZodOptional<z.ZodString>;
        webhookUrl: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    }, {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    name: string;
    prompt: string;
    schedule: {
        type: "once";
        runAt: string;
    } | {
        type: "cron";
        expression: string;
    };
    delivery: {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    };
}, {
    name: string;
    prompt: string;
    schedule: {
        type: "once";
        runAt: string;
    } | {
        type: "cron";
        expression: string;
    };
    delivery: {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    };
}>;
export declare const updateJobSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    prompt: z.ZodOptional<z.ZodString>;
    schedule: z.ZodOptional<z.ZodDiscriminatedUnion<"type", [z.ZodObject<{
        type: z.ZodLiteral<"once">;
        runAt: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        type: "once";
        runAt: string;
    }, {
        type: "once";
        runAt: string;
    }>, z.ZodObject<{
        type: z.ZodLiteral<"cron">;
        expression: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        type: "cron";
        expression: string;
    }, {
        type: "cron";
        expression: string;
    }>]>>;
    delivery: z.ZodOptional<z.ZodObject<{
        channels: z.ZodArray<z.ZodEnum<["email", "telegram", "webhook"]>, "many">;
        email: z.ZodOptional<z.ZodString>;
        telegramChatId: z.ZodOptional<z.ZodString>;
        webhookUrl: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    }, {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    prompt?: string | undefined;
    schedule?: {
        type: "once";
        runAt: string;
    } | {
        type: "cron";
        expression: string;
    } | undefined;
    delivery?: {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    } | undefined;
}, {
    name?: string | undefined;
    prompt?: string | undefined;
    schedule?: {
        type: "once";
        runAt: string;
    } | {
        type: "cron";
        expression: string;
    } | undefined;
    delivery?: {
        channels: ("email" | "telegram" | "webhook")[];
        email?: string | undefined;
        telegramChatId?: string | undefined;
        webhookUrl?: string | undefined;
    } | undefined;
}>;
export declare const jobStatusSchema: z.ZodEnum<["scheduled", "running", "completed", "token_limited", "failed", "paused"]>;
export type Schedule = z.infer<typeof scheduleSchema>;
export type Delivery = z.infer<typeof deliverySchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type JobStatus = z.infer<typeof jobStatusSchema>;
export interface Job {
    id: string;
    userId: string;
    name: string;
    prompt: string;
    schedule: Schedule;
    delivery: Delivery;
    status: JobStatus;
    retryCount: number;
    createdAt: number;
    updatedAt: number;
}
export interface JobHistory {
    id: string;
    jobId: string;
    startedAt: number;
    finishedAt: number | null;
    status: 'success' | 'error' | 'token_limited';
    response: string | null;
    error: string | null;
}
export interface ApiResponse<T> {
    data: T;
    meta?: Record<string, unknown>;
}
export interface ApiError {
    error: string;
    message: string;
    statusCode: number;
}
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const registerSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export interface DeliveryChannel {
    name: string;
    send(payload: {
        to: string;
        subject?: string;
        body: string;
        jobName: string;
    }): Promise<void>;
}
