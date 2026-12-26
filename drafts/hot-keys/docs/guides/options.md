---
title: Options
description: Change how one hot key, or all of them, behave.
---

To set options for a hot key, pass an object with a `handler` instead of a function.

## Run while typing

Hot keys do not run while someone is typing in a field, so that a shortcut cannot interrupt them. Set `ignoreInput` to `false` for one that should.

```tsx framework=react file=Editor.tsx {7}
import { useGlobalHotKeys } from "@ez-kits/hot-keys-react";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      escape: {
        ignoreInput: false,
        handler: () => closeSearch(),
      },
    },
  });
}
```

```vue framework=vue file=Editor.vue {7}
<script setup lang="ts">
import { useGlobalHotKeys } from "@ez-kits/hot-keys-vue";

useGlobalHotKeys({
  hotKeys: {
    escape: {
      ignoreInput: false,
      handler: () => closeSearch(),
    },
  },
});
</script>
```

```tsx framework=solid file=Editor.tsx {7}
import { useGlobalHotKeys } from "@ez-kits/hot-keys-solid";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      escape: {
        ignoreInput: false,
        handler: () => closeSearch(),
      },
    },
  });
}
```

## Run again while held down

A hot key runs once for each press. Set `repeatable` to `true` to keep running it while the keys are held down, for example to move through a list.

```tsx framework=react file=Editor.tsx {7}
import { useGlobalHotKeys } from "@ez-kits/hot-keys-react";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      arrowdown: {
        repeatable: true,
        handler: () => moveDown(),
      },
    },
  });
}
```

```vue framework=vue file=Editor.vue {7}
<script setup lang="ts">
import { useGlobalHotKeys } from "@ez-kits/hot-keys-vue";

useGlobalHotKeys({
  hotKeys: {
    arrowdown: {
      repeatable: true,
      handler: () => moveDown(),
    },
  },
});
</script>
```

```tsx framework=solid file=Editor.tsx {7}
import { useGlobalHotKeys } from "@ez-kits/hot-keys-solid";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      arrowdown: {
        repeatable: true,
        handler: () => moveDown(),
      },
    },
  });
}
```

The handler can tell the two apart: `event.repeat` is `true` for every run after the first.

## Turn off a hot key

Set `enabled` to `false`. The hot key stays registered but does not run.

```tsx framework=react file=Editor.tsx {7}
import { useGlobalHotKeys } from "@ez-kits/hot-keys-react";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      arrowdown: {
        enabled: false,
        handler: () => moveDown(),
      },
    },
  });
}
```

```vue framework=vue file=Editor.vue {7}
<script setup lang="ts">
import { useGlobalHotKeys } from "@ez-kits/hot-keys-vue";

useGlobalHotKeys({
  hotKeys: {
    arrowdown: {
      enabled: false,
      handler: () => moveDown(),
    },
  },
});
</script>
```

```tsx framework=solid file=Editor.tsx {7}
import { useGlobalHotKeys } from "@ez-kits/hot-keys-solid";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      arrowdown: {
        enabled: false,
        handler: () => moveDown(),
      },
    },
  });
}
```

## Change the mode

In the `separate` mode, which is the default, `ctrl_s` and `ctrl+s` are two different hot keys. In the `unified` mode, either one runs both when the keys are held together and when they are pressed in turn.

```tsx framework=react
<HotKeysManager mode="unified">
  <App />
</HotKeysManager>
```

```ts framework=vue
app.use(hotKeysPlugin({ mode: "unified" }));
```

```tsx framework=solid
<HotKeysManager mode="unified">
  <App />
</HotKeysManager>
```

## Turn off every hot key

Call `disable` on the manager, and `enable` to turn them back on.

```tsx framework=react file=Editor.tsx {6,7}
import { useHotKeysManagerContext } from "@ez-kits/hot-keys-react";

function Editor() {
  const hotKeysManager = useHotKeysManagerContext();

  hotKeysManager.disable();
  hotKeysManager.enable();
}
```

```vue framework=vue file=Editor.vue {6,7}
<script setup lang="ts">
import { useInjectHotKeysManager } from "@ez-kits/hot-keys-vue";

const hotKeysManager = useInjectHotKeysManager();

hotKeysManager.disable();
hotKeysManager.enable();
</script>
```

```tsx framework=solid file=Editor.tsx {6,7}
import { useHotKeysManagerContext } from "@ez-kits/hot-keys-solid";

function Editor() {
  const hotKeysManager = useHotKeysManagerContext();

  hotKeysManager.disable();
  hotKeysManager.enable();
}
```
