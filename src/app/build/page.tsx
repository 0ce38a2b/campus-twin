import { AppHeader } from "@/components/app-header";
import { TwinBuilderClient } from "@/components/twin-builder-client";

export default function BuildPage() {
  return (
    <main className="space-y-6">
      <AppHeader />
      <TwinBuilderClient />
    </main>
  );
}
