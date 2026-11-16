import { createClient } from '@/core/db/server';
import { getAuthUser } from '@/core/db/get-user';
import { UserRepository } from '@/core/repositories/usuarios.repository';
import { CreateGeneralDocumentSchema } from '@/core/schemas/document-upload.schema';
import { DocumentUploadValidationError, validateUploadedDocument } from '@/core/utils/document-upload';

export class CarpetasService {

    // inserta un documento en la carpeta general sin vincular cotizacion ni actividad
    static async subirArchivoGeneral(request: Request, payload: unknown) {
        const parsed = CreateGeneralDocumentSchema.safeParse(payload);
        if (!parsed.success) {
            throw new DocumentUploadValidationError(
                `Datos inválidos: ${parsed.error.issues[0]?.message ?? 'Revisa el archivo'}`
            );
        }

        const user = await getAuthUser(request);
        const supabase = await createClient();
        const org_id = await UserRepository.get_org_id_repository(user.id);
        const { file, tipo_documento_id: tipoDocumentoId } = parsed.data;
        validateUploadedDocument(file, `carpetas_generales/${user.id}`);

        let carpeta_id = null;
        const { data: carpetaData } = await supabase
            .from('carpeta')
            .select('id')
            .eq('cliente_id', user.id)
            .limit(1)
            .single();

        if (carpetaData) {
            carpeta_id = carpetaData.id;
        } else {
            const { data: nuevaCarpeta, error: errCarpeta } = await supabase
                .from('carpeta')
                .insert({
                    cliente_id: user.id,
                    despacho_id: org_id,
                    nombre: 'General'
                })
                .select()
                .single();
            if (errCarpeta) throw new Error('Error al crear carpeta destino: ' + errCarpeta.message);
            carpeta_id = nuevaCarpeta.id;
        }

        const { data, error } = await supabase
            .from('documento')
            .insert({
                cliente_id: user.id,
                despacho_id: org_id,
                subido_por_id: user.id,
                tipo_documento_id: tipoDocumentoId ?? null,
                nombre_archivo: file.name,
                ruta_archivo: file.path,
                carpeta_id: carpeta_id
                // actividad_id va nulo
            })
            .select()
            .single();

        if (error) {
            const { error: cleanupError } = await supabase.storage
                .from('documentos')
                .remove([file.path]);
            if (cleanupError) {
                throw new Error(`${error.message}; no se pudo limpiar el archivo subido: ${cleanupError.message}`);
            }
            throw new Error(error.message);
        }

        return data;
    }
    // admin consulta las carpetas de todos los clientes agrupados por contador
    static async getArchivosGenerales(request: Request) {
        const user = await getAuthUser(request);
        const { UserRepository } = await import('@/core/repositories/usuarios.repository');
        const role = await UserRepository.getRoleName(user.id);
        
        if (role !== 'admin' && role !== 'owner') {
            throw new Error('No tienes permisos para ver las carpetas generales del despacho');
        }

        const org_id = await UserRepository.get_org_id_repository(user.id);
        const { CarpetasRepository } = await import('@/core/repositories/carpetas.repository');
        return await CarpetasRepository.getCarpetasAdmin(org_id);
    }

    // obtiene los archivos de la carpeta general de un cliente
    static async getArchivosCliente(request: Request) {
        const user = await getAuthUser(request);
        const { UserRepository } = await import('@/core/repositories/usuarios.repository');
        const role = await UserRepository.getRoleName(user.id);
        
        const url = new URL(request.url);
        const cliente_id = url.searchParams.get('cliente_id');
        
        // Si el usuario no es cliente, obligamos a pasar el cliente_id
        const targetClienteId = role === 'cliente' ? user.id : cliente_id;

        if (!targetClienteId) {
            throw new Error('Se requiere especificar un cliente_id');
        }

        const supabase = await createClient();
        
        // Buscamos documentos sin actividad asignada
        const { data, error } = await supabase
            .from('documento')
            .select(`
                id,
                nombre_archivo,
                ruta_archivo,
                fecha_creacion,
                tipo_documento_id,
                tipo_documento ( id, nombre )
            `)
            .eq('cliente_id', targetClienteId)
            .is('actividad_id', null)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }
}
