const FILE_RULES: Record<string, { contentType: string; acceptedTypes: string[] }> = {
    pdf: { contentType: 'application/pdf', acceptedTypes: ['application/pdf'] },
    xml: { contentType: 'application/xml', acceptedTypes: ['application/xml', 'text/xml', 'text/plain'] },
    jpg: { contentType: 'image/jpeg', acceptedTypes: ['image/jpeg'] },
    jpeg: { contentType: 'image/jpeg', acceptedTypes: ['image/jpeg'] },
    png: { contentType: 'image/png', acceptedTypes: ['image/png'] },
    xls: { contentType: 'application/vnd.ms-excel', acceptedTypes: ['application/vnd.ms-excel'] },
    csv: { contentType: 'text/csv', acceptedTypes: ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain'] },
    docx: {
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        acceptedTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    },
};

const ACCEPTED_EXTENSIONS = Object.keys(FILE_RULES).map((extension) => `.${extension}`);
const ACCEPTED_FORMATS = 'PDF, XML, JPG/JPEG, PNG, XLS, CSV y DOCX';

export const DOCUMENT_FILE_ACCEPT = ACCEPTED_EXTENSIONS.join(',');
export const MAX_DOCUMENT_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export type DocumentFileMetadata = {
    name: string;
    size: number;
    type?: string | null;
};

export type DocumentFileValidation =
    | { valid: true; extension: string; contentType: string }
    | { valid: false; error: string };

export class DocumentUploadValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'DocumentUploadValidationError';
    }
}

export class DocumentUploadAuthorizationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'DocumentUploadAuthorizationError';
    }
}

export function validateDocumentFile(file: DocumentFileMetadata): DocumentFileValidation {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const rule = FILE_RULES[extension];

    if (!rule) {
        return { valid: false, error: `Tipo de archivo no permitido. Usa: ${ACCEPTED_FORMATS}.` };
    }

    if (!Number.isFinite(file.size) || file.size <= 0) {
        return { valid: false, error: 'El archivo está vacío o tiene un tamaño inválido.' };
    }

    if (file.size > MAX_DOCUMENT_FILE_SIZE_BYTES) {
        return { valid: false, error: 'El archivo no puede superar los 25 MB.' };
    }

    const declaredType = file.type?.split(';')[0].trim().toLowerCase();
    if (declaredType && !rule.acceptedTypes.includes(declaredType)) {
        return { valid: false, error: 'El contenido del archivo no coincide con su extensión.' };
    }

    return { valid: true, extension, contentType: rule.contentType };
}

export function validateUploadedDocument(file: DocumentFileMetadata & { path: string }, expectedPrefix: string) {
    const validation = validateDocumentFile(file);
    if (!validation.valid) {
        throw new DocumentUploadValidationError(`${file.name}: ${validation.error}`);
    }

    const relativePath = file.path.startsWith(`${expectedPrefix}/`)
        ? file.path.slice(expectedPrefix.length + 1)
        : '';
    if (!new RegExp(`^[0-9a-f-]{36}\\.${validation.extension}$`, 'i').test(relativePath)) {
        throw new DocumentUploadValidationError('La ruta de almacenamiento no corresponde a esta subida');
    }

    return validation;
}
