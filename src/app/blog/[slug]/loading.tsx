// File: src/app/blog/[slug]/loading.tsx
export default function BlogPostLoading() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <header className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="h-6 w-28 animate-pulse rounded-md bg-[#F4F4F5]" />
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-24 animate-pulse rounded-lg bg-[#F4F4F5]" />
            <div className="h-8 w-24 animate-pulse rounded-lg bg-[#E4E4E7]" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-6 h-10 w-full animate-pulse rounded-xl border border-[#E4E4E7] bg-white" />
        <div className="mb-6 h-4 w-64 animate-pulse rounded bg-[#E4E4E7]" />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-4 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
              <div className="h-5 w-32 animate-pulse rounded bg-[#E4E4E7]" />
              <div className="h-9 w-5/6 animate-pulse rounded-lg bg-[#E4E4E7]" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-[#F4F4F5]" />
            </div>

            <div className="h-24 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white" />
            <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white" />
            <div className="h-80 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white" />
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white" />
            <div className="h-48 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white" />
          </div>
        </div>
      </main>
    </div>
  );
}