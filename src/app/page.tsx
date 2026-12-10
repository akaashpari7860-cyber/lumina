import { Suspense } from "react";
import { HomeFeed } from "@/components/HomeFeed";
import { getPublishedArticles } from "@/lib/data/articles";

async function PublishedFeedSection() {
  const articles = await getPublishedArticles();
  return <HomeFeed articles={articles} />;
}

function HomeFeedSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-stone-200" />
      <div className="mt-6 h-64 animate-pulse rounded-3xl bg-stone-200" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-80 animate-pulse rounded-2xl bg-stone-200"
          />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFeedSkeleton />}>
      <PublishedFeedSection />
    </Suspense>
  );
}
