import { useRouter } from "@tanstack/react-router";
import { usePortalSettings } from "./portal-settings";

export function PortalBranding() {
  const {
    view: { presentation: colors },
  } = usePortalSettings();
  // Alle Werte sind geprüfte Hexfarben oder ein lokaler Schriftstapel.
  return (
    <style nonce={useRouter().options.ssr?.nonce}>{`
 :root { --kern-typography-font-family-default:${colors.font}; --green:${colors.accent} }
 :root:not([data-theme="dark"]):not(.more-contrast){
   --banner:${colors.primary}; --action:${colors.primary}; --ink:${colors.primary};
   --link:${colors.secondary}; --action-hover:${colors.secondary}
 }
 body { font-family:var(--kern-typography-font-family-default) }
 .town-list a.selected span{color:${colors.accentText}}
 .pin[aria-current]:not(:hover,:focus-visible,[data-highlight]) text{fill:${colors.accentText}}
 .portal-mark{max-height:2.5rem;max-width:min(6rem,25vw);object-fit:contain}
 .brand:has(.portal-mark),.footer-title:has(.portal-mark){
   display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem
 }
 .brand:has(.portal-mark)>span{flex:1;min-width:5rem}
 `}</style>
  );
}
