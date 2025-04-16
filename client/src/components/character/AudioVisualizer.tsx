import { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  audioLevel: number;
  size?: number;
}

export default function AudioVisualizer({ audioLevel, size = 200 }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Create an audio visualization effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Set circle properties
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxRadius = Math.min(centerX, centerY) - 5;
    
    // Draw outer circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, maxRadius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'hsla(var(--secondary), 0.2)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    
    // Draw middle circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, maxRadius * 0.75, 0, 2 * Math.PI);
    ctx.strokeStyle = 'hsla(var(--secondary), 0.3)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    
    // Draw inner circle (responsive to audio level)
    const innerRadius = maxRadius * 0.5 * (1 + audioLevel * 0.5);
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'hsla(var(--secondary), 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Draw visualization points
    const points = 128;
    const angleStep = (2 * Math.PI) / points;
    
    for (let i = 0; i < points; i++) {
      const angle = i * angleStep;
      
      // Create a wave effect based on audio level and angle
      const waveIntensity = audioLevel * 0.5 * Math.sin(Date.now() / 200 + i / 10);
      const radiusOffset = maxRadius * 0.1 * waveIntensity;
      
      const radius = maxRadius * 0.65 + radiusOffset;
      
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      
      const dotSize = 1 + audioLevel * 2;
      
      ctx.beginPath();
      ctx.arc(x, y, dotSize, 0, 2 * Math.PI);
      ctx.fillStyle = 'hsla(var(--secondary), 0.6)';
      ctx.fill();
    }
    
  }, [audioLevel, size]);
  
  return (
    <canvas 
      ref={canvasRef}
      width={size}
      height={size}
      className="absolute inset-0"
    />
  );
}
