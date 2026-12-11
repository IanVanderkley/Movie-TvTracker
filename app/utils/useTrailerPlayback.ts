"use client";

import { useLayoutEffect, useRef, useState } from "react";

export function useTrailerPlayback() {
  const [isOpen, setIsOpen] = useState(false);
  const playerRef = useRef<HTMLIFrameElement>(null);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const player = playerRef.current;

    // Cached routes can retain hidden iframes. Release the player and reset
    // the open state when the page is hidden or the trailer is closed.
    function stopPlayback() {
      if (player) player.src = "about:blank";
      setIsOpen(false);
    }

    window.addEventListener("pagehide", stopPlayback);
    return () => {
      window.removeEventListener("pagehide", stopPlayback);
      stopPlayback();
    };
  }, [isOpen]);

  return { isOpen, setIsOpen, playerRef };
}
