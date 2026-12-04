"use server";

import { cookies } from "next/headers";
import { THEME_COOKIE } from "../lib/theme";

/**
 * Saves the reader's light or dark choice. A theme preference only, not personal data.
 * Works as a plain form post when JavaScript is off.
 */
export async function setTheme(formData: FormData): Promise<void> {
  const theme = formData.get("theme");
  if (theme !== "light" && theme !== "dark") return;
  const cookieStore = await cookies();
  cookieStore.set(THEME_COOKIE, theme, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
