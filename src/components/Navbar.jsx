function Navbar() {
  return (
    <header className="aman-navbar">
      <a href="/" className="aman-logo">
        HUNZA ORCHARD HEIGHTS
      </a>

      <nav>
        <a href="#rooms">Rooms</a>
        <a href="#experience">Experience</a>
        <a href="#dining">Dining</a>
        <a href="#hotel">The Hotel</a>
      </nav>

      <a href="#booking" className="nav-book">
        Book
      </a>
    </header>
  );
}

export default Navbar;