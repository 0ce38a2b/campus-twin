import { AppHeader } from "@/components/app-header";
import { ReachClient } from "@/components/reach-client";

export default function ReachPage() {
  return (
    <main className="space-y-6">
      <AppHeader />
      <ReachClient />
    </main>
  );
}
