import { useEffect, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";

interface RobotAssistantProps {
  isAnalyzing?: boolean;
  onComplete?: boolean;
}

const RobotAssistant = ({ isAnalyzing = false, onComplete = false }: RobotAssistantProps) => {
  const { scrollY } = useScroll();
  const [isWaving, setIsWaving] = useState(false);

  const y = useTransform(scrollY, [0, 500], [0, -50]);
  const smoothY = useSpring(y, { stiffness: 100, damping: 30 });

  useEffect(() => {
    if (onComplete) {
      setIsWaving(true);
      const timer = setTimeout(() => setIsWaving(false), 600);
      return () => clearTimeout(timer);
    }
  }, [onComplete]);

  return (
    <motion.div
      className="fixed bottom-8 right-8 z-50 pointer-events-none"
      style={{ y: smoothY }}
      initial={{ opacity: 0, scale: 0.8, x: 100 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.5 }}
    >
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
        {/* Robot SVG/Illustration placeholder - can be replaced with your asset */}
        <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 shadow-lg" />
      </motion.div>
      <motion.div className="text-center mt-2 text-xs text-muted-foreground" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}>
        Your AI Assistant
      </motion.div>
    </motion.div>
  );
};

export default RobotAssistant;
