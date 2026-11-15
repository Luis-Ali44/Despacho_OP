import { createClient } from "../db/server";
import { CreateAdminType, CreateUserType } from "@/core/schemas/users.schema"

export class UserRepository {

    public static async getRoleName(userId: string, roleId?: string | null): Promise<string> {
        const supabase = await createClient();
        let resolvedRoleId = roleId;

        if (!resolvedRoleId) {
            const { data, error } = await supabase
                .from('usuario')
                .select('rol_id')
                .eq('id', userId)
                .single();

            if (error) throw new Error(`Error al obtener el rol del usuario: ${error.message}`);
            resolvedRoleId = data?.rol_id;
        }

        if (!resolvedRoleId) throw new Error('El usuario no tiene un rol asignado');

        const { data, error } = await supabase
            .from('rol')
            .select('nombre')
            .eq('id', resolvedRoleId)
            .single();

        if (error || !data?.nombre) throw new Error('El rol del usuario no existe');
        return data.nombre;
    }

    public static async CrearUsuario(userData: CreateUserType, org_id: string) {
        const supabase = await createClient();
        const { data, error } = await supabase.auth.signUp({
            email: userData.email,
            password: userData.password,
            options: {
                data: {
                    nombre: userData.nombre,
                    apellido_paterno: userData.apellido_paterno,
                    apellido_materno: userData.apellido_materno ?? null,
                    despacho_id: org_id,
                    rfc: userData.rfc,
                    regimen_fiscal_id: userData.regimen_fiscal_id ?? null,
                    rol_id: userData.rol_id,
                    contador_id: userData.contador_id ?? null,
                }
            }
        });

        if (error?.message?.includes('already registered')) throw new Error('El correo electrónico ya está registrado');
        if (error?.message?.includes('password')) throw new Error('La contraseña no cumple los requisitos de seguridad');
        if (error) throw new Error(`Error al crear usuario: ${error.message}`);

        return data;
    }

    public static async get_org_id_repository(userid: string): Promise<string> {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('usuario')
            .select('despacho_id')
            .eq('id', userid)
            .single();

        if (error?.code === 'PGRST116') throw new Error('Perfil de usuario no encontrado');
        if (error) throw new Error(`Error al obtener organización: ${error.message}`);
        if (!data?.despacho_id) throw new Error('El usuario no tiene una organización asignada');
        return data.despacho_id;
    }

    public static async crear_admin(adminData: CreateAdminType) {
        const supabase = await createClient();
        const { data, error } = await supabase.auth.signUp({
            email: adminData.email,
            password: adminData.password,
            options: {
                data: {
                    nombre: adminData.nombre,
                    apellido_paterno: adminData.apellido_paterno,
                    apellido_materno: adminData.apellido_materno ?? null,
                    rol_id: adminData.rol_id,
                }
            }
        });

        if (error?.message?.includes('already registered')) throw new Error('El correo electrónico ya está registrado');
        if (error?.message?.includes('Database error')) throw new Error('Error interno al crear el perfil del administrador');
        if (error) throw new Error(`Error al registrar: ${error.message}`);
        return data;
    }

    // listar todos los usuarios de una organizacion
    public static async findAll(despachoid: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('usuario')
            .select('id, nombre, apellido_paterno, apellido_materno, email, rfc, rol_id, contador_id, estatus_id, fecha_creacion, estatus_usuario(nombre), rol(nombre), regimen_fiscal(nombre)')
            .eq('despacho_id', despachoid)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }

    // obtener un usuario por id
    public static async findById(userId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('usuario')
            .select('id, nombre, apellido_paterno, apellido_materno, email, rfc, rol_id, contador_id, estatus_id, fecha_creacion, estatus_usuario(nombre)')
            .eq('id', userId)
            .single();

        if (error?.code === 'PGRST116') throw new Error('Usuario no encontrado');
        if (error) throw new Error(error.message);
        return data;
    }

    // listar contadores activos de una organizacion
    public static async findContadores(organizacionId: string) {
        const supabase = await createClient();
        const { data: rolData, error: rolError } = await supabase
            .from('rol')
            .select('id')
            .eq('nombre', 'contador')
            .single();

        if (rolError || !rolData) throw new Error('Rol contador no encontrado');

        const { data, error } = await supabase
            .from('usuario')
            .select('id, nombre, apellido_paterno, apellido_materno, email, rfc, rol_id, contador_id, estatus_id, fecha_creacion, estatus_usuario(nombre)')
            .eq('despacho_id', organizacionId)
            .eq('rol_id', rolData.id)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }

    // baja logica — cambia estatus a inactivo
    public static async softDelete(userId: string) {
        const supabase = await createClient();

        const { data: estatusData, error: estatusError } = await supabase
            .from('estatus_usuario')
            .select('id')
            .eq('nombre', 'inactivo')
            .single();

        if (estatusError || !estatusData) throw new Error('Estatus inactivo no encontrado');

        const { data, error } = await supabase
            .from('usuario')
            .update({ estatus_id: estatusData.id })
            .eq('id', userId)
            .select()
            .single();

        if (error?.code === 'PGRST116') throw new Error('Usuario no encontrado');
        if (error) throw new Error(error.message);
        return data;
    }

    // asignar contador a un cliente
    public static async asignarContador(clienteId: string, contadorId: string) {
        const supabase = await createClient();

        const { data: cliente, error: clienteError } = await supabase
            .from('usuario')
            .select('id, nombre, apellido_paterno, despacho_id, contador_id')
            .eq('id', clienteId)
            .single();

        if (clienteError?.code === 'PGRST116') throw new Error('Cliente no encontrado');
        if (clienteError) throw new Error(clienteError.message);
        if (!cliente.despacho_id) throw new Error('El cliente no tiene una organización asignada');

        const { data: rolContador, error: rolError } = await supabase
            .from('rol')
            .select('id')
            .eq('nombre', 'contador')
            .single();

        if (rolError || !rolContador) throw new Error('Rol contador no encontrado');

        const { data: contador, error: contadorError } = await supabase
            .from('usuario')
            .select('id, nombre, apellido_paterno, despacho_id')
            .eq('id', contadorId)
            .eq('despacho_id', cliente.despacho_id)
            .eq('rol_id', rolContador.id)
            .single();

        if (contadorError?.code === 'PGRST116') {
            throw new Error('El contador no existe en la organización del cliente');
        }
        if (contadorError) throw new Error(contadorError.message);

        const { data, error } = await supabase
            .from('usuario')
            .update({ contador_id: contadorId })
            .eq('id', clienteId)
            .eq('despacho_id', cliente.despacho_id)
            .select()
            .single();

        if (error?.code === 'PGRST116') throw new Error('Cliente no encontrado');
        if (error) throw new Error(error.message);

        return data;
    }

    // obtener el perfil completo del usuario autenticado
    public static async getPerfil(userId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('usuario')
            .select(`
                id, nombre, apellido_paterno, apellido_materno,
                email, rfc, contador_id, fecha_creacion,
                rol(nombre),
                estatus_usuario(nombre),
                despacho(nombre),
                regimen_fiscal(nombre)
            `)
            .eq('id', userId)
            .single();

        if (error?.code === 'PGRST116') throw new Error('Perfil no encontrado');
        if (error) throw new Error(error.message);
        return data;
    }

    // actualizar perfil basico del usuario
    public static async updatePerfil(userId: string, datos: { nombre?: string, apellido_paterno?: string, apellido_materno?: string }) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('usuario')
            .update({
                nombre: datos.nombre,
                apellido_paterno: datos.apellido_paterno,
                apellido_materno: datos.apellido_materno || null,
            })
            .eq('id', userId)
            .select()
            .single();

        if (error?.code === 'PGRST116') throw new Error('Usuario no encontrado');
        if (error) throw new Error(error.message);
        return data;
    }

    // reactivar usuario — cambia estatus a activo
    public static async reactivar(userId: string) {
        const supabase = await createClient();

        const { data: estatusData, error: estatusError } = await supabase
            .from('estatus_usuario')
            .select('id')
            .eq('nombre', 'activo')
            .single();

        if (estatusError || !estatusData) throw new Error('Estatus activo no encontrado');

        const { data, error } = await supabase
            .from('usuario')
            .update({ estatus_id: estatusData.id })
            .eq('id', userId)
            .select()
            .single();

        if (error?.code === 'PGRST116') throw new Error('Usuario no encontrado');
        if (error) throw new Error(error.message);
        return data;
    }

    // Listar clientes asignados a un contador
    public static async findMisClientes(contadorId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('usuario')
            .select('id, nombre, apellido_paterno, apellido_materno, email, rfc, estatus_id, fecha_creacion, regimen_fiscal(nombre), estatus_usuario(nombre)')
            .eq('contador_id', contadorId)
            .order('fecha_creacion', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }

    // Contar clientes asignados a un contador
    public static async countClientesDeContador(contadorId: string) {
        const supabase = await createClient();
        const { count, error } = await supabase
            .from('usuario')
            .select('id', { count: 'exact', head: true })
            .eq('contador_id', contadorId);
            
        if (error) throw new Error(error.message);
        return count || 0;
    }

}