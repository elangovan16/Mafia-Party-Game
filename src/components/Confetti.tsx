import { useMemo } from 'react';

export function Confetti({ primaryColor }: { primaryColor: string }) {
  const pieces = useMemo(() => {
    const colors = [primaryColor, '#f6c90e', '#ec4899', '#a78bfa', '#10b981', '#ffffff'];
    return Array.from({ length: 55 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      background: colors[Math.floor(Math.random() * colors.length)],
      width: `${6 + Math.random() * 8}px`,
      height: `${6 + Math.random() * 8}px`,
      borderRadius: Math.random() > 0.5 ? '50%' : '2px',
      animationDuration: `${2 + Math.random() * 2.5}s`,
      animationDelay: `${Math.random() * 0.8}s`,
    }));
  }, [primaryColor]);

  return (
    <div className="confetti-container" id="confetti">
      {pieces.map((c) => (
        <div
          key={c.id}
          className="confetti-piece"
          style={{
            left: c.left,
            background: c.background,
            width: c.width,
            height: c.height,
            borderRadius: c.borderRadius,
            animationDuration: c.animationDuration,
            animationDelay: c.animationDelay,
          }}
        />
      ))}
    </div>
  );
}
