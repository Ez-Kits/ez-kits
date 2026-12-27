import type { Component, ParentComponent } from "solid-js";
import { render } from "solid-js/web";

export const mounter =
  (Provider?: ParentComponent) => (components: Component[], target: Element) => {
    // Solid gives the provider its children later, so that they find it.
    const All = () => components.map((Item) => <Item />);
    return render(
      () => (Provider ? <Provider><All /></Provider> : <All />),
      target,
    );
  };
