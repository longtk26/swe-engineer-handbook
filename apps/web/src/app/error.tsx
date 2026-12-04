"use client";

import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/features/handbook/components/ErrorState";

/** A page that failed to load (usually the API being unreachable). */
export default function Error() {
  return (
    <main id="content" className="flex-1 py-16">
      <Container size="prose">
        <ErrorState
          title="This page couldn't be loaded"
          message="Reload it, or go back to the home page."
          action={{ label: "Reload", href: "" }}
        />
      </Container>
    </main>
  );
}
