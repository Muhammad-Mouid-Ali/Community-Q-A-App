import { Grid } from "antd";

// phone < 768px (antd md), tablet 768-991px, laptop >= 992px (antd lg)
// useBreakpoint() returns {} on the first render, hence the `=== false` checks:
// otherwise the phone layout would flash before the laptop one.
export function useScreen() {
  const screens = Grid.useBreakpoint();
  const isPhone = screens.md === false;
  const isTablet = !isPhone && screens.lg === false;
  return { isPhone, isTablet, isLaptop: !isPhone && !isTablet };
}
