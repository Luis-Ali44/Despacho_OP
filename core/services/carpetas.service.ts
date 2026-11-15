import { createClient } from '@/core/db/server';
import { getAuthUser } from '@/core/db/get-user';

export class CarpetasService {

    // inserta un documento en la carpeta general sin vincular cotizacion ni actividad
    static async subirArchivoGeneral(request: Request, formData: FormData) {
        const user = await getAuthUser(request);
        const supabase = await createClient();

        const archivo = formData.get('archivo') as File;
        const tipoDocumentoId = formData.get('tipo_documento_id') as string | null;
        const clienteIdParam = formData.get('cliente_id') as string | null;

        if (!archivo) throw new Error('El archivo es requerido');

        // Si mandamos cliente_id (ej. contador), lo usamos. Si no, usamos el del usuario (ej. cliente)
        const cliente_id = clienteIdParam || user.id;

        // Convertir y subir a storage
        const buffer = Buffer.from(await archivo.arrayBuffer());
        const extension = archivo.name.split('.').pop();
        const nombreUnico = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
        const rutaStorage = `carpetas_generales/${cliente_id}/${nombreUnico}`;

        const { ActividadesRepository } = await import('@/core/repositories/actividades.repository');
        
        const rutaGuardada = await ActividadesRepository.subirArchivoStorage(
            'documentos',
            rutaStorage,
            buffer,
            archivo.type
        );

        const { UserRepository } = await import('@/core/repositories/usuarios.repository');
        const org_id = await UserRepository.get_org_id_repository(user.id);

        let carpeta_id = null;
        const { data: carpetaData } = await supabase
            .from('carpeta')
            .select('id')
            .eq('cliente_id', cliente_id)
            .limit(1)
            .single();

        if (carpetaData) {
            carpeta_id = carpetaData.id;
        } else {
            const { data: nuevaCarpeta, error: errCarpeta } = await supabase
                .from('carpeta')
                .insert({
                    cliente_id: cliente_id,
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
                cliente_id: cliente_id,
                despacho_id: org_id,
                subido_por_id: user.id,
                tipo_documento_id: tipoDocumentoId ?? null,
                nombre_archivo: archivo.name,
                ruta_archivo: rutaGuardada,
                carpeta_id: carpeta_id
                // actividad_id va nulo
            })
            .select()
            .single();

        if (error) throw new Error(error.message);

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
