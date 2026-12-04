import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setTheme } from "../actions/theme-actions";

const buttonClass = "size-9 touch-target text-foreground hover:bg-muted [&_svg]:size-5";

/** Two submit buttons; CSS shows the one that switches away from the current theme. */
export function ThemeSwitch() {
  return (
    <form action={setTheme}>
      <Button type="submit" name="theme" value="dark" variant="ghost" size="icon" className={`${buttonClass} dark:hidden`}>
        <Moon aria-hidden />
        <span className="sr-only">Use dark theme</span>
      </Button>
      <Button type="submit" name="theme" value="light" variant="ghost" size="icon" className={`${buttonClass} hidden dark:inline-flex`}>
        <Sun aria-hidden />
        <span className="sr-only">Use light theme</span>
      </Button>
    </form>
  );
}
