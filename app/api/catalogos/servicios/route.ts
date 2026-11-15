import { NextResponse } from 'next/server';
import { CatalogosService } from '@/core/services/catalogos.service';

export async function GET() {
    try {
        const data = await CatalogosService.getServiciosParaCotizar();
        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}
