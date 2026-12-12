export default function App() {
  return (
    <div className="home">
      <div className="home__glow home__glow--one" />
      <div className="home__glow home__glow--two" />
      <div className="home__grid" />

      <main className="home__content">
        <span className="home__badge">Book your seat</span>
        <h1 className="home__title">
          Ticket <span className="home__accent">Booking</span> System
        </h1>
        <p className="home__subtitle">
          Pick your seats, hold them, and check out — all in one place.
        </p>
      </main>
    </div>
  );
}
