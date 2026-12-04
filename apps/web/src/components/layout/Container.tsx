import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  size?: "prose" | "md" | "full";
};

const sizeMap = {
  prose: "max-w-3xl",
  md: "max-w-5xl",
  full: "max-w-[1440px]",
};

export function Container({ size = "md", className, children, ...props }: ContainerProps) {
  return (
    <div className={cn("mx-auto w-full px-4 sm:px-6 lg:px-8", sizeMap[size], className)} {...props}>
      {children}
    </div>
  );
}
