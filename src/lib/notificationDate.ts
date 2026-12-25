import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export function formatNotificationDate(
  value: string | null | undefined,
): string {
  if (!value) return "";
  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return value;
  }
}
