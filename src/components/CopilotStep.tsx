import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { LayoutChangeEvent, LayoutRectangle, type NativeMethods } from "react-native";

import { useCopilot } from "../contexts/CopilotProvider";

interface Props {
  name: string;
  order: number;
  text: string;
  children: React.ReactElement<any>;
  active?: boolean;
  onTargetLayout?: (layout: LayoutRectangle) => void;
}

export const CopilotStep = ({
  name,
  order,
  text,
  children,
  active = true,
  onTargetLayout = () => {}
}: Props) => {
  const registeredName = useRef<string | null>(null);
  const { registerStep, unregisterStep } = useCopilot();
  const wrapperRef = React.useRef<NativeMethods | null>(null);

  const measure = async () => {
    return await new Promise<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>((resolve) => {
      const measure = () => {
        // Wait until the wrapper element appears
        if (wrapperRef.current != null && "measure" in wrapperRef.current) {
          wrapperRef.current.measure((_ox, _oy, width, height, x, y) => {
            resolve({
              x,
              y,
              width,
              height,
            });
          });
        } else {
          requestAnimationFrame(measure);
        }
      };

      measure();
    });
  };

  useEffect(() => {
    if (active) {
      if (registeredName.current && registeredName.current !== name) {
        unregisterStep(registeredName.current);
      }
      registerStep({
        name,
        text,
        order,
        measure,
        wrapperRef,
        visible: true,
      });
      registeredName.current = name;
    }
  }, [name, order, text, registerStep, unregisterStep, active]);

  useEffect(() => {
    if (active) {
      return () => {
        if (registeredName.current) {
          unregisterStep(registeredName.current);
        }
      };
    }
  }, [name, unregisterStep, active]);

  const targetLayoutHandler = useCallback((event: LayoutChangeEvent) => {
    const { layout } = event.nativeEvent;
    if (layout.width > 0 && layout.height > 0) {
      onTargetLayout?.(layout);
    }
  }, [onTargetLayout])

  const copilotProps = useMemo(
    () => ({
      ref: wrapperRef,
      onLayout: targetLayoutHandler, // Android hack
    }),
    [targetLayoutHandler]
  );

  return React.cloneElement(children, { copilot: copilotProps });
};
