import { createClient } from "@/core/db/server"

export class ActividadesRepository {

    // obtener datos de la actividad
    public static async get_actividad_data(id: string): Promise<any> {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from("actividad")
            .select()
            .eq('id', id)
            .single();

        if (error || !data) throw new Error(`Actividad no encontrada`);
        return data;
    }

    // obtener estatus id por nombre
    private static async getEstatusId(nombre: string): Promise<string> {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('estatus_actividad')
            .select('id')
            .eq('nombre', nombre)
            .single();

        if (error || !data) throw new Error(`Estatus no encontrado: ${nombre}`);
        return data.id as string;
    }

    // obtener insumos de la actividad (notas y documentos del cliente)
    public static async getInsumos(actividadId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('actividad')
            .select(`
                cotizacion(descripcion),
                documento(id, nombre_archivo, ruta_archivo)
            `)
            .eq('id', actividadId)
            .single();

        if (error) throw new Error(error.message);
        return data;
    }

    // actualizar estatus de la actividad
    public static async actualizarEstatus(actividadId: string, nombreEstatus: string) {
        const supabase = await createClient();
        const estatusId = await this.getEstatusId(nombreEstatus);

        const { data, error } = await supabase
            .from('actividad')
            .update({ estatus_id: estatusId })
            .eq('id', actividadId)
            .select()
            .single();

        if (error) throw new Error(error.message);
        return data;
    }

    // insertar documento en la tabla documento
    public static async insertarDocumento(payload: {
        actividad_id: string;
        despacho_id: string;
        cliente_id: string;
        subido_por_id: string;
        nombre_archivo: string;
        ruta_archivo: string;
        tipo_documento_id?: string;
    }) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('documento')
            .insert(payload)
            .select()
            .single();

        if (error) throw new Error(error.message);
        return data;
    }

    public static async insertarDocumentos(payload: Array<{
        actividad_id: string;
        despacho_id: string;
        cliente_id: string;
        subido_por_id: string;
        nombre_archivo: string;
        ruta_archivo: string;
        tipo_documento_id?: string;
    }>) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('documento')
            .insert(payload)
            .select();

        if (error) throw new Error(error.message);
        return data;
    }

    // obtener resultados del cliente (actividades con documentos y estatus)
    public static async getResultados(clienteId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('actividad')
            .select(`
                *,
                documentos:documento(id, nombre_archivo, ruta_archivo, subido_por_id),
                estatus_actividad(nombre),
                cotizacion(titulo, descripcion)
            `)
            .eq('cliente_id', clienteId)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data.map((act: any) => ({ ...act, created_at: act.fecha_creacion }));
    }

    // contador consulta sus actividades asignadas
    public static async findByContador(contadorId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('actividad')
            .select(`
                id, titulo, descripcion, fecha_creacion,
                estatus_actividad(nombre),
                usuario!actividad_cliente_id_fkey(nombre, apellido_paterno)
            `)
            .eq('contador_id', contadorId)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }

    // actividades pendientes de un cliente — solo las que no están completadas
    public static async getPendientesByCliente(clienteId: string) {
        const supabase = await createClient();

        // primero obtenemos el id del estatus "completada"
        const { data: estatusData } = await supabase
            .from('estatus_actividad')
            .select('id')
            .eq('nombre', 'completada')
            .single();

        const query = supabase
            .from('actividad')
            .select(`
                *,
                documentos:documento(id, nombre_archivo, ruta_archivo, subido_por_id),
                estatus_actividad(nombre),
                cotizacion(titulo, descripcion)
            `)
            .eq('cliente_id', clienteId)
            .order('fecha_creacion', { ascending: false });

        // excluir completadas si se obtuvo el id
        if (estatusData?.id) {
            query.neq('estatus_id', estatusData.id);
        }

        const { data, error } = await query;
        if (error) throw new Error(error.message);
        return data.map((act: any) => ({ ...act, created_at: act.fecha_creacion }));
    }


}