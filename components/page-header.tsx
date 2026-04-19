type PageHeaderProps = {
  title: string;
  description: string;
};

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="max-w-3xl space-y-3">
      <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent">
        First MVP Feature
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {title}
      </h1>
      <p className="text-base leading-7 text-muted">{description}</p>
    </header>
  );
}
