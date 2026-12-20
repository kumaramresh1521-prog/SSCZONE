import { permanentRedirect } from "next/navigation";

export default function LegacyPhotoResizerRedirect() {
  permanentRedirect("/toolkit/resizer");
}
