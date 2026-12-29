import { PageFrame } from "../page-frame";
import { HomeSkeleton } from "../skeleton";

export default function Loading() {
  return <PageFrame places={[]}><HomeSkeleton /></PageFrame>;
}
