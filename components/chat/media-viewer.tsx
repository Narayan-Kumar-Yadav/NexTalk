"use client";

import * as React from "react";
import { X, ZoomIn, ZoomOut, RotateCcw, Download } from "lucide-react";
import { createPortal } from "react-dom";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  src: string;
  alt?: string;
}

export function MediaViewer({ isOpen, onClose, src, alt }: Props) {
  const [zoom, setZoom] = React.useState(1);
  const [position, setPosition] = React.useState({ x: 0, y: 0 });
  const [dragging, setDragging] = React.useState(false);
  const dragStart = React.useRef({ x: 0, y: 0 });
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen, src]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.5, 4));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.5, 0.5));
  const handleReset = () => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = alt || "download.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      window.open(src, "_blank");
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    setPosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };

  const handleMouseUp = () => setDragging(false);

  const handleWheel = (e: React.WheelEvent) => {
    setZoom((z) => {
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      return Math.min(Math.max(z + delta, 0.5), 4);
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-md animate-in fade-in duration-200 select-none">
      {/* Header controls */}
      <div className="flex h-14 items-center justify-between px-4 text-white bg-gradient-to-b from-black/75 to-transparent">
        <span className="text-xs font-semibold tracking-wide truncate max-w-[50%] opacity-90">
          {alt || "Image Preview"}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="p-2 hover:bg-white/10 rounded-full transition active:scale-95 text-white/95 hover:text-white"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="p-2 hover:bg-white/10 rounded-full transition active:scale-95 text-white/95 hover:text-white"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset zoom"
            className="p-2 hover:bg-white/10 rounded-full transition active:scale-95 text-white/95 hover:text-white"
          >
            <RotateCcw className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download"
            className="p-2 hover:bg-white/10 rounded-full transition active:scale-95 text-white/95 hover:text-white"
          >
            <Download className="h-5 w-5" />
          </button>
          <div className="w-px h-6 bg-white/20 mx-1" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 hover:bg-white/15 rounded-full transition active:scale-95 text-white/95 hover:text-white"
          >
            <X className="h-5.5 w-5.5" />
          </button>
        </div>
      </div>

      {/* Main image container */}
      <div
        className="flex-1 flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <img
          src={src}
          alt={alt || ""}
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
            transition: dragging ? "none" : "transform 0.15s ease-out",
          }}
          className="max-h-[90vh] max-w-[90vw] object-contain pointer-events-none"
        />
      </div>
    </div>,
    document.body
  );
}
