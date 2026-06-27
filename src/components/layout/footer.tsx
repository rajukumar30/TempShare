import { APP_NAME, EXPIRY_LABEL } from "@/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/60 py-8">
      <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground sm:px-6">
        <p>
          {APP_NAME} — Share files and text instantly. Everything is removed
          from our database after {EXPIRY_LABEL}.
        </p>
      </div>
    </footer>
  );
}
