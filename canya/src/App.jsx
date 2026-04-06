import { useEffect, useMemo, useRef, useState } from "react";

function Reveal({ children, className = "", delay = 0, visible = true }) {
  return (
    <div
      className={`reveal ${visible ? "is-visible" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function HoldButton({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const holdStartRef = useRef(null);
  const rafRef = useRef(null);
  const doneRef = useRef(false);

  const stop = () => {
    holdStartRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (!doneRef.current) setProgress(0);
  };

  const tick = (now) => {
    if (!holdStartRef.current) return;
    const elapsed = now - holdStartRef.current;
    const next = Math.min(elapsed / 2000, 1);
    setProgress(next);
    if (next >= 1 && !doneRef.current) {
      doneRef.current = true;
      onComplete?.();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const start = (event) => {
    event.preventDefault();
    if (doneRef.current) return;
    holdStartRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => stop(), []);

  return (
    <button
      type="button"
      className={`hold-btn ${doneRef.current ? "done" : ""}`}
      onMouseDown={start}
      onMouseUp={stop}
      onMouseLeave={stop}
      onTouchStart={start}
      onTouchEnd={stop}
      onTouchCancel={stop}
      aria-label="Подержи кнопку две секунды"
    >
      <span className="hold-progress" style={{ transform: `scaleX(${progress})` }} />
      <span className="hold-label">{doneRef.current ? "готово" : "подержи"}</span>
    </button>
  );
}

function ScratchCard({ onReveal }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [isComplete, setIsComplete] = useState(false);
  const [stage, setStage] = useState(0);
  const downRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const dpr = window.devicePixelRatio || 1;
    const w = Math.floor(wrap.clientWidth);
    const h = Math.floor(wrap.clientHeight);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.scale(dpr, dpr);

    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "rgba(187, 223, 255, 0.95)");
    gradient.addColorStop(1, "rgba(255, 214, 231, 0.95)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }, []);

  useEffect(() => {
    if (!isComplete) return;
    const t1 = setTimeout(() => setStage(1), 700);
    const t2 = setTimeout(() => setStage(2), 1700);
    const t3 = setTimeout(() => onReveal?.(), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isComplete, onReveal]);

  const getPos = (event, rect) => {
    if ("touches" in event) {
      const t = event.touches[0];
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const erase = (event) => {
    const canvas = canvasRef.current;
    if (!canvas || isComplete) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const rect = canvas.getBoundingClientRect();
    const { x, y } = getPos(event, rect);

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";

    const image = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    for (let i = 3; i < image.length; i += 4) {
      if (image[i] < 18) transparent++;
    }
    const ratio = transparent / (canvas.width * canvas.height);
    if (ratio > 0.45) {
      setIsComplete(true);
    }
  };

  return (
    <div className="scratch-section">
      <div className="scratch-card" ref={wrapRef}>
        <div className="scratch-message">
          {stage === 0 && "сотри ✨"}
          {stage === 1 && "мы проведём это время вместе"}
          {stage === 2 && (
            <span>
              в санкт-петербурге <span className="plane">✈️</span>
            </span>
          )}
        </div>
        <canvas
          ref={canvasRef}
          className={`scratch-layer ${isComplete ? "done" : ""}`}
          onMouseDown={(e) => {
            downRef.current = true;
            erase(e);
          }}
          onMouseMove={(e) => downRef.current && erase(e)}
          onMouseUp={() => {
            downRef.current = false;
          }}
          onMouseLeave={() => {
            downRef.current = false;
          }}
          onTouchStart={(e) => {
            downRef.current = true;
            erase(e);
          }}
          onTouchMove={(e) => {
            if (!downRef.current) return;
            e.preventDefault();
            erase(e);
          }}
          onTouchEnd={() => {
            downRef.current = false;
          }}
        />
      </div>
    </div>
  );
}

const particles = Array.from({ length: 22 }).map((_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  size: 4 + (i % 4) * 2,
  duration: 6 + (i % 5),
  delay: (i % 6) * 0.5
}));

export default function App() {
  const storyRef = useRef(null);
  const sectionRefs = useRef([]);
  const currentIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const touchStartYRef = useRef(0);
  const [holdDone, setHoldDone] = useState(false);
  const [scratchDone, setScratchDone] = useState(false);
  const [showSecondLine, setShowSecondLine] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowSecondLine(true), 1000);
    return () => clearTimeout(t);
  }, []);

  const scrollToSection = (index) => {
    const container = storyRef.current;
    const target = sectionRefs.current[index];
    if (!container || !target || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    currentIndexRef.current = index;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      isAnimatingRef.current = false;
    }, 520);
  };

  useEffect(() => {
    const container = storyRef.current;
    if (!container) return;

    const onWheel = (event) => {
      if (isAnimatingRef.current) {
        event.preventDefault();
        return;
      }
      const threshold = 14;
      if (Math.abs(event.deltaY) < threshold) return;
      event.preventDefault();
      const nextIndex =
        event.deltaY > 0
          ? Math.min(currentIndexRef.current + 1, sectionRefs.current.length - 1)
          : Math.max(currentIndexRef.current - 1, 0);
      scrollToSection(nextIndex);
    };

    const onTouchStart = (event) => {
      touchStartYRef.current = event.touches[0].clientY;
    };

    const onTouchEnd = (event) => {
      const deltaY = touchStartYRef.current - event.changedTouches[0].clientY;
      if (Math.abs(deltaY) < 35 || isAnimatingRef.current) return;
      const nextIndex =
        deltaY > 0
          ? Math.min(currentIndexRef.current + 1, sectionRefs.current.length - 1)
          : Math.max(currentIndexRef.current - 1, 0);
      scrollToSection(nextIndex);
    };

    const onScroll = () => {
      const center = container.scrollTop + container.clientHeight / 2;
      let nearest = 0;
      let minDistance = Number.POSITIVE_INFINITY;
      sectionRefs.current.forEach((section, idx) => {
        if (!section) return;
        const sectionCenter = section.offsetTop + section.clientHeight / 2;
        const distance = Math.abs(sectionCenter - center);
        if (distance < minDistance) {
          minDistance = distance;
          nearest = idx;
        }
      });
      currentIndexRef.current = nearest;
    };

    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchend", onTouchEnd, { passive: true });
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!holdDone) return;
    const t = window.setTimeout(() => {
      scrollToSection(4);
    }, 700);
    return () => window.clearTimeout(t);
  }, [holdDone]);

  useEffect(() => {
    if (!scratchDone) return;
    const t = window.setTimeout(() => {
      scrollToSection(6);
    }, 700);
    return () => window.clearTimeout(t);
  }, [scratchDone]);

  const renderedParticles = useMemo(
    () =>
      particles.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`
          }}
        />
      )),
    []
  );

  return (
    <div className="app-shell">
      <div className="mobile-frame story-scroll" ref={storyRef}>
        <div className="particle-layer">{renderedParticles}</div>

        <section className="screen" ref={(el) => (sectionRefs.current[0] = el)}>
          <Reveal visible>
            <h1>сашик, у меня для тебя кое-что есть</h1>
          </Reveal>
        </section>

        <section className="screen" ref={(el) => (sectionRefs.current[1] = el)}>
          <Reveal visible>
            <p>мы уже почти год вместе</p>
          </Reveal>
          <Reveal visible={showSecondLine} delay={80}>
            <p>и мне с тобой очень хорошо</p>
          </Reveal>
        </section>

        <section className="screen" ref={(el) => (sectionRefs.current[2] = el)}>
          <Reveal visible>
            <p>
              я долго думала,
              <br />
              что тебе подарить
            </p>
          </Reveal>
        </section>

        <section className="screen" ref={(el) => (sectionRefs.current[3] = el)}>
          <HoldButton onComplete={() => setHoldDone(true)} />
        </section>

        <section className="screen" ref={(el) => (sectionRefs.current[4] = el)}>
          <Reveal visible={holdDone}>
            <p>
              и решила,
              <br />
              что лучшим подарком на нашу первую годовщину будет -
              <br />
              время проведенное вместе
            </p>
          </Reveal>
        </section>

        <section className="screen" ref={(el) => (sectionRefs.current[5] = el)}>
          <ScratchCard onReveal={() => setScratchDone(true)} />
        </section>

        <section
          className={`screen ticket-screen ${scratchDone ? "show-ticket" : ""}`}
          ref={(el) => (sectionRefs.current[6] = el)}
        >
          <div className="ticket-card">
            <div className="ticket-top">SGC ✈️ LED</div>
            <div className="ticket-route">Surgut → Saint Petersburg</div>
            <div className="ticket-date">02.06.2026</div>
            <div className="ticket-for">for: сашик</div>
            <div className="ticket-divider" />
            <div className="ticket-bottom">
              <span>gate: together</span>
              <span>seat: рядом со мной</span>
            </div>
          </div>
          <Reveal visible={scratchDone} className="final-love">
            <p>люблю безумно</p>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
