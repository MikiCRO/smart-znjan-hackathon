import Link from "next/link";
import { Compass } from "lucide-react";
import { Card, CardContent, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardContent className="pt-2">
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="Stranica ne postoji"
            description="Ova ruta nije dio Smart Žnjan prototipa. Vrati se na naslovnicu i nastavi odatle."
            action={
              <Link
                href="/"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-sun-400 px-5 text-sm font-semibold text-ink-950 transition-colors hover:bg-sun-300"
              >
                Natrag na naslovnicu
              </Link>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
