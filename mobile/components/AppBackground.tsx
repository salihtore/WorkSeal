import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Line, Circle } from 'react-native-svg';
import { useTheme } from '@/hooks/use-theme';

const { width, height } = Dimensions.get('screen');

// Deterministic seeded RNG to prevent visual hiccups on initial load
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

interface NodeItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pulse: number;
  phase: number;
}

/**
 * AppBackground — Dynamic physical particle network background.
 * Ported from web HTML5 Canvas to high-performance React Native SVG.
 * Adapts dynamically to light and dark themes.
 */
export default function AppBackground() {
  const { colors, isDark } = useTheme();
  const [tick, setTick] = useState(0);
  const nodesRef = useRef<NodeItem[]>([]);
  const requestRef = useRef<number | null>(null);

  const NODE_COUNT = 20;
  const MAX_DIST = 140; // Scaled for mobile screens

  // Background Gradient Colors
  const bgColor0 = isDark ? '#080B16' : '#EAF2FA';
  const bgColor45 = isDark ? '#0a202a' : '#D2E4F6';
  const bgColor100 = isDark ? '#080B16' : '#EAF2FA';

  // Node & Edge colors
  const nodeGlowColor = isDark ? '#38BDF8' : '#0052CC'; // Light: Royal Blue, Dark: Neon Teal
  const nodeDotColor = isDark ? '#96F0D2' : '#0052CC';
  const meteorColor = isDark ? '#ffffff' : '#0052CC';

  useEffect(() => {
    const rng = seeded(42);
    const initialNodes: NodeItem[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      initialNodes.push({
        x: rng() * width,
        y: rng() * height,
        vx: (rng() - 0.5) * 0.32,
        vy: (rng() - 0.5) * 0.32,
        r: 1.2 + rng() * 1.6,
        pulse: 0,
        phase: rng() * Math.PI * 2,
      });
    }
    nodesRef.current = initialNodes;

    const animate = (timestamp: number) => {
      const currentNodes = nodesRef.current;
      for (let i = 0; i < currentNodes.length; i++) {
        const n = currentNodes[i];
        n.x += n.vx;
        n.y += n.vy;
        n.pulse = (Math.sin(timestamp * 0.001 + n.phase) + 1) / 2;

        // Boundary bounce check
        if (n.x < 0) {
          n.x = 0;
          n.vx *= -1;
        } else if (n.x > width) {
          n.x = width;
          n.vx *= -1;
        }

        if (n.y < 0) {
          n.y = 0;
          n.vy *= -1;
        } else if (n.y > height) {
          n.y = height;
          n.vy *= -1;
        }
      }

      setTick((t) => t + 1);
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  // Compute connections (edges)
  const edges = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const currentNodes = nodesRef.current;
    if (currentNodes.length === 0) return lines;

    for (let i = 0; i < currentNodes.length; i++) {
      for (let j = i + 1; j < currentNodes.length; j++) {
        const a = currentNodes[i];
        const b = currentNodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < MAX_DIST) {
          const alpha = (1 - d / MAX_DIST) * (isDark ? 0.15 : 0.11);
          const strokeColor = isDark
            ? `rgba(56, 189, 248, ${alpha})`
            : `rgba(0, 82, 204, ${alpha})`;

          lines.push(
            <Line
              key={`edge-${i}-${j}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={strokeColor}
              strokeWidth={0.6}
            />
          );
        }
      }
    }
    return lines;
  }, [tick, isDark]);

  // Compute meteor streak
  const meteor = useMemo(() => {
    const mt = (tick * 0.0006) % 1;
    if (mt < 0.08) {
      const prog = mt / 0.08;
      const startX = width * 0.7 + Math.sin(tick * 0.0002) * 100;
      const startY = height * 0.15;
      const endX = startX - 140 * prog;
      const endY = startY + 80 * prog;
      return { x1: startX, y1: startY, x2: endX, y2: endY, opacity: 1 - prog };
    }
    return null;
  }, [tick]);

  return (
    <View style={styles.container} pointerEvents="none">
      <Svg width={width} height={height} style={StyleSheet.absoluteFillObject}>
        <Defs>
          {/* Base Background Gradient */}
          <LinearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={bgColor0} />
            <Stop offset="45%" stopColor={bgColor45} />
            <Stop offset="100%" stopColor={bgColor100} />
          </LinearGradient>

          {/* Meteor Gradient */}
          <LinearGradient id="meteorGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={meteorColor} stopOpacity={0.3} />
            <Stop offset="100%" stopColor={meteorColor} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* Background Rect */}
        <Rect width={width} height={height} fill="url(#bgGrad)" />

        {/* Dynamic Edges */}
        {edges}

        {/* Dynamic Nodes with concentric glow rings */}
        {nodesRef.current.map((n, i) => (
          <React.Fragment key={`node-grp-${i}`}>
            {/* Outer soft glow */}
            <Circle
              cx={n.x}
              cy={n.y}
              r={n.r * (4 + n.pulse * 3)}
              fill={nodeGlowColor}
              opacity={isDark ? (0.07 + n.pulse * 0.05) : (0.05 + n.pulse * 0.03)}
            />
            {/* Inner sharper glow */}
            <Circle
              cx={n.x}
              cy={n.y}
              r={n.r * (2 + n.pulse * 1.5)}
              fill={nodeGlowColor}
              opacity={isDark ? (0.15 + n.pulse * 0.08) : (0.12 + n.pulse * 0.05)}
            />
            {/* Hard center core */}
            <Circle
              cx={n.x}
              cy={n.y}
              r={n.r * 0.7}
              fill={nodeDotColor}
              opacity={isDark ? (0.6 + n.pulse * 0.3) : (0.75 + n.pulse * 0.2)}
            />
          </React.Fragment>
        ))}

        {/* Occasional Meteor Streak */}
        {meteor && (
          <Line
            x1={meteor.x1}
            y1={meteor.y1}
            x2={meteor.x2}
            y2={meteor.y2}
            stroke="url(#meteorGrad)"
            strokeWidth={1.2}
            opacity={meteor.opacity}
          />
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
});
