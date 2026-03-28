import Link from "next/link";
import { GmailStatusPill } from "@/components/gmail-status-pill";

export default function HomePage() {
  return (
    <main className="min-h-[calc(100vh-4rem)]">
      <section className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <div className="w-full max-w-5xl border-2 border-black bg-[var(--surface-strong)] px-6 py-10 text-center sm:px-10 sm:py-14 lg:px-16 lg:py-16">
          <div className="mx-auto flex max-w-xl flex-col items-center gap-5">
            <div className="border border-black bg-[var(--yellow)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.34em] text-black">
              Campus Twin
            </div>

            <h1 className="text-5xl font-semibold tracking-[-0.1em] text-black sm:text-7xl lg:text-[6.25rem] lg:leading-[0.92]">
              Campus Twin
            </h1>

            <p className="max-w-2xl text-base leading-7 text-black/68 sm:text-lg">
              Train your twin. Let it reach out for you.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link
                href="/build"
                className="border-2 border-black bg-[var(--yellow)] px-8 py-4 text-sm font-semibold uppercase tracking-[0.22em] text-black transition hover:bg-black hover:text-[var(--yellow)]"
              >
                Build
              </Link>
              <Link
                href="/reach"
                className="border-2 border-black bg-white px-8 py-4 text-sm font-semibold uppercase tracking-[0.22em] text-black transition hover:bg-black hover:text-white"
              >
                Reach
              </Link>
            </div>

            <GmailStatusPill />
          </div>
        </div>
      </section>
    </main>
  );
}
