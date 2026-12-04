"use client";

import { Menu } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type SidebarSheetProps = {
  title: string;
  children: ReactNode;
};

/** The sidebar in a sheet under 1024px. It closes when a link inside it is followed. */
export function SidebarSheet({ title, children }: SidebarSheetProps) {
  const [open, setOpen] = useState(false);

  function closeOnLink(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="size-9 touch-target hover:bg-muted [&_svg]:size-5">
            <Menu aria-hidden />
            <span className="sr-only">Open navigation</span>
          </Button>
        }
      />
      <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto p-4">
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <div onClick={closeOnLink}>{children}</div>
      </SheetContent>
    </Sheet>
  );
}
