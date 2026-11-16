import { createClient } from '@/core/db/clients';
import { validateDocumentFile, type DocumentFileMetadata } from '@/core/utils/document-upload';

type UploadContext =
    | { purpose: 'carpeta_general' }
    | { purpose: 'actividad_insumo' | 'actividad_entregable'; actividadId: string };

type SignedUpload = {
    path: string;
    token: string;
    contentType: string;
};

export async function uploadDocuments(files: File[], context: UploadContext) {
    const metadata: DocumentFileMetadata[] = files.map(({ name, size, type }) => ({ name, size, type }));
    for (const file of metadata) {
        const validation = validateDocumentFile(file);
        if (!validation.valid) throw new Error(`${file.name}: ${validation.error}`);
    }

    const payload = {
        purpose: context.purpose,
        ...('actividadId' in context ? { actividad_id: context.actividadId } : {}),
        files: metadata,
    };
    const response = await fetch('/api/documentos/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data?.uploads)) {
        throw new Error(result.error || 'No se pudo preparar la subida');
    }

    const uploads = result.data.uploads as SignedUpload[];
    if (uploads.length !== files.length) throw new Error('La respuesta de subida no coincide con los archivos seleccionados');

    const supabase = createClient();
    const outcomes = await Promise.allSettled(uploads.map(async (upload, index) => {
        const { error } = await supabase.storage
            .from('documentos')
            .uploadToSignedUrl(upload.path, upload.token, files[index], { contentType: upload.contentType });
        if (error) throw new Error(`No se pudo subir ${files[index].name}: ${error.message}`);
        return upload.path;
    }));

    const uploadedPaths = outcomes.flatMap((outcome) =>
        outcome.status === 'fulfilled' ? [outcome.value] : []
    );
    const failedUpload = outcomes.find((outcome) => outcome.status === 'rejected');

    if (failedUpload) {
        if (uploadedPaths.length > 0) {
            const { error } = await supabase.storage.from('documentos').remove(uploadedPaths);
            if (error) throw new Error(`Falló una subida y no se pudieron limpiar los archivos parciales: ${error.message}`);
        }
        throw failedUpload.reason instanceof Error
            ? failedUpload.reason
            : new Error('No se pudo completar la subida');
    }

    return uploads.map((upload, index) => ({
        path: upload.path,
        name: files[index].name,
        size: files[index].size,
        type: files[index].type,
    }));
}
