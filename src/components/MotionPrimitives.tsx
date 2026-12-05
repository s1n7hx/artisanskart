import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring, useMotionValueEvent, AnimatePresence } from 'motion/react';
import { ArrowUp } from 'lucide-react';

export const CRAFT_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Hairline scroll-progress indicator pinned along the very top edge.
 * Strictly animates GPU-composited scaleX.
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#C85A32] via-[#E6A373] to-[#8A9A86] z-[70] origin-left pointer-events-none"
      style={{ scaleX }}
    />
  );
};

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: number;
  duration?: number;
}

/**
 * Clean viewport-triggered scroll reveal using compositor-only transform + opacity.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  distance = 22,
  duration = 0.55,
}) => {
  const initialOffset =
    direction === 'up'
      ? { y: distance, x: 0 }
      : direction === 'down'
      ? { y: -distance, x: 0 }
      : direction === 'left'
      ? { x: distance, y: 0 }
      : direction === 'right'
      ? { x: -distance, y: 0 }
      : { x: 0, y: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration, delay, ease: CRAFT_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  immediate?: boolean;
}

/**
 * Stagger container for card grids. Set `immediate` when grid items filter dynamically
 * inside an already-visible section so newly filtered cards never wait for a scroll event.
 */
export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  className = '',
  stagger = 0.045,
  immediate = false,
}) => {
  const variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
      },
    },
  };

  if (immediate) {
    return (
      <motion.div
        variants={variants}
        initial="hidden"
        animate="visible"
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.45, ease: CRAFT_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Smooth floating Back-to-Top button revealed after scrolling down 480px.
 */
export const BackToTopButton: React.FC = () => {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 480;
    if (next !== visible) {
      setVisible(next);
    }
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.scrollY > 480) {
      setVisible(true);
    }
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll back to top"
          initial={{ opacity: 0, scale: 0.85, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 14 }}
          whileHover={{ y: -2, scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.22, ease: CRAFT_EASE }}
          className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-40 w-11 h-11 rounded-full bg-white/95 backdrop-blur-md border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32] hover:text-[#C85A32] shadow-lg flex items-center justify-center cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
