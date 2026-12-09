import AppScreenshotGallery from "./AppScreenshotGallery";
import { appScreenshotSets } from "../data/appScreenshots";

export default function HaaraScreenshots() {
  return <AppScreenshotGallery app={{ slug: "haara", name: "HAARA" }} media={appScreenshotSets.haara} />;
}
