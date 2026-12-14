import { useCallback, useEffect, useRef, useState } from "react";

// Horizontal strips (poster rows, the actor row, the top ten) all need the
// same behaviour: arrows that know exactly where the ends are, a wheel that
// can push the row sideways, arrow keys, and a mouse drag that never fires
// the poster click under the pointer.

const EDGE = 4;
const DRAG_START = 8;
const STEP_RATIO = 0.82;
const STEP_MIN = 240;

export function useShelfScroll({ count = 0, onEnd } = {}) {
  const shelfRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const [dragging, setDragging] = useState(false);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const drag = useRef({
    active: false,
    moved: false,
    startX: 0,
    startLeft: 0,
    suppressClick: false,
  });

  const updateEdges = useCallback(() => {
    const node = shelfRef.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    const left = node.scrollLeft > EDGE;
    const right = node.scrollLeft < max - EDGE;
    setEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
    // Ask for the next page the moment the end is reached.
    if (max > EDGE && !right) endRef.current?.();
  }, []);

  // Measure after the list changes, after art and fonts settle, and on resize.
  useEffect(() => {
    updateEdges();
    const node = shelfRef.current;
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(node);
    Array.from(node.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [count, updateEdges]);

  useEffect(() => {
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [updateEdges]);

  const scroll = useCallback((direction) => {
    const node = shelfRef.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    if (max <= 0) return;
    const step = Math.max(STEP_MIN, Math.round(node.clientWidth * STEP_RATIO));
    node.scrollTo({
      left: Math.max(0, Math.min(max, node.scrollLeft + direction * step)),
      behavior: "smooth",
    });
  }, []);

  // A wheel with sideways intent (trackpad, shift + wheel) moves the row
  // instead of the page. Plain vertical wheel keeps scrolling the page.
  useEffect(() => {
    const node = shelfRef.current;
    if (!node) return undefined;
    const onWheel = (event) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!sideways && !event.shiftKey) return;
      const max = node.scrollWidth - node.clientWidth;
      if (max <= 0) return;
      const delta = sideways ? event.deltaX : event.deltaY;
      if (
        (delta < 0 && node.scrollLeft <= 0) ||
        (delta > 0 && node.scrollLeft >= max - 1)
      ) {
        return;
      }
      event.preventDefault();
      node.scrollLeft = Math.max(0, Math.min(max, node.scrollLeft + delta));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = useCallback((event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const node = shelfRef.current;
    if (!node || node.scrollWidth - node.clientWidth <= EDGE) return;
    drag.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startLeft: node.scrollLeft,
      suppressClick: false,
    };
    setDragging(true);
    node.setPointerCapture?.(event.pointerId);
  }, []);

  const onPointerMove = useCallback((event) => {
    const state = drag.current;
    const node = shelfRef.current;
    if (!state.active || !node) return;
    const delta = event.clientX - state.startX;
    if (!state.moved && Math.abs(delta) < DRAG_START) return;
    state.moved = true;
    node.scrollLeft = state.startLeft - delta;
  }, []);

  const endDrag = useCallback(
    (event) => {
      const state = drag.current;
      if (!state.active) return;
      state.active = false;
      if (state.moved) {
        state.suppressClick = true;
        // If no click follows the release, do not eat the next real one.
        window.setTimeout(() => {
          drag.current.suppressClick = false;
        }, 400);
      }
      setDragging(false);
      if (event?.pointerId != null) {
        shelfRef.current?.releasePointerCapture?.(event.pointerId);
      }
      updateEdges();
    },
    [updateEdges]
  );

  // Swallow the click that ends a drag so a poster does not open by accident.
  const onClickCapture = useCallback((event) => {
    if (!drag.current.suppressClick) return;
    drag.current.suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const onKeyDown = useCallback(
    (event) => {
      const node = shelfRef.current;
      if (!node) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scroll(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scroll(-1);
      } else if (event.key === "Home") {
        event.preventDefault();
        node.scrollTo({ left: 0, behavior: "smooth" });
      } else if (event.key === "End") {
        event.preventDefault();
        node.scrollTo({
          left: node.scrollWidth - node.clientWidth,
          behavior: "smooth",
        });
      }
    },
    [scroll]
  );

  return {
    shelfRef,
    edges,
    dragging,
    scroll,
    handlers: {
      onScroll: updateEdges,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClickCapture,
      onKeyDown,
    },
  };
}
