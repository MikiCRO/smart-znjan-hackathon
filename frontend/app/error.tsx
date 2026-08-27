"use client";

import { useEffect } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button, Card, CardContent, EmptyState } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[smart-znjan] render error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-lg">
        <CardContent className="pt-2">
          <EmptyState
            icon={<TriangleAlert className="h-6 w-6 text-sun-400" />}
            title="Nešto je puklo pri prikazu"
            description={
              <>
                <span className="block">Prikaz ove stranice je prekinut. Pokušaj ponovno — podaci nisu izgubljeni.</span>
                <code className="mt-3 block break-words rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-left text-[11px] text-ink-300">
                  {error.message}
                </code>
              </>
            }
            action={
              <Button onClick={reset}>
                <RefreshCw className="h-4 w-4" /> Pokušaj ponovno
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
