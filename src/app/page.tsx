import { PageView } from "@/components/PageView";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/fetch";
import { HOME_QUERY } from "@/sanity/queries";

export async function generateMetadata() {
  const home = await sanityFetch(HOME_QUERY);
  return pageMetadata({ seo: home?.seo, path: "/", title: "Abdur Rauf" });
}

export default async function HomePage() {
  const home = await sanityFetch(HOME_QUERY);
  if (!home?.sections?.length) {
    return (
      <div className="wrap section">
        <h1 className="text-5xl">Abdur Rauf</h1>
        <p className="mt-4 text-muted">The website content has not been loaded into Sanity yet.</p>
      </div>
    );
  }
  return <PageView path="/" title="Home" seo={home.seo} sections={home.sections} />;
}
