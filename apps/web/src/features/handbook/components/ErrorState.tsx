import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type ErrorStateProps = {
  title: string;
  message: string;
  action: { label: string; href: string };
};

/** DESIGN.md error-state: what happened and what to do, with a link that works without JavaScript. */
export function ErrorState({ title, message, action }: ErrorStateProps) {
  return (
    <div className="max-w-[72ch] rounded-lg border border-border bg-card px-5 py-4" role="alert">
      <p className="flex items-center gap-2 text-title-md font-semibold text-destructive">
        <CircleAlert aria-hidden className="size-5" />
        {title}
      </p>
      <p className="mt-2 text-body-md text-card-foreground">{message}</p>
      <Link href={action.href} className={`${buttonVariants()} mt-4 touch-target`}>
        {action.label}
      </Link>
    </div>
  );
}
