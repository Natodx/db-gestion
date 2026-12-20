/**
 * ============================================================================
 * CONFIGURACIÓN PRINCIPAL - GENIACARE GESTIÓN DE RECLAMOS
 * ============================================================================
 *
 * INSTRUCCIONES PARA CONECTAR CON SUPABASE (ONLINE):
 * 1. Crea tu proyecto gratuito en https://supabase.com
 * 2. Ve a Project Settings > API
 * 3. Copia el "Project URL" y pégalo dentro de las comillas de SUPABASE_URL
 * 4. Copia la "anon public" key y pégala dentro de las comillas de SUPABASE_ANON_KEY
 *
 * NOTA: Mientras SUPABASE_URL y SUPABASE_ANON_KEY estén vacíos (""),
 * la aplicación funcionará automáticamente en MODO DEMO usando el
 * almacenamiento local de tu navegador (localStorage).
 */
window.GENIACARE_CONFIG = {
  SUPABASE_URL: "https://vehodqnfxqsgzdscpgxo.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZlaG9kcW5meHFzZ3pkc2NwZ3hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MDYxOTQsImV4cCI6MjExMzM4MjE5NH0.Z25XY6v-sxZkycPEjEjASUsqBnEI1JlFMfYBLhH9lxM",

  // Opcional: Pega aquí la URL directa del logo de Geniacare si deseas usar una imagen externa.
  // Si se deja vacío o si la imagen no carga, se mostrará el logo vectorial clínico por defecto.
  LOGO_URL: "",

  // Datos institucionales para encabezados y reportes impresos
  COMPANY_NAME: "Geniacare",
  COMPANY_SUBTITLE: "Insumos Médicos y Soluciones en Salud",
  DEFAULT_RESPONSABLE: "Damalys Briceño"
};
