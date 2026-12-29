const Bar = ({ width }: { width: string }) => <span className="bone bar" style={{ width }} />;
const Loading = () => <p role="status" className="unseen">Loading</p>;

function Tiles({ count }: { count: number }) {
  return (
    <ul className="listings">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}><span className="bone square" /><Bar width="75%" /><Bar width="55%" /></li>
      ))}
    </ul>
  );
}

/** Grey shapes in the layout of the first screen, shown while the places load. */
export function HomeSkeleton() {
  return (
    <main className="home" aria-busy="true">
      <Loading />
      <div aria-hidden="true">
        <div className="intro-band"><span className="bone title" /><span className="bone search-bone" /></div>
        <div className="sections"><span className="bone heading" /><Tiles count={8} /></div>
      </div>
    </main>
  );
}

export function PlaceSkeleton() {
  return (
    <main className="list place" aria-busy="true">
      <Loading />
      <div aria-hidden="true">
        <span className="bone title" /><Bar width="12rem" />
        <span className="bone wide-photo" />
        <Bar width="60%" /><Bar width="45%" /><Bar width="70%" />
      </div>
    </main>
  );
}

export function ListSkeleton() {
  return (
    <main className="list" aria-busy="true">
      <Loading />
      <div aria-hidden="true"><span className="bone title" /><Tiles count={4} /></div>
    </main>
  );
}
