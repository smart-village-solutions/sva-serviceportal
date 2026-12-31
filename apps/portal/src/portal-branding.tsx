import { useRouter } from "@tanstack/react-router";
import { usePortalSettings } from "./portal-settings";

export function PortalBranding() {
  const {
    view: { presentation: colors },
  } = usePortalSettings();
  // Alle Werte sind geprüfte Hexfarben oder ein lokaler Schriftstapel.
  return (
    <style nonce={useRouter().options.ssr?.nonce}>{`
 :root {
   --kern-typography-font-family-default:${colors.font};
   --primary:${colors.primary}; --secondary:${colors.secondary};
   --accent:${colors.accent}; --accent-text:${colors.accentText};
   --action-color:${colors.action};
 }
 .portal-mark{max-height:2.5rem;max-width:min(6rem,25vw);object-fit:contain}
 .brand:has(.portal-mark),.footer-title:has(.portal-mark){
   display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem
 }
 .brand:has(.portal-mark)>span{flex:1;min-width:5rem}
 `}</style>
  );
}
