import { z } from 'zod';

const UploadFileSchema = z.object({
    name: z.string().min(1).max(255),
    size: z.number().int().positive(),
    type: z.string().max(255).optional(),
});

export const CreateDocumentUploadSchema = z.discriminatedUnion('purpose', [
    z.object({
        purpose: z.literal('carpeta_general'),
        files: z.array(UploadFileSchema).length(1),
    }),
    z.object({
        purpose: z.literal('actividad_insumo'),
        actividad_id: z.string().uuid(),
        files: z.array(UploadFileSchema).length(1),
    }),
    z.object({
        purpose: z.literal('actividad_entregable'),
        actividad_id: z.string().uuid(),
        files: z.array(UploadFileSchema).min(1),
    }),
]);

const UploadedFileSchema = UploadFileSchema.extend({
    path: z.string().min(1).max(1024),
});

export const CreateGeneralDocumentSchema = z.object({
    file: UploadedFileSchema,
    tipo_documento_id: z.string().uuid().nullable().optional(),
});

export const CreateActivityDocumentSchema = z.object({
    file: UploadedFileSchema,
    tipo_documento_id: z.string().uuid().nullable().optional(),
});

export const CreateDeliverablesSchema = z.object({
    files: z.array(UploadedFileSchema).min(1),
});

export type CreateDocumentUploadDTO = z.infer<typeof CreateDocumentUploadSchema>;
export type UploadedFileDTO = z.infer<typeof UploadedFileSchema>;
