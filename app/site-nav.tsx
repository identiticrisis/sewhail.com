import { ThemeToggle } from "./theme-toggle";

export function SiteNav() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        skip to content
      </a>
      <div className="site-nav-shell">
        <ThemeToggle />
      </div>
    </>
  );
}
