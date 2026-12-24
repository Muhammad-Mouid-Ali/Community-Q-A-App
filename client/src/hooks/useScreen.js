import { Grid } from "antd";

// Which layout to show, using the design's breakpoints:
//   phone   = below 768px  (antD's "md" breakpoint)
//   tablet  = 768px to 991px (below antD's "lg")
//   laptop  = 992px and wider
// Grid.useBreakpoint() re-renders the component whenever the window crosses a breakpoint.
// On the very first render it is still {}, so we compare with `=== false` to treat
// "not measured yet" as laptop instead of flashing the phone layout.
export function useScreen() {
  const screens = Grid.useBreakpoint();
  const isPhone = screens.md === false;
  const isTablet = !isPhone && screens.lg === false;
  return { isPhone, isTablet, isLaptop: !isPhone && !isTablet };
}
