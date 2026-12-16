import React, { useEffect, useRef, useState } from 'react';
import { BorderPresetId, DEFAULT_BORDER, FrameMaterialId, FrameStyle } from '../types';
import { drawBorder, onOfficialFramesLoaded } from '../engine/borders';

interface BorderThumbnailProps {
  presetId: BorderPresetId;
  material?: FrameMaterialId;
  style?: FrameStyle;
  customBorderImg?: HTMLImageElement | null;
  size?: number;
}

export const BorderThumbnail: React.FC<BorderThumbnailProps> = ({
  presetId,
  material = 'matte',
  style = 'clean',
  customBorderImg = null,
  size = 36,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedTick, setLoadedTick] = useState(0);

  useEffect(() => onOfficialFramesLoaded(() => setLoadedTick((v) => v + 1)), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(size * dpr);
    canvas.width = px;
    canvas.height = px;
    ctx.clearRect(0, 0, px, px);

    const r = px * 0.45;
    const cx = px * 0.5;
    const cy = px * 0.5;

    if (presetId === 'none') {
      ctx.save();
      ctx.strokeStyle = '#6e6e7a';
      ctx.setLineDash([3 * dpr, 3 * dpr]);
      ctx.lineWidth = 1.4 * dpr;
      ctx.strokeRect(px * 0.16, px * 0.16, px * 0.68, px * 0.68);
      ctx.restore();
      return;
    }

    if (presetId === 'custom' && !customBorderImg) {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([3 * dpr, 3 * dpr]);
      ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = '#d99b38';
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();
      ctx.fillStyle = '#d99b38';
      ctx.font = `600 ${Math.round(14 * dpr)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', cx, cy);
      ctx.restore();
      return;
    }

    drawBorder(
      ctx,
      {
        ...DEFAULT_BORDER,
        preset: presetId,
        material,
        style,
        colorMode: 'original',
        thickness: 1.0,
        outerShadow: false,
      },
      cx,
      cy,
      r,
      customBorderImg,
      true
    );
  }, [presetId, material, style, customBorderImg, size, loadedTick]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block mx-auto pointer-events-none"
    />
  );
};
