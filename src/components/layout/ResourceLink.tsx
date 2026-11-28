import type { ComponentPropsWithoutRef } from "react";
import { to } from "@/lib/routes";
import { navigateResource } from "@/resources/navigation";

export function ResourceLink({
  href,
  onClick,
  ...props
}: ComponentPropsWithoutRef<"a"> & { href: string }) {
  return (
    <a
      {...props}
      href={to(href)}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          props.target ||
          event.currentTarget.hasAttribute("download")
        )
          return;
        event.preventDefault();
        navigateResource(href);
      }}
    />
  );
}
