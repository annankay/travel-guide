import { PageFrame } from "../../page-frame";
import { PlaceSkeleton } from "../../skeleton";

export default function Loading() {
  return <PageFrame places={[]}><PlaceSkeleton /></PageFrame>;
}
