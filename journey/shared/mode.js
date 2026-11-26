/*
  Page-wide viewing modes, shared by every part:
    still: animation off (starts on when the visitor's device asks for reduced motion)
    flat:  the plain list view instead of the 3D journey (always on small screens)
  The timeline owns the buttons that change these; other parts listen with onMode().
*/
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mode = { reduce, still: reduce, flat: reduce || innerWidth < 800 };
const listeners = [];
export const onMode = fn => { listeners.push(fn); };
export const modeChanged = () => { listeners.forEach(fn => fn(mode)); };

/* events between parts:
     'agf:move'      the timeline moved; detail { t, still }   (t = stop position along the route)
     'agf:landready' the 3D landscape has finished building */
export const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
