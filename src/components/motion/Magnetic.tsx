"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

type MagneticProps = {
  children: React.ReactNode;
  strength?: number;
  className?: string;
};

export function Magnetic({ children, strength = 10, className }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      onPointerMove={(event) => {
        const node = ref.current;
        if (!node || event.pointerType !== "mouse") return;
        const rect = node.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * strength;
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * strength;
        node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }}
      onPointerLeave={() => {
        const node = ref.current;
        if (!node) return;
        node.style.transform = "translate3d(0, 0, 0)";
      }}
      style={{ transition: "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)" }}
    >
      {children}
    </motion.div>
  );
}
