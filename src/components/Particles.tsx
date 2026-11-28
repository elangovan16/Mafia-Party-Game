import { useMemo } from 'react';

export function Particles() {
  const particles = useMemo(() => {
    return Array.from({ length: 35 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      dur: `${4 + Math.random() * 6}s`,
      delay: `${-Math.random() * 6}s`,
      size: `${1 + Math.random() * 3}px`,
      opacity: 0.2 + Math.random() * 0.6,
    }));
  }, []);

  return (
    <div className="particles" id="particles">
      {particles.map((p) => (
        <div
          key={p.id}
          className="particle"
          style={
            {
              left: p.left,
              top: p.top,
              '--dur': p.dur,
              '--delay': p.delay,
              width: p.size,
              height: p.size,
              opacity: p.opacity,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
