import type { AffiliateProduct } from "@/lib/affiliate";

const accents = {
  coral: { ring: "border-coral/30", badge: "bg-coral text-white", button: "bg-coral hover:bg-coral/90", soft: "bg-coral/5" },
  navy: { ring: "border-navy/25", badge: "bg-navy text-white", button: "bg-navy hover:bg-navy-dark", soft: "bg-sky/60" },
  green: { ring: "border-emerald-600/25", badge: "bg-emerald-600 text-white", button: "bg-emerald-600 hover:bg-emerald-700", soft: "bg-emerald-50" },
};

const linkProps = { target: "_blank", rel: "sponsored nofollow noopener" } as const;

function Stars({ value }: { value: number }) {
  const pct = `${(value / 5) * 100}%`;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted" aria-label={`Rated ${value} out of 5`}>
      <span className="relative inline-block text-base leading-none tracking-[0.15em]" aria-hidden>
        <span className="text-line">★★★★★</span>
        <span className="absolute inset-0 overflow-hidden text-amber-400" style={{ width: pct }}>
          ★★★★★
        </span>
      </span>
      <span className="font-semibold text-ink">{value.toFixed(1)}</span>
    </span>
  );
}

function ProductImage({ p, className }: { p: AffiliateProduct; className: string }) {
  if (!p.image) return null;
  return (
    <a href={p.url} {...linkProps} className={`group/img relative block overflow-hidden ${className}`} tabIndex={-1}>
      {/* eslint-disable-next-line @next/next/no-img-element -- product images may be on any affiliate host */}
      <img
        src={p.image}
        alt={p.imageAlt ?? p.name}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain p-4 transition duration-300 group-hover/img:scale-105"
      />
    </a>
  );
}

function ProsCons({ p }: { p: AffiliateProduct }) {
  if (!p.pros?.length && !p.cons?.length) return null;
  return (
    <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
      {p.pros?.length ? (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Good</p>
          <ul className="mt-2 space-y-1.5">
            {p.pros.map((x) => (
              <li key={x} className="flex gap-2">
                <span aria-hidden className="mt-0.5 text-emerald-600">✓</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {p.cons?.length ? (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-coral">Watch out</p>
          <ul className="mt-2 space-y-1.5">
            {p.cons.map((x) => (
              <li key={x} className="flex gap-2">
                <span aria-hidden className="mt-0.5 text-coral">–</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** A styled affiliate product block for use inside articles. */
export function AffiliateProductBox({ product: p }: { product: AffiliateProduct }) {
  const a = accents[p.accent ?? "coral"];
  const layout = p.layout ?? "wide";
  const button = (
    <a
      href={p.url}
      {...linkProps}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition ${a.button}`}
    >
      {p.buttonLabel ?? "Check price"}
      <span aria-hidden>→</span>
    </a>
  );

  if (layout === "compact") {
    return (
      <aside id={`product-${p.id}`} className={`not-prose my-8 flex items-center gap-4 rounded-2xl border ${a.ring} bg-white p-3 pr-5 shadow-sm`}>
        <ProductImage p={p} className={`h-20 w-20 shrink-0 rounded-xl ${a.soft}`} />
        <div className="min-w-0 flex-1">
          {p.badge && <p className="text-[11px] font-bold uppercase tracking-wider text-coral">{p.badge}</p>}
          <a href={p.url} {...linkProps} className="block truncate font-semibold text-ink hover:text-navy">
            {p.name}
          </a>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3">
            {p.rating !== undefined && <Stars value={p.rating} />}
            {p.price && <span className="text-sm text-muted">{p.price}</span>}
          </div>
        </div>
        <div className="hidden sm:block">{button}</div>
      </aside>
    );
  }

  if (layout === "card") {
    return (
      <aside id={`product-${p.id}`} className={`not-prose relative mx-auto my-10 max-w-sm overflow-hidden rounded-3xl border ${a.ring} bg-white shadow-md`}>
        {p.badge && <span className={`absolute left-4 top-4 z-10 rounded-full px-3 py-1 text-xs font-bold ${a.badge}`}>{p.badge}</span>}
        <ProductImage p={p} className={`aspect-square ${a.soft}`} />
        <div className="p-6">
          <a href={p.url} {...linkProps} className="text-lg font-bold leading-snug text-ink hover:text-navy">
            {p.name}
          </a>
          <div className="mt-1 flex items-center gap-3">
            {p.rating !== undefined && <Stars value={p.rating} />}
            {p.price && <span className="text-sm font-semibold text-navy">{p.price}</span>}
          </div>
          {p.blurb && <p className="mt-3 text-sm leading-relaxed text-muted">{p.blurb}</p>}
          <ProsCons p={p} />
          <div className="mt-5 [&>a]:w-full">{button}</div>
        </div>
      </aside>
    );
  }

  return (
    <aside id={`product-${p.id}`} className={`not-prose relative my-10 overflow-hidden rounded-3xl border ${a.ring} bg-white shadow-md`}>
      <div className="grid sm:grid-cols-[14rem_1fr]">
        <div className={`relative aspect-[4/3] sm:aspect-auto ${a.soft}`}>
          {p.badge && <span className={`absolute left-4 top-4 z-10 rounded-full px-3 py-1 text-xs font-bold ${a.badge}`}>{p.badge}</span>}
          <ProductImage p={p} className="!absolute inset-0" />
        </div>
        <div className="p-6">
          <a href={p.url} {...linkProps} className="text-xl font-bold leading-snug text-ink hover:text-navy">
            {p.name}
          </a>
          <div className="mt-1 flex flex-wrap items-center gap-x-4">
            {p.rating !== undefined && <Stars value={p.rating} />}
            {p.price && <span className="text-sm font-semibold text-navy">{p.price}</span>}
          </div>
          {p.blurb && <p className="mt-3 text-[15px] leading-relaxed text-muted">{p.blurb}</p>}
          <ProsCons p={p} />
          <div className="mt-5">{button}</div>
        </div>
      </div>
    </aside>
  );
}
