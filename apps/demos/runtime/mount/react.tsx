import type { ComponentType, ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Provider = ComponentType<{ children: ReactNode }>;

export const mounter =
  (Provider?: Provider) => (components: ComponentType[], target: Element) => {
    const root = createRoot(target);
    const all = components.map((Component, index) => <Component key={index} />);
    root.render(Provider ? <Provider>{all}</Provider> : all);
    return () => root.unmount();
  };
