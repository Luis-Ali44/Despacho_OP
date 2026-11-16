import { ActualizarEstatusDTO } from '../schemas/actividad.schema';
import { ActividadesRepository } from '../repositories/actividades.repository';
import { getAuthUser } from '../db/get-user';
import { createClient } from '../db/server';
import { CreateActivityDocumentSchema, CreateDeliverablesSchema } from '../schemas/document-upload.schema';
import {
    DocumentUploadAuthorizationError,
    DocumentUploadValidationError,
    validateUploadedDocument,
} from '../utils/document-upload';

export class ActividadesService {

    private static async limpiarArchivosSubidos(paths: string[], cause: unknown): Promise<never> {
        const supabase = await createClient();
        const { error } = await supabase.storage.from('documentos').remove(paths);
        if (error) {
            const causeMessage = cause instanceof Error ? cause.message : 'Error desconocido';
            throw new Error(`${causeMessage}; no se pudieron limpiar los archivos subidos: ${error.message}`);
        }
        throw cause;
    }

    static async get_actividad(id: string) {
        return await ActividadesRepository.get_actividad_data(id);
    }

    static async getInsumos(actividadId: string) {
        return await ActividadesRepository.getInsumos(actividadId);
    }

    static async actualizarEstatus(actividadId: string, dto: ActualizarEstatusDTO) {
        return await ActividadesRepository.actualizarEstatus(actividadId, dto.estatus);
    }

    // cliente sube un documento a la actividad
    static async subirDocumentoCliente(
        actividadId: string,
        request: Request,
        payload: unknown
    ) {
        const user = await getAuthUser(request);
        const parsed = CreateActivityDocumentSchema.safeParse(payload);
        if (!parsed.success) {
            throw new DocumentUploadValidationError(
                `Datos inválidos: ${parsed.error.issues[0]?.message ?? 'Revisa el archivo'}`
            );
        }
        const { file, tipo_documento_id: tipoDocumentoId } = parsed.data;
        const actividad = await ActividadesRepository.get_actividad_data(actividadId);
        if (actividad.cliente_id !== user.id) {
            throw new DocumentUploadAuthorizationError('No tienes permiso para subir archivos a esta actividad');
        }
        validateUploadedDocument(file, `actividades/${actividadId}`);

        let docRes;
        try {
            docRes = await ActividadesRepository.insertarDocumento({
                actividad_id: actividadId,
                despacho_id: actividad.despacho_id,
                cliente_id: user.id,
                subido_por_id: user.id,
                nombre_archivo: file.name,
                ruta_archivo: file.path,
                tipo_documento_id: tipoDocumentoId ?? undefined,
            });
        } catch (error) {
            await this.limpiarArchivosSubidos([file.path], error);
        }

        return docRes;
    }

    // contador sube el entregable final y cierra la actividad como completada
    static async subirEntregable(
        actividadId: string,
        request: Request,
        payload: unknown
    ) {
        const user = await getAuthUser(request);
        const parsed = CreateDeliverablesSchema.safeParse(payload);
        if (!parsed.success) {
            throw new DocumentUploadValidationError(
                `Datos inválidos: ${parsed.error.issues[0]?.message ?? 'Selecciona al menos un archivo'}`
            );
        }

        const actividad = await ActividadesRepository.get_actividad_data(actividadId);
        if (actividad.contador_id !== user.id) {
            throw new DocumentUploadAuthorizationError('No tienes permiso para subir entregables a esta actividad');
        }

        const prefix = `actividades/${actividadId}/entregables`;
        for (const file of parsed.data.files) validateUploadedDocument(file, prefix);

        let documentosInsertados;
        try {
            documentosInsertados = await ActividadesRepository.insertarDocumentos(
                parsed.data.files.map((file) => ({
                    actividad_id: actividadId,
                    despacho_id: actividad.despacho_id,
                    cliente_id: actividad.cliente_id,
                    subido_por_id: user.id,
                    nombre_archivo: file.name,
                    ruta_archivo: file.path,
                }))
            );
        } catch (error) {
            await this.limpiarArchivosSubidos(parsed.data.files.map((file) => file.path), error);
        }

        // 4. marcamos la actividad como completada (una sola vez)
        await ActividadesRepository.actualizarEstatus(actividadId, 'completada');

        return documentosInsertados;
    }

    static async getResultados(request: Request) {
        const user = await getAuthUser(request);
        const { UserRepository } = await import('@/core/repositories/usuarios.repository');
        const role = await UserRepository.getRoleName(user.id);
        
        const url = new URL(request.url);
        const cliente_id = url.searchParams.get('cliente_id');
        
        if (role === 'contador') {
            if (!cliente_id) throw new Error('El cliente_id es requerido para el contador');
            const soloPendientes = url.searchParams.get('solo_pendientes') === 'true';
            if (soloPendientes) {
                return await ActividadesRepository.getPendientesByCliente(cliente_id);
            }
            return await ActividadesRepository.getResultados(cliente_id);
        }

        // Si es cliente, usa su propio ID
        return await ActividadesRepository.getResultados(user.id);
    }

    // contador consulta sus actividades asignadas
    static async getMisActividades(request: Request) {
        const user = await getAuthUser(request);
        return await ActividadesRepository.findByContador(user.id);
    }

}
