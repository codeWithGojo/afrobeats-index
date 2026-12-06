import { gsap } from "gsap";

const cards = Array.from(
  document.querySelectorAll<HTMLElement>(".hero-artists .hero-artist"),
);

if (cards.length) {
  const photos = cards
    .map((card) => card.querySelector<HTMLImageElement>("picture img"))
    .filter((photo): photo is HTMLImageElement => photo !== null);
  const ranks = cards
    .map((card) => card.querySelector<HTMLElement>(".hero-photo-rank"))
    .filter((rank): rank is HTMLElement => rank !== null);

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const orbitHead = document.querySelector<HTMLElement>(".orbit-head");
    const introItems = orbitHead
      ? [
          orbitHead.querySelector<HTMLElement>("p:first-child"),
          orbitHead.querySelector<HTMLElement>("h1"),
          orbitHead.querySelector<HTMLElement>(".orbit-lede"),
          ...Array.from(orbitHead.querySelectorAll<HTMLElement>(".orbit-actions a")),
        ].filter((item): item is HTMLElement => item !== null)
      : [];
    const chartRows = Array.from(
      document.querySelectorAll<HTMLElement>(".publication-chart-list > a"),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;
          observer.unobserve(target);
          gsap.fromTo(
            target,
            { autoAlpha: 0, y: 14 },
            { autoAlpha: 1, y: 0, duration: 0.48, ease: "power3.out" },
          );
        });
      },
      { threshold: 0.12 },
    );
    chartRows.forEach((row) => observer.observe(row));

    const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
    intro.fromTo(
      introItems,
      { autoAlpha: 0, y: 18 },
      { autoAlpha: 1, y: 0, duration: 0.62, stagger: 0.1 },
    );

    const reveal = gsap.timeline();
    reveal
      .fromTo(
        cards[0],
        { autoAlpha: 0, y: 24, scale: 0.98 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.72,
          ease: "power3.out",
        },
      )
      .fromTo(
        cards.slice(1),
        { autoAlpha: 0, y: 16, scale: 0.99 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.58,
          stagger: 0.12,
          ease: "power3.out",
        },
        "-=0.38",
      )
      .fromTo(
        photos,
        { scale: 1.07 },
        { scale: 1, duration: 1, stagger: 0.12, ease: "power2.out" },
        0,
      )
      .fromTo(
        ranks,
        { autoAlpha: 0, y: 8, rotate: -5 },
        {
          autoAlpha: 1,
          y: 0,
          rotate: 0,
          duration: 0.36,
          stagger: 0.1,
          ease: "back.out(2.2)",
        },
        "<0.14",
      );

    return () => {
      observer.disconnect();
      intro.kill();
      reveal.kill();
    };
  });
}
