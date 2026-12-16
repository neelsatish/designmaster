---
type: motion
keywords: [framer motion, motion, react, animatepresence, layout animation, gestures, spring, layoutid]
tags: [motion, recipe]
---
# Motion for React recipes

The `motion` package (formerly Framer Motion). Import from `motion/react`.

## Enter and exit
```jsx
import { motion, AnimatePresence } from "motion/react";
<AnimatePresence>
  {open && (
    <motion.div key="sheet" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
      transition={{ type: "spring", bounce: 0, duration: 0.35 }} />
  )}
</AnimatePresence>
```

## Shared element
```jsx
<motion.img layoutId={`photo-${id}`} src={src} />   // in the list and in the detail view
```

## Layout animation (reorder, expand)
```jsx
<motion.li layout transition={{ type: "spring", stiffness: 400, damping: 30 }} />
```

## Tab indicator
```jsx
{active === tab && <motion.span layoutId="tab-pill" className="pill" />}
```

## Gestures
```jsx
<motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} />
<motion.div drag="x" dragConstraints={{ left: -200, right: 0 }} dragElastic={0.1} />
```

## Stagger children
```jsx
const list = { show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };
```

## Reduced motion
`<MotionConfig reducedMotion="user">` at the root.
