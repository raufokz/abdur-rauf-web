import Link from "next/link";
import { GameLoader } from "@/components/fun/GameLoader";
import { SearchButton } from "@/components/SearchButton";
import { sanityFetch } from "@/sanity/fetch";
import { GAMES_QUERY } from "@/sanity/queries";

export default async function NotFound() {
  const games = await sanityFetch(GAMES_QUERY);
  return (
    <div className="wrap section">
      <div className="mb-12 text-center">
        <span className="kicker">404</span>
        <h1 className="text-5xl">This page doesn&apos;t exist</h1>
        <p className="mt-4 text-muted">The link may be old, or the address has a typo. Search the site or start from the homepage.</p>
        <p className="mt-8 flex flex-wrap justify-center gap-3">
          <SearchButton />
          <Link href="/" className="btn btn-accent">Go home</Link>
        </p>
      </div>
      <GameLoader games={games} />
    </div>
  );
}
