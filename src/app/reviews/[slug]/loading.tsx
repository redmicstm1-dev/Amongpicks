// File: src/app/reviews/[slug]/loading.tsx
export default function ReviewLoading() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header Skeleton */}
      <header className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="h-6 w-28 animate-pulse rounded-md bg-[#F4F4F5]" />
          <div className="flex items-center gap-3">
            <div className="h-7 w-24 animate-pulse rounded-md bg-[#F4F4F5]" />
            <div className="h-8 w-20 animate-pulse rounded-lg bg-[#F4F4F5]" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Disclosure & Breadcrumbs Skeleton */}
        <div className="mb-6 h-10 w-full animate-pulse rounded-xl border border-[#E4E4E7] bg-white" />
        <div className="mb-6 h-4 w-56 animate-pulse rounded bg-[#E4E4E7]" />

        {/* Above-the-Fold Hero Card Skeleton */}
        <section className="grid grid-cols-1 gap-8 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="h-72 w-full animate-pulse rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] sm:h-80" />
            <div className="flex gap-2">
              <div className="h-16 w-16 animate-pulse rounded-lg bg-[#F4F4F5]" />
              <div className="h-16 w-16 animate-pulse rounded-lg bg-[#F4F4F5]" />
              <div className="h-16 w-16 animate-pulse rounded-lg bg-[#F4F4F5]" />
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-7">
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="h-6 w-28 animate-pulse rounded-md bg-[#E4E4E7]" />
                <div className="h-6 w-20 animate-pulse rounded-md bg-[#F4F4F5]" />
              </div>
              <div className="h-8 w-4/5 animate-pulse rounded-lg bg-[#E4E4E7]" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-[#F4F4F5]" />
              <div className="space-y-2 pt-2">
                <div className="h-4 w-full animate-pulse rounded bg-[#F4F4F5]" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-[#F4F4F5]" />
              </div>
              <div className="h-16 w-full animate-pulse rounded-xl bg-[#F4F4F5]" />
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="h-11 w-full animate-pulse rounded-xl bg-[#E4E4E7]" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[#F4F4F5]" />
            </div>
          </div>
        </section>

        {/* Bottom Details Skeleton */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white lg:col-span-7" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white lg:col-span-5" />
        </section>
      </main>
    </div>
  );
}