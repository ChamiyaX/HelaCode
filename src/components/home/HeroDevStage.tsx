"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

const chips = [
  { label: "React", angle: -18, radius: "36%", duration: "44s", delay: 0.4, layer: "near" },
  { label: "TypeScript", angle: 48, radius: "42%", duration: "56s", delay: 0.52, layer: "far" },
  { label: "AI", angle: 118, radius: "34%", duration: "50s", delay: 0.62, layer: "near" },
  { label: "Python", angle: 188, radius: "40%", duration: "61s", delay: 0.72, layer: "far" },
  { label: "API", angle: 258, radius: "35%", duration: "47s", delay: 0.82, layer: "near" },
] as const;

const snippets = [
  { text: "<HelloWorld />", top: "8%", left: "6%", dx: "8px", dy: "-10px", dd: "13s", fo: 0.2, ft: 0.4, show: "sm" },
  { text: "const build = () => {}", top: "18%", left: "62%", dx: "-7px", dy: "8px", dd: "16s", fo: 0.1, ft: 0.22, show: "lg", blur: true },
  { text: "{ creativity: true }", top: "78%", left: "8%", dx: "6px", dy: "9px", dd: "14.5s", fo: 0.16, ft: 0.32, show: "md" },
  { text: "npm run build", top: "84%", left: "58%", dx: "-5px", dy: "-8px", dd: "15s", fo: 0.12, ft: 0.26, show: "lg" },
] as const;

const symbols = [
  { text: "{ }", top: "12%", left: "40%", dx: "5px", dy: "-8px", dd: "11s", show: "always" },
  { text: "</>", top: "62%", left: "86%", dx: "-6px", dy: "7px", dd: "13s", show: "always" },
  { text: "( )", top: "86%", left: "36%", dx: "4px", dy: "6px", dd: "15s", show: "sm" },
  { text: "[ ]", top: "28%", left: "4%", dx: "7px", dy: "-5px", dd: "12.5s", show: "md" },
  { text: "_", top: "44%", left: "90%", dx: "-4px", dy: "8px", dd: "10s", show: "lg" },
] as const;

const particles = [
  { top: "16%", left: "24%", ix: "18px", iy: "22px", id: "9s", kind: "inward", show: "sm" },
  { top: "30%", left: "80%", ix: "-16px", iy: "10px", id: "11s", kind: "inward", show: "sm" },
  { top: "70%", left: "18%", ix: "20px", iy: "-14px", id: "10s", kind: "drift", show: "md" },
  { top: "76%", left: "74%", ix: "-14px", iy: "-16px", id: "12s", kind: "inward", show: "lg" },
  { top: "48%", left: "92%", px: "-6px", py: "10px", pd: "8.8s", kind: "drift", show: "lg" },
  { top: "22%", left: "52%", px: "5px", py: "-9px", pd: "7.4s", kind: "drift", show: "md" },
] as const;

const stream = ["01", "10", "<>", "{}", "01", "10"] as const;

const reactions = [
  "Oops 😅",
  "404... just kidding",
  "Hey! 👋",
  "Don't touch that",
  "Still coding...",
  "Works on my machine",
  "Almost there...",
] as const;

const bursts = [
  { bx: "22px", by: "-18px" },
  { bx: "-20px", by: "-14px" },
  { bx: "16px", by: "20px" },
  { bx: "-18px", by: "16px" },
  { bx: "4px", by: "-24px" },
] as const;

const ease = [0.22, 1, 0.36, 1] as const;

export function HeroDevStage({
  play = true,
  layout = "field",
}: {
  play?: boolean;
  layout?: "field" | "column";
}) {
  const reduceMotion = useReducedMotion();
  const backRef = useRef<HTMLDivElement>(null);
  const midRef = useRef<HTMLDivElement>(null);
  const foreRef = useRef<HTMLDivElement>(null);
  const lockRef = useRef(false);
  const lastRef = useRef(-1);
  const timersRef = useRef<number[]>([]);
  const [reacting, setReacting] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [aside, setAside] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const poke = useCallback(() => {
    if (lockRef.current) return;
    lockRef.current = true;

    let index = Math.floor(Math.random() * reactions.length);
    if (index === lastRef.current) index = (index + 1) % reactions.length;
    lastRef.current = index;
    setLine(reactions[index]);
    setAside(null);
    setReacting(!reduceMotion);

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [
      window.setTimeout(() => {
        if (Math.random() > 0.45) setAside("Still working 😅");
      }, 380),
      window.setTimeout(() => {
        setReacting(false);
        setLine(null);
        setAside(null);
        lockRef.current = false;
      }, 1600),
    ];
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const back = backRef.current;
    const mid = midRef.current;
    const fore = foreRef.current;
    if (!back || !mid || !fore) return undefined;

    const fine = window.matchMedia("(pointer: fine) and (min-width: 1024px)");
    if (!fine.matches) return undefined;

    const onMove = (event: PointerEvent) => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      back.style.transform = `translate3d(${x * -4}px, ${y * -3}px, 0)`;
      mid.style.transform = `translate3d(${x * -8}px, ${y * -5}px, 0)`;
      fore.style.transform = `translate3d(${x * -12}px, ${y * -8}px, 0)`;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduceMotion]);

  const live = play && !reduceMotion;
  const tween = reduceMotion ? undefined : "transform 1.4s cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <div
      className={cn(
        "pointer-events-none overflow-hidden",
        layout === "column" ? "relative h-full w-full" : "absolute inset-0",
      )}
    >
      <div
        className={cn(
          "helacode-hero-stage",
          layout === "column"
            ? "relative mx-auto aspect-square w-full max-w-[min(100%,24rem)] min-[1366px]:max-w-[28rem] min-[1920px]:max-w-[32rem]"
            : "absolute -right-10 top-10 w-[min(78vw,20rem)] sm:-right-6 sm:top-14 sm:w-[22rem]",
        )}
      >
        <motion.div
          className={cn(
            "helacode-bg-float relative aspect-square w-full",
            reacting && "helacode-egg-active",
            reduceMotion && "[animation:none]",
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0.6 : 1.2, delay: 0.08, ease }}
        >
          <div ref={backRef} className="absolute inset-0" style={{ transition: tween }} aria-hidden>
            <div
              className="helacode-bg-glow absolute left-1/2 top-1/2 size-[68%] rounded-full bg-maroon/[0.16] blur-3xl"
              style={{ ["--glow-duration" as string]: "7.2s" }}
            />
            <div
              className="helacode-bg-glow absolute left-[46%] top-[54%] size-[42%] rounded-full bg-gold/[0.1] blur-3xl"
              style={{ ["--glow-duration" as string]: "9.6s" }}
            />

            <div
              className={cn(
                "helacode-bg-stream absolute right-[8%] top-[10%] hidden font-mono text-[0.55rem] leading-5 tracking-[0.18em] text-soft/20 lg:block",
                reduceMotion && "[animation:none] opacity-20",
              )}
            >
              {stream.map((row, index) => (
                <div key={`${row}-${index}`}>{row}</div>
              ))}
            </div>

            {symbols.map((item) => (
              <span
                key={`${item.text}-${item.top}`}
                className={cn(
                  "helacode-bg-drift helacode-bg-softfade absolute font-mono text-[0.7rem] text-soft/30",
                  item.show === "sm" && "hidden sm:block",
                  item.show === "md" && "hidden md:block",
                  item.show === "lg" && "hidden lg:block",
                  reduceMotion && "[animation:none]",
                )}
                style={{
                  top: item.top,
                  left: item.left,
                  ["--dx" as string]: item.dx,
                  ["--dy" as string]: item.dy,
                  ["--dd" as string]: item.dd,
                  ["--fo" as string]: 0.18,
                  ["--ft" as string]: 0.36,
                }}
              >
                {item.text}
              </span>
            ))}

            {particles.map((dot) => (
              <span
                key={`${dot.top}-${dot.left}`}
                className={cn(
                  "absolute size-1 rounded-full bg-gold/45",
                  dot.kind === "inward" ? "helacode-bg-inward" : "helacode-bg-particle",
                  dot.show === "lg" && "hidden lg:block",
                  dot.show === "md" && "hidden md:block",
                  dot.show === "sm" && "hidden sm:block",
                  reduceMotion && "[animation:none] opacity-25",
                )}
                style={{
                  top: dot.top,
                  left: dot.left,
                  ["--ix" as string]: "ix" in dot ? dot.ix : undefined,
                  ["--iy" as string]: "iy" in dot ? dot.iy : undefined,
                  ["--id" as string]: "id" in dot ? dot.id : undefined,
                  ["--px" as string]: "px" in dot ? dot.px : undefined,
                  ["--py" as string]: "py" in dot ? dot.py : undefined,
                  ["--pd" as string]: "pd" in dot ? dot.pd : undefined,
                }}
              />
            ))}
          </div>

          <div ref={midRef} className="absolute inset-0" style={{ transition: tween }} aria-hidden>
            {snippets.map((item) => (
              <span
                key={item.text}
                className={cn(
                  "helacode-bg-drift helacode-bg-softfade absolute font-mono text-[0.58rem] tracking-wide text-soft/40",
                  "blur" in item && item.blur && "blur-[0.4px] text-soft/25",
                  item.show === "sm" && "max-sm:hidden",
                  item.show === "md" && "max-md:hidden",
                  item.show === "lg" && "max-lg:hidden",
                  reduceMotion && "[animation:none]",
                )}
                style={{
                  top: item.top,
                  left: item.left,
                  ["--dx" as string]: item.dx,
                  ["--dy" as string]: item.dy,
                  ["--dd" as string]: item.dd,
                  ["--fo" as string]: item.fo,
                  ["--ft" as string]: item.ft,
                  ["--fd" as string]: "13s",
                }}
              >
                {item.text}
              </span>
            ))}

            <svg
              className="absolute inset-0 hidden h-full w-full md:block"
              viewBox="0 0 100 100"
              fill="none"
            >
              <path
                className={cn("helacode-bg-line", reduceMotion && "[animation:none]")}
                d="M22 26 C 34 34, 42 42, 48 48"
                stroke="rgba(217,164,65,0.28)"
                strokeWidth="0.28"
                style={{ ["--ld" as string]: "17s" }}
              />
              <path
                className={cn("helacode-bg-line", reduceMotion && "[animation:none]")}
                d="M78 24 C 66 32, 58 40, 52 48"
                stroke="rgba(139,30,63,0.32)"
                strokeWidth="0.28"
                style={{ ["--ld" as string]: "20s", animationDelay: "5s" }}
              />
              <path
                className={cn("helacode-bg-line", reduceMotion && "[animation:none]")}
                d="M72 78 C 62 68, 56 58, 51 52"
                stroke="rgba(247,243,238,0.18)"
                strokeWidth="0.24"
                style={{ ["--ld" as string]: "19s", animationDelay: "9s" }}
              />
            </svg>

            <div
              className={cn(
                "helacode-bg-drift helacode-bg-softfade absolute left-[8%] top-[54%] hidden w-[7.4rem] rounded-md border border-white/[0.06] bg-[#151217]/30 px-2 py-1.5 font-mono text-[0.5rem] leading-4 text-soft/35 md:block",
                reduceMotion && "[animation:none]",
              )}
              style={{
                ["--dx" as string]: "5px",
                ["--dy" as string]: "-7px",
                ["--dd" as string]: "16s",
                ["--fo" as string]: 0.18,
                ["--ft" as string]: 0.34,
                ["--fd" as string]: "14s",
              }}
            >
              <div className="text-gold/45">&gt; npm run build</div>
              <div className="text-soft/30">&gt; compiling...</div>
              <div className="text-gold/50">&gt; success ✓</div>
            </div>

            <div
              className={cn(
                "helacode-bg-drift helacode-bg-softfade absolute right-[4%] top-[62%] hidden w-[8.2rem] rounded-md border border-white/[0.05] bg-transparent px-2 py-1.5 font-mono text-[0.48rem] leading-4 text-soft/30 lg:block",
                reduceMotion && "[animation:none]",
              )}
              style={{
                ["--dx" as string]: "-6px",
                ["--dy" as string]: "6px",
                ["--dd" as string]: "18s",
                ["--fo" as string]: 0.14,
                ["--ft" as string]: 0.28,
                ["--fd" as string]: "15s",
              }}
            >
              <div>{"const create = () => {"}</div>
              <div className="pl-2 text-gold/40">{'return "digital";'}</div>
              <div>{"}"}</div>
            </div>

            <span
              className={cn(
                "helacode-bg-cursor absolute left-[36%] top-[20%] hidden font-mono text-[0.7rem] text-gold/50 md:block",
                reduceMotion && "[animation:none] opacity-40",
              )}
            >
              ▌
            </span>
          </div>

          <div ref={foreRef} className="absolute inset-0" style={{ transition: tween }} aria-hidden>
            <div
              className={cn(
                "helacode-bg-ring absolute left-1/2 top-1/2 size-[78%] rounded-full border border-white/[0.07]",
                reduceMotion && "[animation:none] -translate-x-1/2 -translate-y-1/2",
              )}
              style={{ ["--ring-duration" as string]: "64s" }}
            />
            <div
              className={cn(
                "helacode-bg-ring absolute left-1/2 top-1/2 size-[54%] rounded-full border border-white/[0.05]",
                reduceMotion && "[animation:none] -translate-x-1/2 -translate-y-1/2",
              )}
              style={{ ["--ring-duration" as string]: "86s", animationDirection: "reverse" }}
            />

            <div
              className={cn(
                "helacode-bg-scan absolute left-1/2 top-1/2 hidden h-px w-[70%] bg-gradient-to-r from-transparent via-gold/35 to-transparent md:block",
                reduceMotion && "[animation:none] opacity-0",
              )}
            />

            <div className={cn("helacode-bg-ellipse absolute inset-0", reduceMotion && "[animation:none]")}>
              {chips.map((chip) => (
                <motion.div
                  key={chip.label}
                  className={cn("absolute inset-0", chip.layer === "far" && "max-md:hidden")}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: chip.layer === "near" ? 1 : 0.62 }}
                  transition={{ duration: 1.05, delay: chip.delay, ease }}
                >
                  <div className="absolute left-1/2 top-1/2" style={{ transform: `rotate(${chip.angle}deg)` }}>
                    <div
                      className={cn(!reduceMotion && "helacode-orbit")}
                      style={{ ["--orbit-duration" as string]: chip.duration }}
                    >
                      <div className="absolute left-1/2 top-1/2" style={{ transform: `translateX(${chip.radius})` }}>
                        <div
                          className={cn(!reduceMotion && "helacode-orbit-counter")}
                          style={{ ["--orbit-duration" as string]: chip.duration }}
                        >
                          <span
                            className={cn(
                              "helacode-orbit-chip inline-block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.1em]",
                              chip.layer === "near"
                                ? "border-white/12 text-soft/55"
                                : "border-white/[0.07] text-soft/32",
                            )}
                          >
                            {chip.label}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div
              className="absolute left-1/2 top-1/2 z-10"
              initial={live ? { opacity: 0, scale: 0.82 } : { opacity: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.15, delay: 0.2, ease }}
            >
              <div
                className={cn(
                  "helacode-orbit-core flex size-[4.25rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-maroon/30 bg-[#151217]/60 shadow-[0_0_28px_rgba(139,30,63,0.18)] sm:size-[5rem]",
                  reduceMotion && "[animation:none]",
                )}
              >
                <span className="font-mono text-lg tracking-tight text-gold/75 sm:text-xl">{"</>"}</span>
              </div>
            </motion.div>

            {reacting
              ? bursts.map((burst) => (
                  <span
                    key={`${burst.bx}-${burst.by}`}
                    className="helacode-egg-burst pointer-events-none absolute left-1/2 top-1/2 z-20 size-1.5 rounded-full bg-gold/70"
                    style={{ ["--bx" as string]: burst.bx, ["--by" as string]: burst.by }}
                  />
                ))
              : null}
          </div>

          {line ? (
            <div className="pointer-events-none absolute left-1/2 top-[18%] z-30 -translate-x-1/2 text-center" aria-live="polite">
              <p className="helacode-egg-pop whitespace-nowrap font-mono text-[0.62rem] tracking-[0.04em] text-gold/80">
                {line}
              </p>
              {aside ? (
                <p className="helacode-egg-pop mt-1 font-mono text-[0.55rem] text-soft/55">
                  {aside}
                </p>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            className="pointer-events-auto absolute left-1/2 top-1/2 z-30 size-[4.75rem] -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-transparent transition-[box-shadow] duration-300 hover:shadow-[0_0_0_1px_rgba(217,164,65,0.22)] sm:size-[5.25rem]"
            aria-label="Playful developer visual"
            onClick={poke}
          />
        </motion.div>
      </div>
    </div>
  );
}
