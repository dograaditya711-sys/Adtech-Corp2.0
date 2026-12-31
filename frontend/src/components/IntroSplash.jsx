import React, { useEffect, useState } from "react";
import "./IntroSplash.css";

const WORD_1 = "ADTECH".split("");
const WORD_2 = "CORP".split("");

export default function IntroSplash({ onFinish }) {
  // split (0-2.4s) -> join (2.4-3.3s) -> spin (3.3-6.2s) -> reveal (6.2-9.2s) -> exit (9.2-10s)
  const [phase, setPhase] = useState("split");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("join"), 2400);
    const t2 = setTimeout(() => setPhase("spin"), 3300);
    const t3 = setTimeout(() => setPhase("reveal"), 6200);
    const t4 = setTimeout(() => setPhase("exit"), 9200);
    const t5 = setTimeout(() => {
      if (onFinish) onFinish();
    }, 10000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [onFinish]);

  return (
    <div className={`ad-splash-overlay ${phase}`}>
      {/* Soft red aura peeche (stacking context ke bina blend hoga) */}
      <div className="ad-bg-aura" />

      <div className="ad-splash-stage">
        {/* Logo Stage: mix-blend-mode screen se black box 100% gayab */}
        <div className="ad-logo-wrap">
          <div className="ad-orbit-ring" />
          <div className="ad-join-flash" />

          {/* Split Halves: A left se aur D right se aakar beech mein judte hain */}
          <img
            src="/ad-logo.jpg"
            alt=""
            aria-hidden="true"
            className="ad-logo-img ad-half ad-half-left"
          />
          <img
            src="/ad-logo.jpg"
            alt=""
            aria-hidden="true"
            className="ad-logo-img ad-half ad-half-right"
          />

          {/* Judne ke baad full unified AD logo jo beech mein 360° ghumta hai */}
          <img
            src="/ad-logo.jpg"
            alt="Adtech Corp Logo"
            className="ad-logo-img ad-logo-full"
          />
        </div>

        {/* Brand Name Reveal */}
        <div className="ad-brand-reveal">
          <h1 className="ad-brand-title" aria-label="ADTECH CORP">
            <span className="ad-word-silver">
              {WORD_1.map((ch, i) => (
                <span key={`w1-${i}`} className="ad-char" style={{ "--i": i }}>
                  {ch}
                </span>
              ))}
            </span>
            <span className="ad-word-gap" />
            <span className="ad-word-red">
              {WORD_2.map((ch, i) => (
                <span
                  key={`w2-${i}`}
                  className="ad-char"
                  style={{ "--i": i + WORD_1.length + 1 }}
                >
                  {ch}
                </span>
              ))}
            </span>
          </h1>

          <div className="ad-laser-line" />
          <p className="ad-brand-sub">ALL-IN-ONE DIGITAL STUDIO</p>
        </div>
      </div>

      {/* Subtle corner skip option (optional) */}
      <button
        type="button"
        className="ad-skip-btn"
        onClick={() => onFinish && onFinish()}
      >
        Skip
      </button>
    </div>
  );
}