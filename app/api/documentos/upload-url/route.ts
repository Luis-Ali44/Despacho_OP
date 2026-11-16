import { NextResponse } from 'next/server';
import { DocumentosService } from '@/core/services/documentos.service';
import {
    DocumentUploadAuthorizationError,
    DocumentUploadValidationError,
} from '@/core/utils/document-upload';

export async function POST(request: Request) {
    try {
        const payload = await request.json();
        const data = await DocumentosService.crearUrlsSubida(request, payload);
        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Error interno del servidor';
        const status = error instanceof DocumentUploadValidationError
            ? 400
            : error instanceof DocumentUploadAuthorizationError ? 403 : 500;
        return NextResponse.json({ success: false, error: message }, { status });
    }
}
