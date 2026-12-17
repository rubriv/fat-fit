// Maps database / auth errors to Spanish messages for the UI.
// Business errors raised by SQL functions carry a HINT code (see migrations).

type DbError = { message?: string; code?: string; hint?: string | null; details?: string | null };

const BY_HINT: Record<string, string> = {
  INSUFFICIENT_STOCK: "No hay suficiente inventario para completar la operación.",
  NO_ACTIVE_RECIPE: "El producto no tiene una receta activa.",
  BATCH_ALREADY_USED: "Ya se usaron piezas de esta tanda; no se puede anular.",
  DECISION_REQUIRED_INGREDIENTS: "Indica si quieres regresar los ingredientes al inventario.",
  DECISION_REQUIRED_FINISHED_GOODS: "Indica si quieres regresar las piezas al inventario de producto terminado.",
};

const BY_CODE: Record<string, string> = {
  "42501": "No tienes permiso para hacer esto.",
  "23505": "Ya existe un registro con esos datos.",
  "23503": "El registro está relacionado con otro que no existe o no es de tu negocio.",
  "23514": "Algún dato no es válido.",
  "22023": "Las unidades no son compatibles.",
};

export function toUserMessage(error: DbError | null | undefined, fallback = "Ocurrió un error. Intenta de nuevo."): string {
  if (!error) return fallback;
  if (error.hint === "INSUFFICIENT_STOCK") {
    const name = /Insufficient stock for "([^"]+)"/.exec(error.message ?? "")?.[1];
    if (name) return `No alcanza el inventario de ${name}.`;
  }
  if (error.hint && BY_HINT[error.hint]) return BY_HINT[error.hint];
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code];
  return fallback;
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Confirma tu correo antes de entrar.",
  user_already_exists: "Ya existe una cuenta con ese correo.",
  weak_password: "La contraseña es muy débil.",
  over_request_rate_limit: "Demasiados intentos. Espera un momento.",
};

export function authMessage(code: string | undefined, fallback = "No se pudo completar. Intenta de nuevo."): string {
  return (code && AUTH_MESSAGES[code]) || fallback;
}
