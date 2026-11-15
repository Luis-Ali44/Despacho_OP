import { NextResponse } from 'next/server';
import { UsersService } from '@/core/services/users.service';

// get: cualquier usuario autenticado consulta su propio perfil completo
export async function GET(request: Request) {
    try {
        const rawData = await UsersService.getPerfil(request);
        const { rol, despacho, ...rest } = rawData as any;
        
        // Mapear los joins de Supabase al interface UserProfile del frontend
        const data = {
            ...rest,
            rol: rol?.nombre || (Array.isArray(rol) ? rol[0]?.nombre : undefined),
            organizacion_nombre: despacho?.nombre || (Array.isArray(despacho) ? despacho[0]?.nombre : ''),
        };

        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        const status = message.includes('no encontrado') ? 404 : 500;
        return NextResponse.json({ success: false, error: message }, { status });
    }
}

// put: actualiza informacion basica del perfil (nombre, apellidos)
export async function PUT(request: Request) {
    try {
        const body = await request.json();
        const data = await UsersService.updatePerfil(request, body);
        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}
