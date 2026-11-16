import { NextResponse } from 'next/server';
import { ActividadesService } from '@/core/services/actividades.service';
import {
    DocumentUploadAuthorizationError,
    DocumentUploadValidationError,
} from '@/core/utils/document-upload';

// contador sube el archivo final y marca la actividad como completada
export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const payload = await request.json();
        const data = await ActividadesService.subirEntregable(id, request, payload);
        return NextResponse.json({ success: true, data }, { status: 201 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        const status = error instanceof DocumentUploadValidationError
            ? 400
            : error instanceof DocumentUploadAuthorizationError ? 403 : 500;
        return NextResponse.json({ success: false, error: message }, { status });
    }
}
