import { supabase } from '../supabaseClient';

/**
 * Sube un archivo al bucket de Supabase Storage.
 * @param file - Archivo (File) o Blob a subir
 * @param bucket - Nombre del bucket (default 'evidencias')
 * @param folder - Carpeta dentro del bucket (ej: 'denuncias', 'reportes', 'tickets')
 * @returns URL pública del archivo o null si falla
 */
export async function uploadFile(
  file: File | Blob,
  bucket: string = 'evidencias',
  folder: string = 'general'
): Promise<string | null> {
  const ext = file instanceof File ? file.name.split('.').pop() : 'jpg';
  const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error('Error subiendo archivo:', error.message);
    return null;
  }

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return urlData.publicUrl;
}

/**
 * Convierte un input file change event al File seleccionado.
 */
export function getFileFromInput(e: React.ChangeEvent<HTMLInputElement>): File | null {
  return e.target.files?.[0] || null;
}
