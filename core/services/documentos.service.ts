import { randomUUID } from 'node:crypto';
import { createClient } from '../db/server';
import { getAuthUser } from '../db/get-user';
import { ActividadesRepository } from '../repositories/actividades.repository';
import { UserRepository } from '../repositories/usuarios.repository';
import { CreateDocumentUploadSchema } from '../schemas/document-upload.schema';
import {
    DocumentUploadAuthorizationError,
    DocumentUploadValidationError,
    validateDocumentFile,
} from '../utils/document-upload';

export class DocumentosService {

    static async crearUrlsSubida(request: Request, payload: unknown) {
        const parsed = CreateDocumentUploadSchema.safeParse(payload);
        if (!parsed.success) {
            throw new DocumentUploadValidationError(
                `Datos inválidos: ${parsed.error.issues[0]?.message ?? 'Revisa los archivos'}`
            );
        }

        const input = parsed.data;
        const user = await getAuthUser(request);
        let carpetaStorage: string;

        if (input.purpose === 'carpeta_general') {
            await UserRepository.get_org_id_repository(user.id);
            carpetaStorage = `carpetas_generales/${user.id}`;
        } else {
            const actividad = await ActividadesRepository.get_actividad_data(input.actividad_id);
            const esInsumo = input.purpose === 'actividad_insumo';
            const usuarioAutorizado = esInsumo
                ? actividad.cliente_id === user.id
                : actividad.contador_id === user.id;

            if (!usuarioAutorizado) {
                throw new DocumentUploadAuthorizationError('No tienes permiso para subir archivos a esta actividad');
            }

            carpetaStorage = esInsumo
                ? `actividades/${input.actividad_id}`
                : `actividades/${input.actividad_id}/entregables`;
        }

        const archivosValidados = input.files.map((file) => {
            const validation = validateDocumentFile(file);
            if (!validation.valid) {
                throw new DocumentUploadValidationError(`${file.name}: ${validation.error}`);
            }
            return { ...file, extension: validation.extension, contentType: validation.contentType };
        });

        const supabase = await createClient();
        const uploads = await Promise.all(archivosValidados.map(async (file) => {
            const path = `${carpetaStorage}/${randomUUID()}.${file.extension}`;
            const { data, error } = await supabase.storage
                .from('documentos')
                .createSignedUploadUrl(path);

            if (error || !data?.token) {
                throw new Error(`No se pudo preparar la subida de ${file.name}: ${error?.message ?? 'Token no recibido'}`);
            }

            return {
                path: data.path,
                token: data.token,
                contentType: file.contentType,
                name: file.name,
            };
        }));

        return { uploads };
    }

    // Generar una URL firmada segura de descarga por 60 segundos
    static async generarUrlFirmada(documentoId: string, request: Request) {
        await getAuthUser(request);
        const supabase = await createClient();

        console.log(">> generarUrlFirmada called with ID:", documentoId);

        const { data: documento, error: docError } = await supabase
            .from('documento')
            .select('ruta_archivo')
            .eq('id', documentoId)
            .single();

        console.log(">> DB Result:", { documento, docError });

        if (docError || !documento) {
            throw new Error('Documento no encontrado o no tienes permiso para acceder a él');
        }

        console.log(">> Calling createSignedUrl for:", documento.ruta_archivo);

        const { data, error } = await supabase.storage
            .from('documentos')
            .createSignedUrl(documento.ruta_archivo, 60);

        if (error || !data) {
            console.error("Storage Signed URL Error:", error);
            throw new Error(`No se pudo generar el enlace de descarga seguro: ${error?.message || 'Error desconocido'}`);
        }

        console.log(">> Signed URL Success:", data.signedUrl);
        return data.signedUrl;
    }
}
