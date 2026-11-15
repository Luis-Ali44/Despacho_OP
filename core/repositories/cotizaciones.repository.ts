import { createClient } from '@/core/db/server';
import { CreateCotizacionDTO, FijarPrecioDTO } from '../schemas/cotizacion.schema';

export class CotizacionesRepository {

    // helper privado para obtener el uuid del estatus por nombre
    private static async getEstatusId(nombre: string): Promise<string> {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('estatus_cotizacion')
            .select('id')
            .eq('nombre', nombre)
            .single();

        if (error || !data) throw new Error(`Estatus no encontrado: ${nombre}`);
        return data.id;
    }

    // obtener cotizaciones de una organizacion (con su estatus y usuario)
    static async findAllAdmin(organizacionId: string) {
        const supabase = await createClient();

        const { data, error } = await supabase
            .from('cotizacion')
            .select('*, usuario(nombre, apellido_paterno), estatus_cotizacion(nombre), servicio_categoria(servicio(nombre), categoria_servicio(nombre))')
            .eq('despacho_id', organizacionId)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }

    // obtener cotizaciones pendientes de una organizacion
    static async findPendientes(organizacionId: string) {
        const supabase = await createClient();
        const estatusId = await this.getEstatusId('pendiente');

        const { data, error } = await supabase
            .from('cotizacion')
            .select('*, usuario(nombre, apellido_paterno), estatus_cotizacion(nombre), servicio_categoria(servicio(nombre), categoria_servicio(nombre))')
            .eq('estatus_id', estatusId)
            .eq('despacho_id', organizacionId)
            .order('fecha_creacion', { ascending: true });

        if (error) throw new Error(error.message);
        return data;
    }

    // crear una cotizacion
    static async create(dto: CreateCotizacionDTO, clienteId: string, organizacionId: string) {
        const supabase = await createClient();

        const descripcionFinal = dto.notas_cliente 
            ? `${dto.descripcion || ''}\n\nNota del cliente: ${dto.notas_cliente}`.trim()
            : (dto.descripcion ?? null);

        const estatusId = await this.getEstatusId('pendiente');
        const { data, error } = await supabase
            .from('cotizacion')
            .insert({
                titulo: dto.titulo,
                descripcion: descripcionFinal,
                servicio_categoria_id: dto.servicio_categoria_id,
                cliente_id: clienteId,
                despacho_id: organizacionId,
                estatus_id: estatusId,
            })
            .select()
            .single();

        if (error) throw new Error(error.message);
        return data;
    }

    // admin fija el precio — verifica el estatus antes de actualizar
    // si la cotizacion estaba rechazada, la regresa a pendiente automaticamente
    static async fijarPrecio(cotizacionId: string, dto: FijarPrecioDTO) {
        const supabase = await createClient();

        const { data: cotizacion, error: fetchError } = await supabase
            .from('cotizacion')
            .select('id, estatus_id')
            .eq('id', cotizacionId)
            .single();

        if (fetchError?.code === 'PGRST116') throw new Error('Cotización no encontrada');
        if (fetchError) throw new Error(fetchError.message);

        const estatusPendiente = await this.getEstatusId('pendiente');
        const estatusRechazada = await this.getEstatusId('rechazada');
        if (cotizacion.estatus_id !== estatusPendiente && cotizacion.estatus_id !== estatusRechazada) {
            throw new Error('No se puede fijar el precio de una cotización que no esté pendiente o rechazada');
        }

        const updatePayload: Record<string, unknown> = { precio: dto.precio };
        if (cotizacion.estatus_id === estatusRechazada) {
            updatePayload.estatus_id = estatusPendiente;
        }

        const { data, error } = await supabase
            .from('cotizacion')
            .update(updatePayload)
            .eq('id', cotizacionId)
            .eq('estatus_id', cotizacion.estatus_id)
            .select()
            .single();

        if (error?.code === 'PGRST116') {
            throw new Error('La cotización cambió de estado; actualiza la lista e inténtalo de nuevo');
        }
        if (error) throw new Error(error.message);

        return data;
    }

    // cliente acepta o rechaza — se verifica que sea el cliente dueño
    static async responder(cotizacionId: string, estatusNombre: string, clienteId: string) {
        const supabase = await createClient();
        const estatusId = await this.getEstatusId(estatusNombre);
        const estatusPendiente = await this.getEstatusId('pendiente');

        const { data: cotizacion, error: fetchError } = await supabase
            .from('cotizacion')
            .select('id, estatus_id, precio')
            .eq('id', cotizacionId)
            .eq('cliente_id', clienteId)
            .single();

        if (fetchError?.code === 'PGRST116') throw new Error('Cotización no encontrada o no autorizado');
        if (fetchError) throw new Error(fetchError.message);
        if (cotizacion.estatus_id !== estatusPendiente) {
            throw new Error('Solo puedes responder una cotización pendiente');
        }
        if (cotizacion.precio === null) {
            throw new Error('El despacho aún no ha fijado el precio de esta cotización');
        }

        const { data, error } = await supabase
            .from('cotizacion')
            .update({ estatus_id: estatusId })
            .eq('id', cotizacionId)
            .eq('cliente_id', clienteId)
            .eq('estatus_id', estatusPendiente)
            .select()
            .single();

        if (error?.code === 'PGRST116') throw new Error('Cotización no encontrada o no autorizado');
        if (error) throw new Error(error.message);

        return data;
    }

    // cliente consulta el historial de sus propias cotizaciones
    static async findByCliente(clienteId: string) {
        const supabase = await createClient();

        const { data, error } = await supabase
            .from('cotizacion')
            .select(`
                id, titulo, descripcion, precio, fecha_creacion,
                estatus_cotizacion(nombre),
                servicio_categoria(servicio(nombre), categoria_servicio(nombre))
            `)
            .eq('cliente_id', clienteId)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }

    // admin rechaza directamente una cotizacion (sin enviarla al cliente)
    static async rechazarPorAdmin(cotizacionId: string) {
        const supabase = await createClient();
        const estatusId = await this.getEstatusId('rechazada');
        const estatusPendiente = await this.getEstatusId('pendiente');

        const { data: cotizacion, error: fetchError } = await supabase
            .from('cotizacion')
            .select('id, estatus_id')
            .eq('id', cotizacionId)
            .single();

        if (fetchError?.code === 'PGRST116') throw new Error('Cotización no encontrada');
        if (fetchError) throw new Error(fetchError.message);
        if (cotizacion.estatus_id !== estatusPendiente) {
            throw new Error('Solo se puede rechazar una cotización pendiente');
        }

        const { data, error } = await supabase
            .from('cotizacion')
            .update({ estatus_id: estatusId })
            .eq('id', cotizacionId)
            .eq('estatus_id', estatusPendiente)
            .select()
            .single();

        if (error?.code === 'PGRST116') throw new Error('Cotización no encontrada');
        if (error) throw new Error(error.message);

        return data;
    }

}
