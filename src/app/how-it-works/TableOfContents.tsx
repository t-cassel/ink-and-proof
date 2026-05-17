"use client";

import { useEffect, useState } from "react";
import styles from "./how-it-works.module.css";

const sections = [
  { id: "introduction", label: "Why Authorship Matters" },
  { id: "tiers", label: "The Four Tiers" },
  { id: "limitations", label: "What We're Not" },
  { id: "what-we-observe", label: "What We Observe" },
  { id: "thresholds", label: "Behavioral Thresholds" },
  { id: "threat-model", label: "The Threat Model" },
  { id: "human-directed", label: "The Human-Directed Tier" },
  { id: "commitment", label: "A Commitment" },
];

export function TableOfContents() {
  const [active, setActive] = useState("");

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;

      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActive(id);
        },
        { rootMargin: "-15% 0px -75% 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((obs) => obs.disconnect());
  }, []);

  return (
    <nav aria-label="Table of contents">
      <p
        style={{
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          fontSize: 10,
          fontWeight: 500,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: "#6b6358",
          margin: "0 0 14px 12px",
        }}
      >
        Contents
      </p>
      {sections.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          className={`${styles.tocLink} ${active === id ? styles.tocLinkActive : ""}`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
