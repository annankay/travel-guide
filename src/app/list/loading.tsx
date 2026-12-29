import { PageFrame } from "../page-frame";
import { ListSkeleton } from "../skeleton";

export default function Loading() {
  return <PageFrame places={[]}><ListSkeleton /></PageFrame>;
}
