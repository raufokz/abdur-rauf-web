import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";
import { Search } from "./Search";
import { ThemeToggle } from "./ThemeToggle";
import { getNavServices, getSettings } from "./settings";

export function Logo() {
  return (
    <Link href="/" aria-label="Abdur Rauf, home" className="block size-12 shrink-0 overflow-hidden rounded-2xl bg-[#fbe9d8]">
      <Image src="/avatar-cartoon-96.webp" alt="" width={48} height={48} />
    </Link>
  );
}

export async function Header() {
  const [settings, services] = await Promise.all([getSettings(), getNavServices()]);
  const nav = (settings?.nav ?? []).flatMap(({ _key, label, href }) => (label && href ? [{ _key, label, href }] : []));
  const navButton = settings?.navButton;
  const button = navButton?.label && navButton.href ? { label: navButton.label, href: navButton.href } : null;
  const recruiter = settings?.recruiterButton;
  const hiring = recruiter?.label && recruiter.href ? { label: recruiter.label, href: recruiter.href } : null;
  const groups = [
    { title: "For U.S. Realtors", items: services.filter((s) => s.category === "realtor") },
    { title: "Development & operations", items: services.filter((s) => s.category === "developer") },
  ].filter((g) => g.items.length);

  return (
    <>
      {settings?.showAnnouncement && settings.announcement && (
        <p className="bg-night px-4 py-2 text-center text-sm text-white">
          {settings.announcementHref ? <a href={settings.announcementHref}>{settings.announcement}</a> : settings.announcement}
        </p>
      )}
      <header className="sticky top-4 z-50 mt-4 flex items-center justify-between gap-4 px-4 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="pill hidden items-center p-1 lg:flex">
          {nav.map((item) =>
            item.href === "/services" && groups.length ? (
              <div key={item._key} className="has-mega relative">
                <NavLink href={item.href} label={item.label} />
                <div className="mega">
                  <div className="studio-card grid grid-cols-2 gap-6 p-6">
                    {groups.map((group) => (
                      <div key={group.title}>
                        <p className="kicker">{group.title}</p>
                        {group.items.map((s) => (
                          <Link key={s._id} href={`/services/${s.slug}`} className="block rounded-lg px-2 py-1 text-sm hover:bg-tile">
                            {s.name}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <NavLink key={item._key} href={item.href} label={item.label} />
            ),
          )}
        </nav>
        <div className="flex items-center gap-2">
          <Search />
          <ThemeToggle />
          {button && (
            <Link href={button.href} data-for="realtor" className="btn btn-accent hidden lg:inline-flex">
              {button.label}
            </Link>
          )}
          {hiring && (
            <Link href={hiring.href} data-for="recruiter" className="btn btn-accent hidden lg:inline-flex">
              {hiring.label}
            </Link>
          )}
          <MobileMenu items={nav} button={button} />
        </div>
      </header>
    </>
  );
}
