import type { SectionProps } from "~/types/deco";

export type ComponentProps<
  LoaderFunc extends (...args: any[]) => any = any,
  ActionFunc extends (...args: any[]) => any = LoaderFunc,
> = SectionProps<LoaderFunc, ActionFunc>;
