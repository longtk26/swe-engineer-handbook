import { cookies } from "next/headers";
import { THEME_COOKIE } from "../lib/theme";

/**
 * Renders a hidden marker for the saved theme; globals.css switches tokens with :root:has(#theme-…).
 * Render it inside <Suspense> so the rest of the page stays static.
 */
export async function ThemeMarker() {
  const theme = (await cookies()).get(THEME_COOKIE)?.value;
  if (theme !== "light" && theme !== "dark") return null;
  return <span id={`theme-${theme}`} hidden />;
}
