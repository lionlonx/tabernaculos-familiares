/*
  CONFIGURACIÓN DE LA PLATAFORMA
  ------------------------------------------------------------
  Mientras SUPABASE_URL y SUPABASE_ANON_KEY estén vacíos, la página
  funciona en MODO DEMOSTRACIÓN (los datos se guardan solo en este
  navegador). Cuando pegues aquí los datos de tu proyecto gratuito de
  Supabase, todo pasa a funcionar de verdad: cuentas, base de datos,
  fotos y recuperación de contraseña.

  Dónde encontrarlos: supabase.com > tu proyecto > Project Settings > API
*/
window.TF_CONFIG = {
  SUPABASE_URL: "",        // ej: "https://abcdxyz.supabase.co"
  SUPABASE_ANON_KEY: "",   // la clave "anon public" (es segura para el navegador)

  NOMBRE: "Tabernáculos Familiares",
  LEMA: "Fortaleciendo familias, edificando hogares y creciendo en la presencia de Dios.",

  // Opcional: ruta o enlace al logo del ministerio (png/svg). Vacío = logo por defecto.
  LOGO_URL: "",

  // Opcional: datos de contacto que verán los usuarios en "Soporte técnico".
  WHATSAPP_SOPORTE: "",    // ej: "573001234567"
  CORREO_SOPORTE: ""       // ej: "soporte@ministerio.org"
};
