import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/features/handbook/components/ErrorState";

export default function NotFound() {
  return (
    <main id="content" className="flex-1 py-16">
      <Container size="prose">
        <ErrorState
          title="Page not found"
          message="There is no handbook page at this address. It may have moved to another section."
          action={{ label: "Back to home", href: "/" }}
        />
      </Container>
    </main>
  );
}
