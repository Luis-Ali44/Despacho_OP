import { NextResponse } from 'next/server';
import { CarpetasService } from '@/core/services/carpetas.service';
import {
    DocumentUploadAuthorizationError,
    DocumentUploadValidationError,
} from '@/core/utils/document-upload';

// post: cliente sube un archivo a la carpeta general sin vincular cotizacion ni actividad
export async function POST(request: Request) {
    try {
        const payload = await request.json();
        const data = await CarpetasService.subirArchivoGeneral(request, payload);
        return NextResponse.json({ success: true, data }, { status: 201 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        const status = error instanceof DocumentUploadValidationError
            ? 400
            : error instanceof DocumentUploadAuthorizationError ? 403 : 500;
        return NextResponse.json({ success: false, error: message }, { status });
    }
}

// get: obtiene los archivos generales de la carpeta del cliente
export async function GET(request: Request) {
    try {
        const data = await CarpetasService.getArchivosCliente(request);
        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}
