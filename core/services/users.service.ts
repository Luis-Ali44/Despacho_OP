import { z } from 'zod';
import { CreateAdminType, CreateUserSchema, CreateAdmin, AsignarContadorDTO } from '@/core/schemas/users.schema';
import { UserRepository } from '@/core/repositories/usuarios.repository';
import { getAuthUser } from '../db/get-user';
import { createClient } from '../db/server';

type CreateUserType = z.infer<typeof CreateUserSchema>

export class UsersService {

    static async login(email: string, password: string) {
        const supabase = await createClient();
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });

        if (error || !data.user || !data.session) {
            const errorMsg = error?.message || 'Error desconocido';
            if (errorMsg.toLowerCase().includes('email not confirmed')) {
                throw new Error('Debes confirmar tu correo electrónico antes de iniciar sesión.');
            }
            throw new Error(`Credenciales inválidas: ${errorMsg}`);
        }

        // verificar que el usuario este activo antes de continuar
        const { data: usuarioData, error: usuarioError } = await supabase
            .from('usuario')
            .select('estatus_id')
            .eq('id', data.user.id)
            .single();

        if (usuarioError) {
            console.error('[LOGIN] Error verificando usuario:', usuarioError.message, usuarioError.code)
            await supabase.auth.signOut();
            throw new Error('No se pudo verificar el estado de la cuenta.');
        }

        // obtener el nombre del estatus por id
        let estatusNombre: string | null = null;
        if (usuarioData?.estatus_id) {
            const { data: estatusData } = await supabase
                .from('estatus_usuario')
                .select('nombre')
                .eq('id', usuarioData.estatus_id)
                .single();
            estatusNombre = estatusData?.nombre ?? null;
        }

        if (estatusNombre === 'inactivo') {
            // revocar la sesion inmediatamente para que no quede activa
            await supabase.auth.signOut();
            throw new Error('Tu cuenta está inactiva. Contacta al administrador.');
        }

        const roleName = await UserRepository.getRoleName(
            data.user.id,
            data.user.user_metadata?.rol_id
        );

        return { ...data, roleName };
    }

    // admin crea un cliente o contador en su organizacion
    static async SingUp(data: CreateUserType, request: Request) {
        const user = await getAuthUser(request);
        const org_id = await UserRepository.get_org_id_repository(user.id);
        return await UserRepository.CrearUsuario(data, org_id);
    }

    // solo developers — registra un admin
    static async crearAdmin(adminData: CreateAdminType) {
        const validacion = CreateAdmin.safeParse(adminData);
        if (!validacion.success) {
            throw new Error(`Datos inválidos: ${validacion.error.issues[0].message}`);
        }
        return await UserRepository.crear_admin(validacion.data);
    }

    // admin lista todos los usuarios de su organizacion
    static async getAll(request: Request) {
        const user = await getAuthUser(request);
        const org_id = await UserRepository.get_org_id_repository(user.id);
        return await UserRepository.findAll(org_id);
    }

    // obtener un usuario por id
    static async getById(userId: string, request: Request) {
        await getAuthUser(request);
        return await UserRepository.findById(userId);
    }

    // listar contadores activos de la organizacion
    static async getContadoresActivos(request: Request) {
        const user = await getAuthUser(request);
        const org_id = await UserRepository.get_org_id_repository(user.id);
        return await UserRepository.findContadores(org_id);
    }

    // baja logica de un usuario
    static async bajaLogica(userId: string, request: Request) {
        await getAuthUser(request);
        
        // Verificar si es un contador con clientes asignados
        const clientesAsignados = await UserRepository.countClientesDeContador(userId);
        if (clientesAsignados > 0) {
            throw new Error(`No es posible inactivar este contador ya que tiene ${clientesAsignados} cliente(s) asignado(s). Reasígnalos primero.`);
        }
        
        return await UserRepository.softDelete(userId);
    }

    // asignar contador a un cliente
    static async asignarContador(clienteId: string, dto: AsignarContadorDTO, request: Request) {
        const user = await getAuthUser(request);
        const role = await UserRepository.getRoleName(user.id);
        if (role !== 'admin') {
            throw new Error('Solo un administrador puede reasignar el contador de un cliente');
        }
        return await UserRepository.asignarContador(clienteId, dto.contador_id);
    }

    // obtener el perfil del usuario autenticado
    static async getPerfil(request: Request) {
        const user = await getAuthUser(request);
        return await UserRepository.getPerfil(user.id);
    }

    // actualizar el perfil basico del usuario autenticado
    static async updatePerfil(request: Request, body: { nombre?: string, apellido_paterno?: string, apellido_materno?: string }) {
        const user = await getAuthUser(request);
        if (!body.nombre || !body.apellido_paterno) {
            throw new Error('El nombre y el apellido paterno son obligatorios.');
        }
        return await UserRepository.updatePerfil(user.id, body);
    }

    // Reactivación (cambiar estatus a Activo)
    static async reactivar(userId: string) {
        if (!userId) throw new Error('El ID de usuario es requerido');
        return await UserRepository.reactivar(userId);
    }

    // Obtener los clientes asignados al contador autenticado
    static async getMisClientes(request: Request) {
        const user = await getAuthUser(request);
        const role = await UserRepository.getRoleName(user.id);
        
        if (role !== 'contador') {
            throw new Error('Solo los contadores pueden ver su lista de clientes');
        }

        return await UserRepository.findMisClientes(user.id);
    }

}
