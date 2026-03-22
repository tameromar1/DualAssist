import { motion } from 'framer-motion';

interface IridescentOrbProps {
  visible: boolean;
}

export default function IridescentOrb({ visible }: IridescentOrbProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.35 }}
      transition={{ duration: 0.9, ease: [0.34, 1.56, 0.64, 1] }}
      className="orb"
    >
      <div className="orb-glow" />
      <div className="orb-ring" />
      <div className="orb-core" />
      <div className="orb-glass" />
    </motion.div>
  );
}
