import { Icon, SiteFooter, SiteNav } from "../ui";

export default function NotFound({
  title = <>Page <em>not found.</em></>,
  text = "The page you're looking for doesn't exist or has moved.",
  href = "/",
  cta = "Back to home",
}) {
  return (
    <div className="site">
      <SiteNav />
      <main className="not-found">
        <p className="eyebrow">Lost in the mountains</p>
        <h1>{title}</h1>
        <p className="muted">{text}</p>
        <a href={href} className="btn btn-primary">{cta} <Icon name="arrow" /></a>
      </main>
      <SiteFooter />
    </div>
  );
}
